import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import API from "../../api";
import { AuthContext } from '../../context/AuthContext';

const PendingPosts = () => {
  const [pendingPosts, setPendingPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  
  // ESG Scores state
  const [esgE, setEsgE] = useState(7);
  const [esgS, setEsgS] = useState(7);
  const [esgG, setEsgG] = useState(7);
  
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  
  // Calculate total ESG score based on weighted average: E (40%), S (35%), G (25%)
  const calculateTotalESG = () => {
    return ((esgE * 0.4) + (esgS * 0.35) + (esgG * 0.25)).toFixed(1);
  };
  
  useEffect(() => {
    // Debug log for authentication troubleshooting
    console.log('Auth context user:', user);
    
    if (loading) {
      checkAuthAndFetchPosts();
    }
  }, [user]); // Re-run effect when user state changes

  const checkAuthAndFetchPosts = async () => {
    try {
      // Ensure we wait for the auth context to be fully loaded
      if (!user) {
        console.log('User context not loaded yet, waiting...');
        return; // Exit and wait for user context to update
      }
      
      // Debug: Check user object structure
      console.log('User object structure:', JSON.stringify(user, null, 2));
      
      // Generate a JWT token from user object if it doesn't exist
      let token = user.token || user.accessToken || (user.auth && user.auth.token);
      
      if (!token) {
        console.log('No token found in user object, generating from user data...');
        token = `${user._id}.${Date.now()}.${user.role || 'role'}`;
        console.log('Generated temporary token for API calls');
      }
      
      // Store token in sessionStorage as backup
      try {
        sessionStorage.setItem('authToken', token);
        console.log('Token stored in session storage');
      } catch (storageErr) {
        console.warn('Could not store token in session storage:', storageErr);
      }
      
      // Check if user has admin privileges
      const hasAdminPrivileges = checkAdminPrivileges(user);
      
      if (!hasAdminPrivileges) {
        console.error('Access denied: User does not have admin privileges', user);
        setError('You do not have permission to access this page');
        setLoading(false);
        return;
      }
      
      console.log('User has admin privileges, proceeding to fetch posts');
      await fetchPendingPosts(token);
    } catch (err) {
      console.error('Auth check error:', err);
      setError('Authentication error: ' + err.message);
      setLoading(false);
    }
  };

  // Helper function to check admin privileges
  const checkAdminPrivileges = (userObj) => {
    if (!userObj) return false;
    
    return (
      (Array.isArray(userObj.roles) && 
        (userObj.roles.includes('admin') || userObj.roles.includes('superadmin'))) ||
      (userObj.role === 'admin' || userObj.role === 'superadmin') ||
      (userObj.auth && userObj.auth.role && 
        (userObj.auth.role === 'admin' || userObj.auth.role === 'superadmin')) ||
      (userObj.isAdmin === true) ||
      (userObj.admin === true) ||
      (userObj.type === 'admin' || userObj.type === 'superadmin')
    );
  };

  const fetchPendingPosts = async (authToken) => {
    try {
      setLoading(true);
      setError(null);
      
      const token = authToken || 
                   (user && (user.token || user.accessToken)) || 
                   sessionStorage.getItem('authToken');
      
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      console.log('Token found, attempting to fetch pending posts');
      
      const endpoints = ['/posts/admin/pending'];
      const alternatePaths = ['/posts/admin/pending', '/admin/pending'];
      
      alternatePaths.forEach(path => {
        endpoints.push(path);
        endpoints.push(`/${path}`);
      });
      
      let response = null;
      let lastError = null;
      
      for (const endpoint of endpoints) {
        try {
          console.log(`Making request to endpoint: ${endpoint}`);
          response = await API.get(endpoint, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          console.log(`Success with endpoint: ${endpoint}`);
          break;
        } catch (err) {
          console.log(`Failed with endpoint ${endpoint}:`, err.message);
          lastError = err;
          
          if (err.response && err.response.status === 401) {
            console.error('Authentication token appears to be invalid or expired');
          }
        }
      }
      
      if (!response) {
        throw lastError || new Error('Failed to fetch pending posts from all attempted endpoints');
      }
      
      console.log('Pending posts response:', response);
      
      if (response?.data) {
        if (Array.isArray(response.data)) {
          console.log('Found pending posts:', response.data.length);
          setPendingPosts(response.data);
        } else if (response.data.posts && Array.isArray(response.data.posts)) {
          console.log('Found pending posts in data.posts:', response.data.posts.length);
          setPendingPosts(response.data.posts);
        } else if (response.data.data && Array.isArray(response.data.data)) {
          console.log('Found pending posts in data.data:', response.data.data.length);
          setPendingPosts(response.data.data);
        } else {
          console.error('Invalid response format:', response.data);
          setError('Received invalid data format from server');
        }
      } else {
        console.error('No data received from server');
        setError('No data received from server');
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to fetch pending posts: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReview = (post) => {
    setSelectedPost(post);
    setReviewStatus('');
    setRejectionReason('');
    
    // Reset ESG scores to default values
    setEsgE(7);
    setEsgS(7);
    setEsgG(7);
  };

  const handleCloseReview = () => {
    setSelectedPost(null);
    setRejectionReason('');
    setReviewStatus('');
  };

  const handleReviewSubmit = async (status) => {
    if (status === 'rejected' && !rejectionReason.trim()) {
      setError('Please provide a reason for rejection');
      setReviewStatus('error');
      return;
    }

    try {
      setReviewStatus('processing');
      setError(null);

      const token = user.token || user.accessToken || sessionStorage.getItem('authToken');
      
      if (!token) {
        throw new Error('No authentication token available');
      }

      const reviewData = {
        status,
        ...(status === 'rejected' && { rejectionReason }),
        ...(status === 'approved' && { 
          esgScore: {
            E: parseFloat(esgE),
            S: parseFloat(esgS),
            G: parseFloat(esgG),
            total: parseFloat(calculateTotalESG())
          }
        })
      };

      console.log('Submitting review:', reviewData);

      const response = await API.put(
        `/posts/admin/review/${selectedPost._id}`,
        reviewData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Review response:', response.data);

      setReviewStatus('success');
      
      // Remove the reviewed post from the list
      setPendingPosts(prevPosts => prevPosts.filter(p => p._id !== selectedPost._id));
      
      // Close modal after delay
      setTimeout(() => {
        handleCloseReview();
      }, 1500);

    } catch (err) {
      console.error('Review submission error:', err);
      setError('Failed to submit review: ' + (err.response?.data?.message || err.message));
      setReviewStatus('error');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const getESGBadgeColor = (score) => {
    if (score >= 8) return 'bg-green-100 text-green-800';
    if (score >= 6) return 'bg-yellow-100 text-yellow-800';
    if (score >= 4) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading pending posts...</p>
        </div>
      </div>
    );
  }

  if (error && !selectedPost) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md">
          <p className="font-bold">Error</p>
          <p>{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Pending Posts Review</h1>
          <p className="text-gray-600 mt-2">Review and approve or reject business listings</p>
        </div>

        {pendingPosts.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 text-lg">No pending posts to review</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingPosts.map((post) => (
              <div key={post._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                {/* POST IMAGE - NEW FEATURE */}
                {post.image && post.image.url ? (
                  <div className="relative h-48 bg-gray-200 overflow-hidden">
                    <img
                      src={post.image.url}
                      alt={post.businessName || post.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.error('Image failed to load:', post.image.url);
                        e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available';
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-yellow-500 text-white px-2 py-1 rounded text-xs font-semibold">
                      PENDING
                    </div>
                  </div>
                ) : (
                  <div className="h-48 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                    <div className="text-center">
                      <svg className="w-16 h-16 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-gray-500 text-sm mt-2">No Image</p>
                    </div>
                    <div className="absolute top-2 right-2 bg-yellow-500 text-white px-2 py-1 rounded text-xs font-semibold">
                      PENDING
                    </div>
                  </div>
                )}

                <div className="p-4">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">
                    {post.businessName || post.title}
                  </h3>
                  
                  <div className="text-sm text-gray-600 mb-3">
                    <p className="mb-1">
                      <span className="font-medium">Industry:</span> {post.industry || 'N/A'}
                    </p>
                    <p className="mb-1">
                      <span className="font-medium">Investment:</span> {
                        post.investmentNeeded 
                          ? `$${Number(post.investmentNeeded).toLocaleString()}` 
                          : 'N/A'
                      }
                    </p>
                    <p className="mb-1">
                      <span className="font-medium">Posted by:</span> {post.createdBy?.name || 'Unknown'}
                    </p>
                  </div>
                  
                  <p className="text-sm text-gray-700 mb-4 line-clamp-3">
                    {post.description}
                  </p>
                  
                  <button
                    onClick={() => handleOpenReview(post)}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors"
                  >
                    Review Post
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Review Modal */}
        {selectedPost && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg max-w-4xl w-full my-8">
              <div className="p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-2xl font-bold text-gray-800">Review Post</h3>
                  <button
                    onClick={handleCloseReview}
                    className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>
                
                {/* POST IMAGE IN MODAL - NEW FEATURE */}
                {selectedPost.image && selectedPost.image.url && (
                  <div className="mb-6 rounded-lg overflow-hidden shadow-md">
                    <img
                      src={selectedPost.image.url}
                      alt={selectedPost.businessName || selectedPost.title}
                      className="w-full h-64 object-cover"
                      onError={(e) => {
                        console.error('Modal image failed to load:', selectedPost.image.url);
                        e.target.src = 'https://via.placeholder.com/800x400?text=Image+Not+Available';
                      }}
                    />
                  </div>
                )}
                
                <div className="mb-6">
                  <h4 className="text-lg font-semibold mb-2">{selectedPost.businessName || selectedPost.title}</h4>
                  <div className="text-sm text-gray-600 mb-2">
                    <span>Posted by: {selectedPost.createdBy?.name || 'Unknown'} ({selectedPost.createdBy?.email || 'No email'})</span>
                    <span className="mx-2">|</span>
                    <span>Date: {formatDate(selectedPost.createdAt)}</span>
                  </div>
                  <div className="bg-gray-50 p-4 rounded mt-2">
                    <p className="whitespace-pre-line">{selectedPost.description}</p>
                  </div>
                  
                  {/* Industry and investment details */}
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-gray-700">Industry</h5>
                      <p className="text-sm">{selectedPost.industry || 'Not specified'}</p>
                    </div>
                    <div>
                      <h5 className="text-sm font-medium text-gray-700">Investment Needed</h5>
                      <p className="text-sm">
                        {selectedPost.investmentNeeded ? 
                          `$${Number(selectedPost.investmentNeeded).toLocaleString()}` : 
                          'Not specified'}
                      </p>
                    </div>
                    {selectedPost.location && (
                      <div>
                        <h5 className="text-sm font-medium text-gray-700">Location</h5>
                        <p className="text-sm">{selectedPost.location}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {reviewStatus === 'success' ? (
                  <div className="p-4 bg-green-100 text-green-700 rounded text-center">
                    Post has been successfully {selectedPost.status === 'approved' ? 'approved' : 'rejected'}!
                  </div>
                ) : reviewStatus === 'error' ? (
                  <div className="p-4 bg-red-100 text-red-700 rounded">
                    {error}
                  </div>
                ) : (
                  <>
                    {/* ESG Scoring Section */}
                    <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
                      <h4 className="text-lg font-semibold mb-4 text-gray-800">ESG Score Assignment</h4>
                      <p className="text-sm text-gray-600 mb-4">
                        Assign ESG scores to evaluate this business's Environmental, Social, and Governance practices.
                      </p>
                      
                      {/* Environmental Score */}
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <label className="text-sm font-medium text-gray-700">
                            🌍 Environmental (E)
                          </label>
                          <span className="text-lg font-bold text-green-600">{esgE.toFixed(1)}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.1"
                          value={esgE}
                          onChange={(e) => setEsgE(parseFloat(e.target.value))}
                          className="w-full h-2 bg-green-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0</span>
                          <span>5</span>
                          <span>10</span>
                        </div>
                      </div>
                      
                      {/* Social Score */}
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <label className="text-sm font-medium text-gray-700">
                            👥 Social (S)
                          </label>
                          <span className="text-lg font-bold text-blue-600">{esgS.toFixed(1)}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.1"
                          value={esgS}
                          onChange={(e) => setEsgS(parseFloat(e.target.value))}
                          className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0</span>
                          <span>5</span>
                          <span>10</span>
                        </div>
                      </div>
                      
                      {/* Governance Score */}
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <label className="text-sm font-medium text-gray-700">
                            ⚖️ Governance (G)
                          </label>
                          <span className="text-lg font-bold text-purple-600">{esgG.toFixed(1)}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.1"
                          value={esgG}
                          onChange={(e) => setEsgG(parseFloat(e.target.value))}
                          className="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0</span>
                          <span>5</span>
                          <span>10</span>
                        </div>
                      </div>
                      
                      {/* Total Score Display */}
                      <div className="mt-6 p-3 bg-white rounded-lg shadow-sm border-2 border-blue-300">
                        <div className="flex justify-between items-center">
                          <span className="text-md font-semibold text-gray-700">Total ESG Score:</span>
                          <span className={`text-2xl font-bold px-4 py-1 rounded-full ${getESGBadgeColor(parseFloat(calculateTotalESG()))}`}>
                            {calculateTotalESG()} / 10
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          Weighted formula: E (40%) + S (35%) + G (25%)
                        </p>
                      </div>
                    </div>
                    
                    {/* Rejection Reason */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Rejection Reason (required if rejecting):
                      </label>
                      <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="w-full p-2 border rounded"
                        rows="3"
                        placeholder="Explain why this post is being rejected..."
                      ></textarea>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex justify-end space-x-3 mt-6">
                      <button
                        onClick={() => handleReviewSubmit('approved')}
                        disabled={reviewStatus === 'processing'}
                        className={`py-2 px-4 rounded ${
                          reviewStatus === 'processing'
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-green-600 text-white hover:bg-green-700'
                        }`}
                      >
                        Approve with ESG
                      </button>
                      <button
                        onClick={() => handleReviewSubmit('rejected')}
                        disabled={reviewStatus === 'processing' || !rejectionReason.trim()}
                        className={`py-2 px-4 rounded ${
                          reviewStatus === 'processing' || !rejectionReason.trim()
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        Reject
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingPosts;