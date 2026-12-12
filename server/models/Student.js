const mongoose = require('mongoose');

const markSchema = new mongoose.Schema({
  subject: { type: String, required: true, trim: true },
  score: { type: Number, required: true, min: 0, max: 100 }
}, { _id: false });

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  rollNumber: { type: String, unique: true, sparse: true, trim: true },
  email: {
    type: String, unique: true, sparse: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
  },
  marks: { type: [markSchema], default: [] },
  enrolledAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
