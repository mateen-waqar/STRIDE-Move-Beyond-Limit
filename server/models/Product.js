import mongoose from 'mongoose';

const sizeInventorySchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: [true, 'Size label is required'],
      trim: true,
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
  },
  { _id: false }
);

const colorOptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Color name is required'],
      trim: true,
    },
    hex: {
      type: String,
      trim: true,
      default: '#171717',
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: {
      type: Number,
      min: [0, 'Compare-at price cannot be negative'],
      default: null,
    },
    // Wear of a pre-loved pair, out of 10. Products saved before this field existed read as 8.
    condition: {
      type: Number,
      min: [1, 'Condition must be at least 1'],
      max: [10, 'Condition cannot exceed 10'],
      default: 8,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    gender: {
      type: String,
      enum: {
        values: ['Men'],
        message: "STRIDE exclusively sells Men's footwear.",
      },
      default: 'Men',
      required: [true, 'Gender is required'],
    },
    images: {
      type: [String],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0 && arr.every((url) => typeof url === 'string' && url.trim().length > 0);
        },
        message: 'At least one valid product image URL is required',
      },
    },
    colors: {
      type: [colorOptionSchema],
      default: [],
    },
    sizes: {
      type: [sizeInventorySchema],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: 'At least one UK shoe size with stock is required',
      },
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'draft', 'archived'],
      default: 'draft',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    specifications: {
      upper: { type: String, trim: true, default: '' },
      midsole: { type: String, trim: true, default: '' },
      outsole: { type: String, trim: true, default: '' },
      weight: { type: String, trim: true, default: '' },
      drop: { type: String, trim: true, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, gender: 1, category: 1 });
productSchema.index({ status: 1, featured: 1 });
productSchema.index({ name: 'text', sku: 'text', description: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;
