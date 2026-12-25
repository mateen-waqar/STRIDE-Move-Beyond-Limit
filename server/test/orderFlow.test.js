import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { cancelOrderAndRestoreStock } from '../utils/orderWorkflow.js';
import {
  createClient,
  createProduct,
  newAccount,
  SHIPPING_ADDRESS,
  signInSeller,
  signUpCustomer,
  startTestStore,
  stockOf,
} from './helpers.js';

function expectStatus(res, status) {
  assert.equal(res.status, status, `Expected ${status}, got ${res.status}: ${res.body.message}`);
}

async function addToBag(customer, product, quantity = 1, size = 'UK 8') {
  const res = await customer.post('/cart/items', { productId: product._id, size, quantity });
  expectStatus(res, 200);
  return res.body.cart;
}

const checkout = (customer) => customer.post('/orders', { shippingAddress: SHIPPING_ADDRESS });

async function placeOrder(customer, product, quantity = 1) {
  await addToBag(customer, product, quantity);
  const res = await checkout(customer);
  expectStatus(res, 201);
  return res.body.order;
}

/** Runs `action` right after the request under test has read the order, to force a race. */
function afterNextOrderRead(t, action) {
  const realFindById = Order.findById.bind(Order);
  const mock = t.mock.method(Order, 'findById', async (id) => {
    mock.mock.restore();
    const order = await realFindById(id);
    await action(order);
    return order;
  });
}

describe('accounts', () => {
  let store;
  before(async () => {
    store = await startTestStore({ replicaSet: false });
  });
  after(() => store?.stop());

  it('signs up a customer, keeps them signed in and hides the password', async () => {
    const client = createClient(store.baseUrl);
    const account = newAccount();
    const res = await client.post('/auth/register', { ...account, role: 'seller' });
    expectStatus(res, 201);
    assert.equal(res.body.user.role, 'customer', 'sign-up must never create a seller');
    assert.equal(res.body.user.password, undefined);
    assert.match(res.setCookie, /HttpOnly/i);

    const me = await client.get('/auth/me');
    expectStatus(me, 200);
    assert.equal(me.body.user.email, account.email);
  });

  it('rejects a duplicate email and a short password', async () => {
    const client = createClient(store.baseUrl);
    const account = newAccount();
    expectStatus(await client.post('/auth/register', account), 201);
    expectStatus(
      await client.post('/auth/register', { ...account, email: account.email.toUpperCase() }),
      409
    );
    expectStatus(await client.post('/auth/register', { ...newAccount(), password: '12345' }), 400);
  });

  it('signs in with the right password only, and signs out', async () => {
    const account = newAccount();
    expectStatus(await createClient(store.baseUrl).post('/auth/register', account), 201);

    const client = createClient(store.baseUrl);
    expectStatus(
      await client.post('/auth/login', { email: account.email, password: 'wrong-password' }),
      401
    );
    expectStatus(await client.get('/auth/me'), 401);
    expectStatus(await client.post('/auth/login', account), 200);
    expectStatus(await client.get('/auth/me'), 200);
    expectStatus(await client.post('/auth/logout'), 200);
    expectStatus(await client.get('/auth/me'), 401);
  });
});

// Atlas is a replica set and uses transactions. A plain local MongoDB does not,
// and goes through separate fallback code, so the whole flow runs against both.
for (const replicaSet of [true, false]) {
  describe(`orders on a ${replicaSet ? 'replica set' : 'standalone server'}`, () => {
    let store;
    let seller;
    before(async () => {
      store = await startTestStore({ replicaSet });
      seller = await signInSeller(store.baseUrl);
    });
    after(() => store?.stop());

    const newCustomer = () => signUpCustomer(store.baseUrl);
    const setStatus = (order, status) =>
      seller.patch(`/seller/orders/${order._id}/status`, { status });

    describe('checkout', () => {
      it('places a cash on delivery order, takes stock and empties the bag', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ price: 10000, stock: 5 });
        const order = await placeOrder(customer, product, 2);

        assert.equal(order.paymentMethod, 'COD');
        assert.equal(order.paymentStatus, 'pending');
        assert.equal(order.orderStatus, 'pending');
        assert.equal(order.subtotal, 20000);
        assert.equal(order.shippingFee, 500);
        assert.equal(order.total, 20500);
        assert.equal(await stockOf(product, 'UK 8'), 3);
        assert.equal(await stockOf(product, 'UK 9'), 5);

        const bag = await customer.get('/cart');
        assert.equal(bag.body.cart.itemCount, 0);
        const mine = await customer.get('/orders');
        assert.deepEqual(mine.body.orders.map((o) => o._id), [order._id]);
      });

      it('ships free from Rs 25,000', async () => {
        const order = await placeOrder(await newCustomer(), await createProduct({ price: 25000 }));
        assert.equal(order.shippingFee, 0);
        assert.equal(order.total, 25000);
      });

      it('ignores prices sent by the browser', async () => {
        const customer = await newCustomer();
        await addToBag(customer, await createProduct({ price: 10000 }));
        const res = await customer.post('/orders', {
          shippingAddress: SHIPPING_ADDRESS,
          subtotal: 1,
          total: 1,
        });
        expectStatus(res, 201);
        assert.equal(res.body.order.total, 10500);
      });

      it('asks again instead of charging a total the customer did not see', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ price: 4000 });
        await addToBag(customer, product);
        await Product.updateOne({ _id: product._id }, { price: 9000 });
        const order = (expectedTotal) =>
          customer.post('/orders', { shippingAddress: SHIPPING_ADDRESS, expectedTotal });

        const refused = await order(4500);
        expectStatus(refused, 409);
        assert.match(refused.body.message, /now PKR 9,500, not PKR 4,500/);
        assert.equal(await stockOf(product), 5);
        assert.equal((await customer.get('/cart')).body.cart.itemCount, 1);

        const placed = await order(9500);
        expectStatus(placed, 201);
        assert.equal(placed.body.order.total, 9500);
        expectStatus(await order('9500'), 400);
      });

      it('rejects an empty bag, a missing address, and visitors or sellers', async () => {
        const customer = await newCustomer();
        expectStatus(await checkout(customer), 400);

        const product = await createProduct();
        await addToBag(customer, product);
        expectStatus(await customer.post('/orders', {}), 400);
        assert.equal(await stockOf(product), 5);

        expectStatus(await checkout(createClient(store.baseUrl)), 401);
        expectStatus(await checkout(seller), 403);
      });

      it('takes no stock at all when one item has sold out', async () => {
        const customer = await newCustomer();
        const available = await createProduct({ stock: 5 });
        const soldOut = await createProduct({ stock: 1 });
        await addToBag(customer, available, 2);
        await addToBag(customer, soldOut, 1);
        await placeOrder(await newCustomer(), soldOut, 1);

        expectStatus(await checkout(customer), 400);
        assert.equal(await stockOf(available), 5);
        assert.equal(await stockOf(soldOut), 0);
        assert.equal((await customer.get('/cart')).body.cart.itemCount, 3);
      });

      it('puts stock back when a later item runs out during checkout', async () => {
        const customer = await newCustomer();
        const first = await createProduct({ stock: 5 });
        const product = await createProduct({ stock: 2 });
        await addToBag(customer, first);
        // Two colours of one size share stock, so each line passes the first check on its own.
        for (const color of ['Black', 'White']) {
          const line = { productId: product._id, size: 'UK 8', color };
          expectStatus(await customer.post('/cart/items', line), 200);
        }
        await Product.updateOne({ _id: product._id }, { $set: { 'sizes.0.stock': 1 } });

        expectStatus(await checkout(customer), 400);
        assert.equal(await stockOf(first), 5);
        assert.equal(await stockOf(product), 1);
      });

      it('sells the last pair only once', async () => {
        const product = await createProduct({ stock: 1 });
        const customers = await Promise.all([newCustomer(), newCustomer(), newCustomer()]);
        await Promise.all(customers.map((c) => addToBag(c, product)));

        const results = await Promise.all(customers.map(checkout));
        assert.deepEqual(results.map((r) => r.status).sort(), [201, 400, 400]);
        assert.equal(await stockOf(product), 0);
      });

      it('is not blocked by a product that was archived while in the bag', async () => {
        const customer = await newCustomer();
        const archived = await createProduct();
        const available = await createProduct({ price: 10000 });
        await addToBag(customer, archived);
        await addToBag(customer, available);
        await Product.updateOne({ _id: archived._id }, { status: 'archived' });

        // Reopening the bag shows only what can be bought, and that is what gets ordered.
        const bag = await customer.get('/cart');
        assert.equal(bag.body.cart.total, 10500);
        const res = await checkout(customer);
        expectStatus(res, 201);
        assert.equal(res.body.order.total, bag.body.cart.total);
        assert.equal(await stockOf(archived), 5);
      });

      it('leaves no order behind when emptying the bag fails', async (t) => {
        const customer = await newCustomer();
        const product = await createProduct();
        await addToBag(customer, product);

        t.mock.method(console, 'error', () => {});
        const save = t.mock.method(Cart.prototype, 'save', async () => {
          throw new Error('Simulated database failure');
        });
        const res = await checkout(customer);
        save.mock.restore();

        expectStatus(res, 500);
        assert.equal(await stockOf(product), 5);
        assert.deepEqual((await customer.get('/orders')).body.orders, []);
      });
    });

    describe('order access', () => {
      it("hides an order from other customers and won't let them cancel it", async () => {
        const order = await placeOrder(await newCustomer(), await createProduct());
        const stranger = await newCustomer();
        expectStatus(await stranger.get(`/orders/${order._id}`), 403);
        expectStatus(await stranger.post(`/orders/${order._id}/cancel`), 403);
        expectStatus(
          await stranger.patch(`/seller/orders/${order._id}/status`, { status: 'confirmed' }),
          403
        );
      });
    });

    describe('seller status updates', () => {
      it('moves an order through to delivered and marks it paid', async () => {
        const customer = await newCustomer();
        const product = await createProduct();
        const order = await placeOrder(customer, product);

        for (const status of ['confirmed', 'processing', 'shipped']) {
          const res = await setStatus(order, status);
          expectStatus(res, 200);
          assert.equal(res.body.order.orderStatus, status);
          assert.equal(res.body.order.paymentStatus, 'pending');
        }
        expectStatus(await setStatus(order, 'delivered'), 200);

        const { order: seen } = (await customer.get(`/orders/${order._id}`)).body;
        assert.equal(seen.orderStatus, 'delivered');
        assert.equal(seen.paymentStatus, 'paid');
        assert.deepEqual(
          seen.statusHistory.map((h) => h.status),
          ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
        );
        expectStatus(await setStatus(order, 'cancelled'), 400);
        assert.equal(await stockOf(product), 4);
      });

      it('rejects skipped, repeated and unknown statuses', async () => {
        const order = await placeOrder(await newCustomer(), await createProduct());
        for (const status of ['shipped', 'delivered', 'pending', 'lost']) {
          expectStatus(await setStatus(order, status), 400);
        }
        assert.equal((await Order.findById(order._id)).orderStatus, 'pending');
      });

      it('does not revive an order the customer cancels at the same moment', async (t) => {
        const order = await placeOrder(await newCustomer(), await createProduct());
        afterNextOrderRead(t, () =>
          cancelOrderAndRestoreStock({ orderId: order._id, cancelledBy: 'customer' })
        );

        expectStatus(await setStatus(order, 'confirmed'), 409);
        const saved = await Order.findById(order._id);
        assert.equal(saved.orderStatus, 'cancelled');
      });

      it('does not cancel an order that ships at the same moment', async (t) => {
        const product = await createProduct({ stock: 5 });
        const order = await placeOrder(await newCustomer(), product);
        afterNextOrderRead(t, () =>
          Order.updateOne({ _id: order._id }, { orderStatus: 'shipped' })
        );

        expectStatus(await setStatus(order, 'cancelled'), 409);
        assert.equal((await Order.findById(order._id)).orderStatus, 'shipped');
        assert.equal(await stockOf(product), 4);
      });
    });

    describe('cancellation', () => {
      it('lets a customer cancel and restores stock once', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ stock: 5 });
        const order = await placeOrder(customer, product, 2);
        assert.equal(await stockOf(product), 3);

        const res = await customer.post(`/orders/${order._id}/cancel`, { reason: 'Wrong size' });
        expectStatus(res, 200);
        assert.equal(res.body.order.orderStatus, 'cancelled');
        assert.equal(res.body.order.cancellation.cancelledBy, 'customer');
        assert.equal(res.body.order.cancellation.reason, 'Wrong size');
        assert.equal(await stockOf(product), 5);

        expectStatus(await customer.post(`/orders/${order._id}/cancel`), 400);
        assert.equal(await stockOf(product), 5);
      });

      it('restores stock once when customer and seller cancel together', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ stock: 5 });
        const order = await placeOrder(customer, product, 2);

        const results = await Promise.all([
          customer.post(`/orders/${order._id}/cancel`),
          setStatus(order, 'cancelled'),
        ]);
        assert.equal(results.filter((r) => r.status === 200).length, 1);
        assert.equal(await stockOf(product), 5);
      });

      it('stops customers cancelling once processing, but lets the seller', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ stock: 5 });
        const order = await placeOrder(customer, product, 2);
        expectStatus(await setStatus(order, 'confirmed'), 200);
        expectStatus(await setStatus(order, 'processing'), 200);

        expectStatus(await customer.post(`/orders/${order._id}/cancel`), 400);
        assert.equal(await stockOf(product), 3);

        const res = await setStatus(order, 'cancelled');
        expectStatus(res, 200);
        assert.equal(res.body.order.cancellation.cancelledBy, 'seller');
        assert.equal(await stockOf(product), 5);
      });

      it('blocks cancelling a shipped order', async () => {
        const customer = await newCustomer();
        const product = await createProduct({ stock: 5 });
        const order = await placeOrder(customer, product);
        for (const status of ['confirmed', 'processing', 'shipped']) {
          expectStatus(await setStatus(order, status), 200);
        }
        expectStatus(await customer.post(`/orders/${order._id}/cancel`), 400);
        expectStatus(await setStatus(order, 'cancelled'), 400);
        assert.equal(await stockOf(product), 4);
      });
    });
  });
}
