const Ticket = require('../models/Ticket');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Get comprehensive queue statistics using MongoDB aggregation pipelines
 */
const getQueueStats = async () => {
  try {
    // Calculate average wait time (PENDING -> CLAIMED)
    const avgWaitResult = await Ticket.aggregate([
      {
        $match: {
          status: { $in: ['CLAIMED', 'IN_PROGRESS', 'RESOLVED'] },
          claimedAt: { $exists: true }
        }
      },
      {
        $project: {
          waitSeconds: {
            $divide: [
              { $subtract: ['$claimedAt', '$createdAt'] },
              1000
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgWaitSeconds: { $avg: '$waitSeconds' }
        }
      }
    ]);
    
    const avgWaitSeconds = avgWaitResult.length > 0 
      ? Math.round(avgWaitResult[0].avgWaitSeconds) 
      : 0;
    
    // Calculate average resolve time (CLAIMED -> RESOLVED)
    const avgResolveResult = await Ticket.aggregate([
      {
        $match: {
          status: 'RESOLVED',
          resolvedAt: { $exists: true },
          claimedAt: { $exists: true }
        }
      },
      {
        $project: {
          resolveSeconds: {
            $divide: [
              { $subtract: ['$resolvedAt', '$claimedAt'] },
              1000
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgResolveSeconds: { $avg: '$resolveSeconds' }
        }
      }
    ]);
    
    const avgResolveSeconds = avgResolveResult.length > 0
      ? Math.round(avgResolveResult[0].avgResolveSeconds)
      : 0;
    
    // Count tickets by status
    const statusCounts = await Ticket.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    const statusMap = {};
    statusCounts.forEach(item => {
      statusMap[item._id] = item.count;
    });
    
    // Resolved tickets in last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const resolvedLastHour = await Ticket.countDocuments({
      status: 'RESOLVED',
      resolvedAt: { $gte: oneHourAgo }
    });
    
    // Mentor leaderboard (resolved count in last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const leaderboard = await Ticket.aggregate([
      {
        $match: {
          status: 'RESOLVED',
          resolvedAt: { $gte: sevenDaysAgo },
          mentorId: { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: '$mentorId',
          resolvedCount: { $sum: 1 }
        }
      },
      {
        $sort: { resolvedCount: -1 }
      },
      {
        $limit: 10
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'mentor'
        }
      },
      {
        $unwind: '$mentor'
      },
      {
        $project: {
          mentorId: '$_id',
          mentorName: '$mentor.name',
          mentorEmail: '$mentor.email',
          resolvedCount: 1
        }
      }
    ]);
    
    return {
      avgWaitSeconds,
      avgResolveSeconds,
      pendingCount: statusMap.PENDING || 0,
      claimedCount: statusMap.CLAIMED || 0,
      inProgressCount: statusMap.IN_PROGRESS || 0,
      resolvedCount: statusMap.RESOLVED || 0,
      cancelledCount: statusMap.CANCELLED || 0,
      resolvedLastHour,
      leaderboard
    };
  } catch (error) {
    logger.error('Error calculating queue stats:', error);
    throw error;
  }
};

module.exports = {
  getQueueStats
};


