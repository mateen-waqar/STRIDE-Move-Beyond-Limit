import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      trim: true,
      default: 'Default',
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
  },
  { timestamps: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    // ID of the last guest bag merged at sign-in, so a retried request is not added twice
    lastGuestMergeId: {
      type: String,
      default: null,
    },
  },
  // A save fails if another request changed the bag first, and utils/cartUpdate.js tries it again
  { timestamps: true, optimisticConcurrency: true }
);

const Cart = mongoose.model('Cart', cartSchema);

export default Cart;
