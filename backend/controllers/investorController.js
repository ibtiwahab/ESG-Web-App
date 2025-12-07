// controllers/investorController.js - COMPLETE FIX
// ALL functions with proper error handling

import SavedBusiness from '../models/SavedBusiness.js';
import Interest from '../models/Interest.js';
import Post from '../models/Post.js';
import { sendInterestEmails } from '../config/emailConfig.js';

// Get all saved businesses for the current investor
export const getSavedBusinesses = async (req, res) => {
  try {
    const savedBusinesses = await SavedBusiness.find({ investor: req.user._id })
      .sort({ createdAt: -1 });
    
    res.status(200).json(savedBusinesses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch saved businesses', error: err.message });
  }
};

// Save a business for the current investor
export const saveBusiness = async (req, res) => {
  const { businessId } = req.body;

  try {
    console.log('Save business request:', { businessId, investor: req.user._id });
    
    // Validate businessId
    if (!businessId) {
      return res.status(400).json({ message: 'Business ID is required' });
    }

    // Check if business exists
    const business = await Post.findOne({ _id: businessId, status: 'approved' });
    if (!business) {
      return res.status(404).json({ message: 'Business post not found or not approved' });
    }

    // Check if already saved
    const existing = await SavedBusiness.findOne({ 
      investor: req.user._id, 
      business: businessId 
    });

    if (existing) {
      return res.status(400).json({ message: 'Business already saved' });
    }

    // Create saved business record
    const savedBusiness = await SavedBusiness.create({
      investor: req.user._id,
      business: businessId,
      businessName: business.title || business.businessName,
      industry: business.industry || 'Not specified',
      location: business.location || 'Not specified',
      investmentNeeded: business.investmentNeeded || 0
    });

    console.log('Business saved successfully:', savedBusiness);
    res.status(201).json(savedBusiness);
  } catch (err) {
    console.error('Error saving business:', err);
    res.status(500).json({ message: 'Failed to save business', error: err.message });
  }
};

// FIXED: Remove saved business by businessId (not saved record ID)
export const removeSavedBusiness = async (req, res) => {
  const { businessId } = req.params;
  
  try {
    console.log('Unsave business request:', { businessId, investor: req.user._id });
    
    const result = await SavedBusiness.findOneAndDelete({
      business: businessId,  // ← FIXED: Use businessId
      investor: req.user._id
    });

    if (!result) {
      return res.status(404).json({ message: 'Saved business not found' });
    }

    console.log('Business unsaved successfully');
    res.status(200).json({ message: 'Business removed from saved list' });
  } catch (err) {
    console.error('Error unsaving business:', err);
    res.status(500).json({ message: 'Failed to remove saved business', error: err.message });
  }
};

// Check if business is saved
export const checkSaved = async (req, res) => {
  const { businessId } = req.params;
  
  try {
    const saved = await SavedBusiness.findOne({
      investor: req.user._id,
      business: businessId
    });
    
    res.status(200).json({ 
      isSaved: !!saved,
      saved: saved || null
    });
  } catch (err) {
    console.error('Error checking saved status:', err);
    res.status(500).json({ 
      message: 'Failed to check saved status', 
      error: err.message 
    });
  }
};

// Get all investment interests for the current investor
export const getInterests = async (req, res) => {
  try {
    const interests = await Interest.find({ investor: req.user._id })
      .sort({ dateInterested: -1 });
    
    res.status(200).json(interests);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch interests', error: err.message });
  }
};

// Check if investor has expressed interest (CRITICAL FOR REVIEWS)
export const checkInterest = async (req, res) => {
  const { businessId } = req.params;
  
  try {
    const interest = await Interest.findOne({
      investor: req.user._id,
      business: businessId
    });
    
    res.status(200).json({ 
      hasInterest: !!interest,
      interest: interest || null
    });
  } catch (err) {
    console.error('Error checking interest:', err);
    res.status(500).json({ 
      message: 'Failed to check interest', 
      error: err.message 
    });
  }
};

// Express interest in a business (WITH EMAIL NOTIFICATIONS)
export const expressInterest = async (req, res) => {
  const { businessId, message } = req.body;

  try {
    console.log('Express interest request:', { businessId, investor: req.user._id });
    
    // Validate businessId
    if (!businessId) {
      return res.status(400).json({ message: 'Business ID is required' });
    }

    // Check if business exists and populate creator details
    const business = await Post.findOne({ _id: businessId, status: 'approved' })
      .populate('createdBy', 'name email');
      
    if (!business) {
      console.log('Business not found or not approved:', businessId);
      return res.status(404).json({ message: 'Business post not found or not approved' });
    }

    // Check if already expressed interest
    const existing = await Interest.findOne({ 
      investor: req.user._id, 
      business: businessId 
    });

    if (existing) {
      console.log('Interest already exists:', existing);
      return res.status(400).json({ 
        message: 'Interest already expressed for this business',
        interest: existing 
      });
    }

    // Create interest record
    const interest = await Interest.create({
      investor: req.user._id,
      business: businessId,
      businessName: business.title || business.businessName,
      industry: business.industry || 'Not specified',
      contactName: business.createdBy.name,
      contactEmail: business.createdBy.email,
      message: message || '',
      status: 'Pending'
    });

    console.log('Interest created successfully:', interest);

    // Send email notifications (async, non-blocking)
    if (sendInterestEmails) {
      const investorInfo = {
        name: req.user.name,
        email: req.user.email
      };

      const businessInfo = {
        id: business._id,
        title: business.title || business.businessName,
        industry: business.industry,
        contactName: business.createdBy.name,
        contactEmail: business.createdBy.email
      };

      sendInterestEmails(investorInfo, businessInfo, message)
        .then(result => {
          if (result.success) {
            console.log('✅ Email notifications sent successfully');
          } else {
            console.error('⚠️ Email sending failed, but interest was recorded');
          }
        })
        .catch(err => {
          console.error('⚠️ Email error (non-blocking):', err);
        });
    }

    res.status(201).json(interest);
  } catch (err) {
    console.error('Error expressing interest:', err);
    res.status(500).json({ message: 'Failed to express interest', error: err.message });
  }
};

// Get interest analytics (aggregated data for charts)
export const getInterestAnalytics = async (req, res) => {
  try {
    const businessInterestData = await Interest.aggregate([
      {
        $group: {
          _id: "$business",
          interestCount: { $sum: 1 },
          businessName: { $first: "$businessName" },
          industry: { $first: "$industry" }
        }
      },
      {
        $lookup: {
          from: "posts",
          localField: "_id",
          foreignField: "_id",
          as: "businessDetails"
        }
      },
      {
        $unwind: {
          path: "$businessDetails",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 1,
          interestCount: 1,
          businessName: {
            $ifNull: ["$businessDetails.title", "$businessName"]
          },
          industry: {
            $ifNull: ["$businessDetails.industry", "$industry"]
          },
          status: "$businessDetails.status"
        }
      },
      {
        $match: {
          status: "approved"
        }
      },
      {
        $sort: { interestCount: -1 }
      }
    ]);

    const totalInterests = await Interest.countDocuments();
    const uniqueBusinesses = await Interest.distinct('business');
    const recentInterests = await Interest.find()
      .sort({ dateInterested: -1 })
      .limit(5)
      .populate('business', 'title')
      .lean();

    res.status(200).json({
      businessInterestData,
      statistics: {
        totalInterests,
        uniqueBusinesses: uniqueBusinesses.length,
        averageInterestsPerBusiness: uniqueBusinesses.length > 0 
          ? (totalInterests / uniqueBusinesses.length).toFixed(2)
          : 0
      },
      recentInterests
    });
  } catch (err) {
    console.error('Error fetching interest analytics:', err);
    res.status(500).json({ message: 'Failed to fetch interest analytics', error: err.message });
  }
};

// Get interest analytics for a specific business
export const getBusinessInterestCount = async (req, res) => {
  try {
    const { businessId } = req.params;
    
    const count = await Interest.countDocuments({ business: businessId });
    const interests = await Interest.find({ business: businessId })
      .populate('investor', 'name email')
      .sort({ dateInterested: -1 });

    res.status(200).json({
      businessId,
      interestCount: count,
      interests
    });
  } catch (err) {
    console.error('Error fetching business interest count:', err);
    res.status(500).json({ message: 'Failed to fetch business interest count', error: err.message });
  }
};

// Update interest status
export const updateInterestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['Pending', 'Contacted', 'In Discussion', 'Declined', 'Invested'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const interest = await Interest.findOne({ 
      _id: id, 
      investor: req.user._id 
    });

    if (!interest) {
      return res.status(404).json({ message: 'Interest record not found' });
    }

    interest.status = status;
    await interest.save();

    res.status(200).json(interest);
  } catch (err) {
    console.error('Error updating interest status:', err);
    res.status(500).json({ message: 'Failed to update interest status', error: err.message });
  }
};