import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { fetchSellerOrders } from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';
import Notice from '../../components/ui/Notice.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

export default function SellerOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters live in the address, so they are still there after opening an order and going back
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || 'all';
  const startDate = searchParams.get('from') || '';
  const endDate = searchParams.get('to') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const setFilter = (name, value) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true }
    );
  const setPage = (next) => setFilter('page', next > 1 ? String(next) : '');

  // A slow answer to an earlier search must not replace the results of the latest one
  const latestRequest = useRef(0);
  const loadOrders = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetchSellerOrders({
        search,
        status,
        startDate,
        endDate,
        sort,
        page,
        limit: 10,
      });
      if (request !== latestRequest.current) return;
      setOrders(res.orders || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err.response?.data?.message || 'Unable to load orders.');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [search, status, startDate, endDate, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrders();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Orders</h1>
      </div>

      {/* Filters */}
      <div className="grid gap-3 panel p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input
            type="text"
            value={search}
            onChange={(e) => setFilter('search', e.target.value)}
            aria-label="Search orders"
            placeholder="Order number or customer"
            className="field pr-3 pl-9"
          />
        </div>

        <select
          value={status}
          aria-label="Stage"
          onChange={(e) => setFilter('status', e.target.value === 'all' ? '' : e.target.value)}
          className="field"
        >
          <option value="all">All stages</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="returned">Returned</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setFilter('from', e.target.value)}
          aria-label="From date"
          className="field"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => setFilter('to', e.target.value)}
          aria-label="To date"
          className="field"
        />

        <select
          value={sort}
          aria-label="Sort"
          onChange={(e) => setFilter('sort', e.target.value === 'newest' ? '' : e.target.value)}
          className="field"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {error && <Notice>{error}</Notice>}

      {/* Table */}
      <div className="overflow-x-auto panel">
        {loading ? (
          <div className="p-12 text-center text-[15px] text-body">Loading orders…</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-[15px] text-body">
            No orders match. Try other filters.
          </div>
        ) : (
          <table className="data-table min-w-[820px]">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Pairs</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Stage</th>
                <th>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="font-semibold whitespace-nowrap">{order.orderNumber}</td>
                  <td>
                    <p className="font-medium text-ink">
                      {order.shippingAddress?.fullName || order.user?.name}
                    </p>
                    <p className="text-sm text-body">
                      {order.shippingAddress?.email || order.user?.email}
                    </p>
                  </td>
                  <td className="text-body">
                    {new Date(order.createdAt).toLocaleDateString('en-PK', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="text-body">{order.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="font-semibold whitespace-nowrap">{formatPKR(order.total)}</td>
                  <td>
                    <span className="text-ink">{order.paymentMethod}</span>
                    <span className="ml-1.5 text-[13px] text-body">({order.paymentStatus})</span>
                  </td>
                  <td>
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="text-right">
                    <Link to={`/seller/orders/${order._id}`} className="btn btn-sm">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-[15px] text-body">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalCount} orders)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="btn btn-sm"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage(page + 1)}
              className="btn btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
