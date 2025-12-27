const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student ID is required'],
    index: true
  },
  mentorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  status: {
    type: String,
    enum: ['PENDING', 'CLAIMED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'],
    default: 'PENDING',
    required: true,
    index: true
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH'],
    default: 'MEDIUM'
  },
  claimedAt: {
    type: Date,
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  meta: {
    labels: [{
      type: String,
      trim: true
    }],
    attachments: [{
      type: String // URLs or file paths
    }]
  },
  location: {
    type: String,
    default: null,
    trim: true
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
ticketSchema.index({ status: 1, createdAt: 1 }); // For pending tickets query
ticketSchema.index({ studentId: 1, createdAt: -1 }); // For student's tickets
ticketSchema.index({ mentorId: 1, status: 1 }); // For mentor's claimed tickets
// Single-field `status` index removed to avoid duplicate-index warnings.
// `status` already has `index: true` on the field and is included in compound indexes.
ticketSchema.index({ createdAt: 1 }); // Single field index for createdAt sorting
ticketSchema.index({ claimedAt: 1 }); // Index for claimedAt queries (stats aggregation)
ticketSchema.index({ resolvedAt: 1 }); // Index for resolvedAt queries (stats aggregation)

// Virtual for wait time (in seconds)
ticketSchema.virtual('waitTimeSeconds').get(function() {
  if (this.claimedAt && this.createdAt) {
    return Math.floor((this.claimedAt - this.createdAt) / 1000);
  }
  return null;
});

// Virtual for resolve time (in seconds)
ticketSchema.virtual('resolveTimeSeconds').get(function() {
  if (this.resolvedAt && this.claimedAt) {
    return Math.floor((this.resolvedAt - this.claimedAt) / 1000);
  }
  return null;
});

// Ensure virtuals are included in JSON
ticketSchema.set('toJSON', { virtuals: true });

// Instance method to check if ticket can be claimed
ticketSchema.methods.canBeClaimed = function() {
  return this.status === 'PENDING';
};

// Instance method to check if ticket can be resolved
ticketSchema.methods.canBeResolved = function() {
  return ['CLAIMED', 'IN_PROGRESS'].includes(this.status);
};

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = Ticket;


