import ImpactRecord from '../models/ImpactRecord.js';
import Post from '../models/Post.js';

// Get ESG impact data based on user role
export const getImpactData = async (req, res) => {
  try {
    const { role, _id: userId } = req.user;
    let filter = {};
    let populateOptions = [
      { path: 'businessId', select: 'businessName title industry location investmentNeeded status' },
      { path: 'ownerId', select: 'name email' },
      { path: 'approvedBy', select: 'name email' }
    ];

    // Role-based filtering
    if (role === 'business_owner') {
      // Business owners see only their own businesses' impact data
      filter.ownerId = userId;
    } else if (role === 'investor') {
      // Investors can see impact data for approved businesses they're tracking
      // For now, show all approved businesses (you can enhance this with SavedBusiness tracking)
      const approvedPosts = await Post.find({ status: 'approved' }).select('_id');
      const approvedPostIds = approvedPosts.map(post => post._id);
      filter.businessId = { $in: approvedPostIds };
    } else if (role === 'admin' || role === 'superadmin') {
      // Admins see all impact data (no filter needed)
      filter = {};
    } else {
      // Unknown role - return empty array
      return res.status(403).json({ 
        message: 'Unauthorized role', 
        data: [] 
      });
    }

    // Fetch impact records with filters
    const records = await ImpactRecord.find(filter)
      .populate(populateOptions)
      .sort({ timestamp: -1 })
      .limit(500);  // Limit to prevent overwhelming the client

    // Filter out records where businessId is null (deleted businesses)
    const validRecords = records.filter(record => record.businessId !== null);

    res.status(200).json(validRecords);
  } catch (err) {
    console.error('Error fetching impact data:', err);
    res.status(500).json({ 
      message: 'Failed to fetch impact data', 
      error: err.message 
    });
  }
};

// Export impact data (CSV/JSON)
export const exportImpactData = async (req, res) => {
  try {
    const { role, _id: userId } = req.user;
    const { format = 'json' } = req.query;  // Default to JSON
    let filter = {};

    // Apply same role-based filtering as getImpactData
    if (role === 'business_owner') {
      filter.ownerId = userId;
    } else if (role === 'investor') {
      const approvedPosts = await Post.find({ status: 'approved' }).select('_id');
      const approvedPostIds = approvedPosts.map(post => post._id);
      filter.businessId = { $in: approvedPostIds };
    }
    // Admins get all data (no filter)

    const records = await ImpactRecord.find(filter)
      .populate('businessId', 'businessName title industry')
      .sort({ timestamp: -1 });

    if (format === 'csv') {
      // Generate CSV
      const csvRows = [];
      
      // Headers
      csvRows.push([
        'Business Name',
        'Industry',
        'Environmental (E)',
        'Social (S)',
        'Governance (G)',
        'Total Score',
        'Carbon Reduction',
        'Community Projects',
        'Diversity Index',
        'Governance Compliance',
        'Date',
        'Year',
        'Quarter'
      ].join(','));

      // Data rows
      records.forEach(record => {
        if (record.businessId) {  // Skip if business was deleted
          csvRows.push([
            `"${record.businessId.businessName || record.businessId.title || 'N/A'}"`,
            `"${record.businessId.industry || 'N/A'}"`,
            record.esgScores?.E || 0,
            record.esgScores?.S || 0,
            record.esgScores?.G || 0,
            record.esgScores?.total || 0,
            record.metrics?.carbonReduction || 0,
            record.metrics?.communityProjects || 0,
            record.metrics?.diversityIndex || 0,
            record.metrics?.governanceCompliance || 0,
            new Date(record.timestamp).toISOString().split('T')[0],
            record.year || new Date(record.timestamp).getFullYear(),
            record.quarter || ''
          ].join(','));
        }
      });

      const csvString = csvRows.join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=impact-data-${Date.now()}.csv`);
      res.status(200).send(csvString);
    } else {
      // Return JSON
      const jsonData = records
        .filter(r => r.businessId)  // Skip deleted businesses
        .map(record => ({
          businessName: record.businessId.businessName || record.businessId.title,
          industry: record.businessId.industry,
          esgScores: record.esgScores,
          metrics: record.metrics,
          timestamp: record.timestamp,
          year: record.year,
          quarter: record.quarter
        }));

      res.status(200).json(jsonData);
    }
  } catch (err) {
    console.error('Error exporting impact data:', err);
    res.status(500).json({ 
      message: 'Failed to export impact data', 
      error: err.message 
    });
  }
};

// Get impact analytics/summary
export const getImpactAnalytics = async (req, res) => {
  try {
    const { role, _id: userId } = req.user;
    let filter = {};

    // Apply role-based filtering
    if (role === 'business_owner') {
      filter.ownerId = userId;
    } else if (role === 'investor') {
      const approvedPosts = await Post.find({ status: 'approved' }).select('_id');
      const approvedPostIds = approvedPosts.map(post => post._id);
      filter.businessId = { $in: approvedPostIds };
    }

    // Calculate aggregate statistics
    const analytics = await ImpactRecord.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          avgE: { $avg: '$esgScores.E' },
          avgS: { $avg: '$esgScores.S' },
          avgG: { $avg: '$esgScores.G' },
          avgTotal: { $avg: '$esgScores.total' },
          totalRecords: { $sum: 1 },
          totalCarbonReduction: { $sum: '$metrics.carbonReduction' },
          totalCommunityProjects: { $sum: '$metrics.communityProjects' }
        }
      }
    ]);

    // Get trend data (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const trendData = await ImpactRecord.aggregate([
      { 
        $match: { 
          ...filter,
          timestamp: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: { 
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' }
          },
          avgTotal: { $avg: '$esgScores.total' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.status(200).json({
      summary: analytics[0] || {
        avgE: 0,
        avgS: 0,
        avgG: 0,
        avgTotal: 0,
        totalRecords: 0,
        totalCarbonReduction: 0,
        totalCommunityProjects: 0
      },
      trend: trendData
    });
  } catch (err) {
    console.error('Error fetching impact analytics:', err);
    res.status(500).json({ 
      message: 'Failed to fetch impact analytics', 
      error: err.message 
    });
  }
};

// Create impact record (for testing or manual entry)
export const createImpactRecord = async (req, res) => {
  try {
    const { businessId, esgScores, metrics } = req.body;

    // Verify the business exists and get owner info
    const business = await Post.findById(businessId).populate('createdBy');
    
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    // Check authorization - only admins or the business owner can create impact records
    const { role, _id: userId } = req.user;
    if (role !== 'admin' && role !== 'superadmin' && business.createdBy._id.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Unauthorized to create impact record for this business' });
    }

    // Create the impact record
    const impactRecord = await ImpactRecord.create({
      businessId,
      ownerId: business.createdBy._id,
      esgScores,
      metrics,
      approvedBy: req.user._id,
      timestamp: new Date()
    });

    const populatedRecord = await ImpactRecord.findById(impactRecord._id)
      .populate('businessId', 'businessName title industry')
      .populate('ownerId', 'name email')
      .populate('approvedBy', 'name email');

    res.status(201).json(populatedRecord);
  } catch (err) {
    console.error('Error creating impact record:', err);
    res.status(500).json({ 
      message: 'Failed to create impact record', 
      error: err.message 
    });
  }
};

// Sync impact records from approved posts (utility function)
export const syncImpactRecords = async (req, res) => {
  try {
    // Only admins can sync
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Get all approved posts with ESG scores
    const approvedPosts = await Post.find({ 
      status: 'approved',
      'esgScore.total': { $gt: 0 }
    }).populate('createdBy');

    let syncedCount = 0;
    let skippedCount = 0;

    for (const post of approvedPosts) {
      // Check if impact record already exists for this business
      const existingRecord = await ImpactRecord.findOne({ 
        businessId: post._id,
        timestamp: { 
          $gte: new Date(post.updatedAt).setHours(0, 0, 0, 0),
          $lt: new Date(post.updatedAt).setHours(23, 59, 59, 999)
        }
      });

      if (!existingRecord) {
        await ImpactRecord.create({
          businessId: post._id,
          ownerId: post.createdBy._id,
          esgScores: post.esgScore,
          approvedBy: post.approvedBy,
          timestamp: post.updatedAt,
          metrics: {
            carbonReduction: 0,  // These would need to be calculated or provided
            communityProjects: 0,
            diversityIndex: post.femaleEmployeesRatio || 0,
            governanceCompliance: post.isRegistered ? 1 : 0
          }
        });
        syncedCount++;
      } else {
        skippedCount++;
      }
    }

    res.status(200).json({ 
      message: 'Impact records synced successfully',
      synced: syncedCount,
      skipped: skippedCount,
      total: approvedPosts.length
    });
  } catch (err) {
    console.error('Error syncing impact records:', err);
    res.status(500).json({ 
      message: 'Failed to sync impact records', 
      error: err.message 
    });
  }
};