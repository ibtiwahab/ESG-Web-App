import mongoose from 'mongoose';

const ImpactRecordSchema = new mongoose.Schema({
  businessId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Post', 
    required: true,
    index: true  // Index for faster queries
  },
  ownerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true  // Index for faster queries by owner
  },
  esgScores: {
    E: { type: Number, default: 0, min: 0, max: 10 },  // Environmental score
    S: { type: Number, default: 0, min: 0, max: 10 },  // Social score
    G: { type: Number, default: 0, min: 0, max: 10 },  // Governance score
    total: { type: Number, default: 0, min: 0, max: 10 }  // Total weighted average
  },
  approvedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  timestamp: { 
    type: Date, 
    default: Date.now,
    index: true  // Index for date-based queries
  },
  metrics: {
    carbonReduction: { type: Number, default: 0 },
    communityProjects: { type: Number, default: 0 },
    diversityIndex: { type: Number, default: 0, min: 0, max: 1 },
    governanceCompliance: { type: Number, default: 0, min: 0, max: 1 }
  },
  // Optional: Additional tracking fields
  year: { type: Number, default: () => new Date().getFullYear() },
  quarter: { type: Number, min: 1, max: 4 }
}, { 
  timestamps: true  // Adds createdAt and updatedAt
});

// Compound index for efficient querying by business and date
ImpactRecordSchema.index({ businessId: 1, timestamp: -1 });

// Compound index for efficient querying by owner and date
ImpactRecordSchema.index({ ownerId: 1, timestamp: -1 });

// Virtual for calculating improvement from previous period (optional, for future use)
ImpactRecordSchema.virtual('previousRecord', {
  ref: 'ImpactRecord',
  localField: 'businessId',
  foreignField: 'businessId',
  justOne: true
});

export default mongoose.model('ImpactRecord', ImpactRecordSchema);