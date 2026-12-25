import mongoose from 'mongoose';

// Records one-time catalog updates so they never run twice.
const appliedUpdateSchema = new mongoose.Schema(
  { key: { type: String, required: true, unique: true } },
  { timestamps: true }
);

const AppliedUpdate = mongoose.model('AppliedUpdate', appliedUpdateSchema);

export default AppliedUpdate;
