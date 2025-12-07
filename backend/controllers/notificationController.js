// controllers/notificationController.js
import Notification from '../models/Notification.js';

export const createNotification = async (notificationData) => {
  try {
    const notification = await Notification.create(notificationData);
    return notification;
  } catch (err) {
    console.error('Error creating notification:', err);
    throw err;
  }
};

export const getUserNotifications = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('relatedUser', 'name email')
      .populate('relatedPost', 'title businessName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Notification.countDocuments({ recipient: req.user._id });
    const unreadCount = await Notification.countDocuments({ 
      recipient: req.user._id, 
      isRead: false 
    });
    
    res.status(200).json({
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      unreadCount
    });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ 
      message: 'Failed to fetch notifications', 
      error: err.message 
    });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ 
      recipient: req.user._id, 
      isRead: false 
    });
    
    res.status(200).json({ unreadCount: count });
  } catch (err) {
    console.error('Error getting unread count:', err);
    res.status(500).json({ 
      message: 'Failed to get unread count', 
      error: err.message 
    });
  }
};

export const markAsRead = async (req, res) => {
  const { notificationId } = req.params;
  
  try {
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id
    });
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
    
    res.status(200).json(notification);
  } catch (err) {
    console.error('Error marking notification as read:', err);
    res.status(500).json({ 
      message: 'Failed to mark notification as read', 
      error: err.message 
    });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { 
        recipient: req.user._id, 
        isRead: false 
      },
      { 
        $set: { 
          isRead: true, 
          readAt: new Date() 
        } 
      }
    );
    
    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Error marking all notifications as read:', err);
    res.status(500).json({ 
      message: 'Failed to mark all notifications as read', 
      error: err.message 
    });
  }
};

export const deleteNotification = async (req, res) => {
  const { notificationId } = req.params;
  
  try {
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: req.user._id
    });
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (err) {
    console.error('Error deleting notification:', err);
    res.status(500).json({ 
      message: 'Failed to delete notification', 
      error: err.message 
    });
  }
};

export const deleteAllRead = async (req, res) => {
  try {
    await Notification.deleteMany({
      recipient: req.user._id,
      isRead: true
    });
    
    res.status(200).json({ message: 'All read notifications deleted successfully' });
  } catch (err) {
    console.error('Error deleting read notifications:', err);
    res.status(500).json({ 
      message: 'Failed to delete read notifications', 
      error: err.message 
    });
  }
};