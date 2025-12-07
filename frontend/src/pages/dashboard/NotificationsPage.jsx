// src/pages/dashboard/NotificationsPage.jsx
// Complete Notifications Page Component

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaBell, 
  FaCheck, 
  FaEnvelope, 
  FaStar, 
  FaTimes, 
  FaTrash,
  FaCheckCircle 
} from 'react-icons/fa';
import API from '../../api';
import { toast } from 'react-toastify';
import { formatDistanceToNow } from 'date-fns';

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState('all'); // all, unread, read

  useEffect(() => {
    fetchNotifications();
  }, [page, filter]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/notifications?page=${page}&limit=20`);
      
      let filteredNotifications = res.data.notifications;
      
      // Apply filter
      if (filter === 'unread') {
        filteredNotifications = filteredNotifications.filter(n => !n.isRead);
      } else if (filter === 'read') {
        filteredNotifications = filteredNotifications.filter(n => n.isRead);
      }
      
      setNotifications(filteredNotifications);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await API.put(`/notifications/${notificationId}/read`);
      setNotifications(notifications.map(n => 
        n._id === notificationId ? { ...n, isRead: true, readAt: new Date() } : n
      ));
    } catch (err) {
      console.error('Failed to mark as read:', err);
      toast.error('Failed to mark notification as read');
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/mark-all-read');
      setNotifications(notifications.map(n => ({ ...n, isRead: true, readAt: new Date() })));
      toast.success('All notifications marked as read');
    } catch (err) {
      console.error('Failed to mark all as read:', err);
      toast.error('Failed to mark all notifications as read');
    }
  };

  const deleteNotification = async (notificationId) => {
    if (!window.confirm('Are you sure you want to delete this notification?')) return;
    
    try {
      await API.delete(`/notifications/${notificationId}`);
      setNotifications(notifications.filter(n => n._id !== notificationId));
      toast.success('Notification deleted');
    } catch (err) {
      console.error('Failed to delete notification:', err);
      toast.error('Failed to delete notification');
    }
  };

  const clearAllRead = async () => {
    if (!window.confirm('Are you sure you want to delete all read notifications?')) return;
    
    try {
      await API.delete('/notifications/clear-read');
      setNotifications(notifications.filter(n => !n.isRead));
      toast.success('All read notifications cleared');
    } catch (err) {
      console.error('Failed to clear notifications:', err);
      toast.error('Failed to clear read notifications');
    }
  };

  const handleNotificationClick = async (notification) => {
    // Mark as read if unread
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    // Navigate based on notification type
    if (notification.actionUrl) {
      navigate(notification.actionUrl);
    } else if (notification.relatedConversation) {
      navigate('/dashboard/messages');
    } else if (notification.relatedPost) {
      navigate(`/post/${notification.relatedPost}`);
    }
  };

  const getNotificationIcon = (type) => {
    const iconProps = { className: "text-xl" };
    
    switch (type) {
      case 'new_message':
        return <FaEnvelope {...iconProps} className="text-xl text-blue-500" />;
      case 'new_interest':
        return <FaStar {...iconProps} className="text-xl text-yellow-500" />;
      case 'new_review':
        return <FaStar {...iconProps} className="text-xl text-purple-500" />;
      case 'review_approved':
        return <FaCheckCircle {...iconProps} className="text-xl text-green-500" />;
      case 'review_rejected':
        return <FaTimes {...iconProps} className="text-xl text-red-500" />;
      case 'post_approved':
        return <FaCheckCircle {...iconProps} className="text-xl text-green-500" />;
      case 'post_rejected':
        return <FaTimes {...iconProps} className="text-xl text-red-500" />;
      default:
        return <FaBell {...iconProps} className="text-xl text-gray-500" />;
    }
  };

  const getNotificationBgColor = (notification) => {
    if (!notification.isRead) {
      return 'bg-blue-50 border-l-4 border-l-blue-600';
    }
    return 'bg-white';
  };

  if (loading && page === 1) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center">
                <FaBell className="mr-3 text-blue-600" />
                Notifications
              </h1>
              <p className="text-gray-600 mt-1">
                {notifications.filter(n => !n.isRead).length} unread notification(s)
              </p>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {/* <button
                onClick={markAllAsRead}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                disabled={notifications.filter(n => !n.isRead).length === 0}
              >
                <FaCheck className="mr-2" />
                Mark All Read
              </button> */}
              
              {/* <button
                onClick={clearAllRead}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                disabled={notifications.filter(n => n.isRead).length === 0}
              >
                <FaTrash className="mr-2" />
                Clear Read
              </button> */}
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setFilter('all')}
              className={`flex-1 px-6 py-3 font-medium transition-colors ${
                filter === 'all'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`flex-1 px-6 py-3 font-medium transition-colors ${
                filter === 'unread'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
            >
              Unread ({notifications.filter(n => !n.isRead).length})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`flex-1 px-6 py-3 font-medium transition-colors ${
                filter === 'read'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
            >
              Read ({notifications.filter(n => n.isRead).length})
            </button>
          </div>
        </div>

        {/* Notifications List */}
        {notifications.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <FaBell className="mx-auto text-6xl text-gray-300 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {filter === 'unread' ? 'No unread notifications' : 
               filter === 'read' ? 'No read notifications' : 
               'No notifications'}
            </h3>
            <p className="text-gray-500">
              {filter === 'all' 
                ? "You're all caught up! Check back later for updates." 
                : `You don't have any ${filter} notifications.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`${getNotificationBgColor(notification)} rounded-lg shadow-md p-4 transition-all hover:shadow-lg cursor-pointer`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 mb-1">
                          {notification.title}
                        </h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {notification.message}
                        </p>
                        <p className="text-gray-400 text-xs mt-2">
                          {formatDistanceToNow(new Date(notification.createdAt), { 
                            addSuffix: true 
                          })}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {!notification.isRead && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(notification._id);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                            title="Mark as read"
                          >
                            <FaCheck />
                          </button>
                        )}
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notification._id);
                          }}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                          title="Delete notification"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>

                    {/* Read status indicator */}
                    {notification.isRead && notification.readAt && (
                      <div className="mt-2 flex items-center text-xs text-gray-400">
                        <FaCheck className="mr-1" />
                        Read {formatDistanceToNow(new Date(notification.readAt), { 
                          addSuffix: true 
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-8">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="px-4 py-2 bg-white text-gray-700 rounded-lg shadow-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            
            <div className="flex items-center gap-2">
              {[...Array(totalPages)].map((_, index) => (
                <button
                  key={index + 1}
                  onClick={() => setPage(index + 1)}
                  className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                    page === index + 1
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
            
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="px-4 py-2 bg-white text-gray-700 rounded-lg shadow-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;