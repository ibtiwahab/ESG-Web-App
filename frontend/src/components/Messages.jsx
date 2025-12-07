// src/pages/dashboard/Messages.jsx
// COMPLETE FIX: Handles API response wrapper, date validation, WhatsApp layout
// FIXED: Proper scrolling behavior and conversation list visibility

import React, { useState, useEffect, useContext, useRef } from 'react';
import { FaPaperPlane, FaInbox, FaArchive, FaUser } from 'react-icons/fa';
import { formatDistanceToNow } from 'date-fns';
import API from '../api';
import { AuthContext } from '../context/AuthContext';

const Messages = () => {
  const { user } = useContext(AuthContext);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState('active');
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  useEffect(() => {
    fetchConversations();
    
    const interval = setInterval(() => {
      if (selectedConversation) {
        fetchMessages(selectedConversation._id);
      }
      fetchConversations();
    }, 30000);

    return () => clearInterval(interval);
  }, [filter]);

  useEffect(() => {
    // Only auto-scroll if user is near bottom or just sent a message
    if (shouldAutoScroll && !isUserScrolling) {
      scrollToBottom();
    }
  }, [messages, shouldAutoScroll, isUserScrolling]);

  // Detect when user manually scrolls
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      
      // If user scrolls up, disable auto-scroll
      if (!isAtBottom) {
        setIsUserScrolling(true);
        setShouldAutoScroll(false);
      } else {
        // If user scrolls back to bottom, re-enable auto-scroll
        setIsUserScrolling(false);
        setShouldAutoScroll(true);
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await API.get('/messages/conversations', {
        params: { archived: filter === 'archived' }
      });
      setConversations(res.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const res = await API.get(`/messages/conversation/${conversationId}`);
      
      // CRITICAL FIX: Handle API response structure
      // The API returns { messages: [...], pagination: {...} }
      const messagesData = res.data.messages || res.data || [];
      
      console.log('Messages response:', res.data);
      console.log('Messages array:', messagesData);
      
      setMessages(Array.isArray(messagesData) ? messagesData : []);
      
      // Mark as read
      await API.put(`/messages/conversation/${conversationId}/read`);
      
      // Update conversation in list
      setConversations(prev =>
        prev.map(conv =>
          conv._id === conversationId
            ? { ...conv, unreadCount: 0 }
            : conv
        )
      );
    } catch (err) {
      console.error('Error fetching messages:', err);
      setMessages([]); // Set empty array on error
    }
  };

  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation);
    setShouldAutoScroll(true); // Re-enable auto-scroll when switching conversations
    setIsUserScrolling(false);
    fetchMessages(conversation._id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      setSending(true);
      setShouldAutoScroll(true); // Enable auto-scroll when sending
      setIsUserScrolling(false);
      
      const res = await API.post('/messages/send', {
        conversationId: selectedConversation._id,
        content: newMessage
      });
      
      console.log('Send message response:', res.data);
      
      setNewMessage('');
      await fetchMessages(selectedConversation._id);
      await fetchConversations();
    } catch (err) {
      console.error('Error sending message:', err);
      alert(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleArchiveConversation = async (conversationId, archive) => {
    try {
      await API.put(`/messages/conversation/${conversationId}/archive`, { archived: archive });
      await fetchConversations();
      if (selectedConversation?._id === conversationId) {
        setSelectedConversation(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Error archiving conversation:', err);
    }
  };

  const getOtherParticipant = (conversation) => {
    if (!conversation || !user) return null;
    
    if (user.role === 'investor') {
      return conversation.business || conversation.businessOwner;
    } else {
      return conversation.investor;
    }
  };

  const getOtherParticipantName = (conversation) => {
    const other = getOtherParticipant(conversation);
    return other?.name || other?.businessName || 'Unknown User';
  };

  const isMyMessage = (message) => {
    if (!message || !message.sender || !user) return false;
    return message.sender?._id === user._id || message.sender === user._id;
  };

  const getSenderName = (message) => {
    if (isMyMessage(message)) {
      return 'You';
    }
    return message.sender?.name || message.sender?.businessName || 'Unknown';
  };

  // FIXED: Safe date formatting
  const formatDate = (dateString) => {
    if (!dateString) return 'Just now';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Just now';
      }
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Just now';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Messages</h1>

      {/* Filter Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <div className="flex space-x-8">
          <button
            onClick={() => setFilter('active')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${
              filter === 'active'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FaInbox className="inline mr-2" />
            Active Conversations
          </button>
          {/* <button
            onClick={() => setFilter('archived')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${
              filter === 'archived'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FaArchive className="inline mr-2" />
            Archived
          </button> */}
        </div>
      </div>

      {/* FIXED: Removed overflow-hidden and added proper height management */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white rounded-lg shadow-lg" style={{ height: '600px' }}>
        {/* Conversations List - FIXED: Proper scrolling */}
        <div className="md:col-span-1 border-r border-gray-200 flex flex-col h-full">
          <div className="p-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
            <h2 className="font-semibold text-gray-700">
              {filter === 'active' ? 'Active' : 'Archived'} ({conversations.length})
            </h2>
          </div>
          
          {/* FIXED: Scrollable conversation list */}
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <FaInbox className="mx-auto text-4xl mb-2 text-gray-300" />
                <p>No {filter} conversations</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {conversations.map(conversation => {
                  const participantName = getOtherParticipantName(conversation);
                  
                  return (
                    <div
                      key={conversation._id}
                      onClick={() => handleSelectConversation(conversation)}
                      className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedConversation?._id === conversation._id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center flex-1 min-w-0">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <FaUser className="text-blue-600" />
                          </div>
                          <div className="ml-3 flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {participantName}
                            </p>
                            {conversation.lastMessage && (
                              <p className="text-sm text-gray-500 truncate">
                                {conversation.lastMessage.content?.substring(0, 30)}...
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="ml-2 flex-shrink-0 flex flex-col items-end">
                          {conversation.lastMessage && (
                            <p className="text-xs text-gray-400">
                              {formatDate(conversation.lastMessage.timestamp)}
                            </p>
                          )}
                          {conversation.unreadCount > 0 && (
                            <span className="mt-1 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                              {conversation.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="md:col-span-2 flex flex-col h-3/5">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <FaUser className="text-blue-600" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {getOtherParticipantName(selectedConversation)}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {user.role === 'investor' ? 'Business Owner' : 'Investor'}
                      </p>
                    </div>
                  </div>
                  
                  {/* <button
                    onClick={() => handleArchiveConversation(
                      selectedConversation._id,
                      filter === 'active'
                    )}
                    className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                  >
                    <FaArchive className="inline mr-2" />
                    {filter === 'active' ? 'Archive' : 'Unarchive'}
                  </button> */}
                </div>
              </div>

              {/* Messages - FIXED: Proper scrolling with ref */}
              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"
              >
                {!Array.isArray(messages) || messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <FaInbox className="mx-auto text-5xl mb-3 text-gray-300" />
                      <p>No messages yet</p>
                      <p className="text-sm mt-1">Start the conversation!</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map(message => {
                      const isMine = isMyMessage(message);
                      const senderName = getSenderName(message);
                      
                      return (
                        <div
                          key={message._id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className="max-w-[70%]">
                            {/* Sender Name */}
                            <div className={`text-xs mb-1 ${
                              isMine ? 'text-right text-blue-600' : 'text-left text-gray-600'
                            }`}>
                              {senderName}
                            </div>
                            
                            {/* Message Bubble */}
                            <div className={`rounded-lg px-4 py-2 ${
                              isMine
                                ? 'bg-blue-600 text-white rounded-br-none'
                                : 'bg-white text-gray-900 rounded-bl-none shadow-md'
                            }`}>
                              <p className="text-sm break-words">{message.content}</p>
                              <p className={`text-xs mt-1 ${
                                isMine ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {formatDate(message.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Message Input */}
              <div className="p-4 bg-white border-t border-gray-200 flex-shrink-0">
                <form onSubmit={handleSendMessage} className="flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !newMessage.trim()}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center"
                  >
                    <FaPaperPlane className="mr-2" />
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 bg-gray-50">
              <div className="text-center">
                <FaInbox className="mx-auto text-6xl mb-4 text-gray-300" />
                <p className="text-lg">Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;