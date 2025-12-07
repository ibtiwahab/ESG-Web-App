import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  title: String,
  businessName: String,
  description: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  // Business listing fields
  industry: String,
  location: String,
  investmentNeeded: Number,
  
  // Image fields for Cloudinary
  image: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' }
  },
  
  // ESG Score fields
  esgScore: {
    E: { type: Number, default: 0 },
    S: { type: Number, default: 0 },
    G: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  
  // Optional fields for ESG calculation
  employees: { type: Number, default: 0 },
  femaleEmployeesRatio: { type: Number, default: 0 },
  hasCSR: { type: Boolean, default: false },
  isRegistered: { type: Boolean, default: true },
  hasPublicReporting: { type: Boolean, default: false },
  hasEthicsPolicy: { type: Boolean, default: false },
  
  // Status fields
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  rejectionReason: String,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model('Post', postSchema);