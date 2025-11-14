import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  ticket: { type: String, required: true },
  users: [{ type: String, required: true }]
}, { _id: false });

const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  items: [itemSchema]
}, {
  timestamps: true
});

export default mongoose.model('Section', sectionSchema);
