import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  FaEnvelope, FaUser, FaMapMarkerAlt, FaDollarSign, FaBookmark, 
  FaComment, FaReply, FaEdit, FaTrash, FaStar, FaFlag 
} from 'react-icons/fa';
import { Radar, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
} from 'chart.js';
import API from '../api';
import AuthContext from '../context/AuthContext';
import SubmitReview from './dashboard/SubmitReview';
import { toast } from 'react-toastify';

// Register Chart.js components
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
);

const PostDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [interested, setInterested] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [esgBenchmark, setEsgBenchmark] = useState(null);
  
  // Comment state
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentError, setCommentError] = useState(null);
  
  // Review state
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [hasExpressedInterest, setHasExpressedInterest] = useState(false);
  
  // Refs for focus management
  const replyTextareaRef = useRef(null);
  const editTextareaRef = useRef(null);
  const replyText = useRef('');
  
  const { user, isAuthenticated } = useContext(AuthContext);
  const isInvestor = user?.role === 'investor';

  // Auto-focus reply textarea when replyTo changes
  useEffect(() => {
    if (replyTo && replyTextareaRef.current) {
      setTimeout(() => replyTextareaRef.current?.focus(), 0);
    }
  }, [replyTo]);

  // Auto-focus edit textarea when editingComment changes
  useEffect(() => {
    if (editingComment && editTextareaRef.current) {
      editTextareaRef.current.focus();
    }
  }, [editingComment]);

  useEffect(() => {
    fetchPost();
  }, [id, isAuthenticated, user]);

  // Fetch comments when post is loaded
  useEffect(() => {
    if (post?._id) {
      fetchComments();
      fetchReviews();
    }
  }, [post?._id]);

  // CRITICAL FIX: Check if investor has already expressed interest
  useEffect(() => {
    const checkExistingInterest = async () => {
      if (!user || !isInvestor || !id) return;
      
      try {
        console.log('🔍 Checking if investor has expressed interest in business:', id);
        const res = await API.get(`/investor/interests/check/${id}`);
        console.log('📊 Interest check result:', res.data);
        
        if (res.data.hasInterest) {
          setHasExpressedInterest(true);
          setInterested(true);
          console.log('✅ Interest exists - Review button will show');
        } else {
          setHasExpressedInterest(false);
          setInterested(false);
          console.log('ℹ️ No interest yet - Interest button will show');
        }
      } catch (err) {
        console.error('❌ Error checking interest:', err);
        console.error('Error details:', err.response?.data);
      }
    };
    
    checkExistingInterest();
  }, [id, user, isInvestor]);

  // Check if business is saved
  useEffect(() => {
    const checkSavedStatus = async () => {
      if (!user || !isInvestor || !id) return;
      
      try {
        const res = await API.get(`/investor/saved/check/${id}`);
        setIsSaved(res.data.isSaved);
        console.log('💾 Saved status:', res.data.isSaved);
      } catch (err) {
        console.error('Error checking saved status:', err);
      }
    };
    
    checkSavedStatus();
  }, [id, user, isInvestor]);

  const fetchPost = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/posts/${id}`);
      setPost(res.data);
      
      // Fetch ESG benchmark data if post is approved and has ESG score
      if (res.data.status === 'approved' && res.data.esgScore && res.data.esgScore.total > 0) {
        try {
          const benchmarkRes = await API.get('/posts/admin/esg/summary');
          setEsgBenchmark(benchmarkRes.data);
        } catch (err) {
          console.error('Failed to fetch ESG benchmark', err);
        }
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching post:', err);
      setError('Failed to load business details');
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await API.get(`/comments/${id}`);
      setComments(res.data);
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await API.get(`/reviews/business/${id}`);
      setReviews(res.data.reviews || []);
      setReviewStats(res.data.stats || null);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      setCommentLoading(true);
      setCommentError(null);
      await API.post('/comments', {
        postId: id,
        text: commentText,
        parentComment: null
      });
      setCommentText('');
      await fetchComments();
    } catch (err) {
      console.error('Error adding comment:', err);
      setCommentError('Failed to add comment. Please try again.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleAddReply = async (e, parentCommentId) => {
    e.preventDefault();
    if (!replyText.current.trim()) return;

    try {
      setCommentLoading(true);
      setCommentError(null);
      await API.post('/comments', {
        postId: id,
        text: replyText.current,
        parentComment: parentCommentId
      });
      replyText.current = '';
      setReplyTo(null);
      await fetchComments();
    } catch (err) {
      console.error('Error adding reply:', err);
      setCommentError('Failed to add reply. Please try again.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleEditComment = async (e, commentId) => {
    e.preventDefault();
    if (!editText.trim()) return;

    try {
      setCommentLoading(true);
      setCommentError(null);
      await API.put(`/comments/${commentId}`, {
        text: editText
      });
      setEditText('');
      setEditingComment(null);
      await fetchComments();
    } catch (err) {
      console.error('Error editing comment:', err);
      setCommentError('Failed to edit comment. Please try again.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    try {
      setCommentLoading(true);
      setCommentError(null);
      await API.delete(`/comments/${commentId}`);
      await fetchComments();
    } catch (err) {
      console.error('Error deleting comment:', err);
      setCommentError('Failed to delete comment. Please try again.');
    } finally {
      setCommentLoading(false);
    }
  };

  // FIXED: Express interest with proper error handling
  const handleInterestSubmit = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      console.log('📤 Submitting interest for business:', id);
      await API.post('/investor/interests', { 
        businessId: id,
        message: ''
      });
      
      setInterested(true);
      setHasExpressedInterest(true);
      toast.success('Interest submitted successfully! You can now message the owner and write a review.');
      console.log('✅ Interest submitted successfully');
    } catch (err) {
      console.error('❌ Error submitting interest:', err);
      console.error('Error response:', err.response?.data);
      
      const errorMsg = err.response?.data?.message || 'Failed to submit interest';
      toast.error(errorMsg);
    }
  };

  // FIXED: Save/unsave with correct route
  const handleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      if (isSaved) {
        console.log('📤 Unsaving business:', id);
        await API.delete(`/investor/saved/${id}`);
        setIsSaved(false);
        toast.success('Business removed from saved list');
      } else {
        console.log('📤 Saving business:', id);
        await API.post('/investor/saved', { businessId: id });
        setIsSaved(true);
        toast.success('Business saved successfully!');
      }
    } catch (err) {
      console.error('❌ Error saving business:', err);
      console.error('Error response:', err.response?.data);
      
      const errorMsg = err.response?.data?.message || 'Failed to save business';
      toast.error(errorMsg);
    }
  };

  // Start conversation with business owner
  const startConversation = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!isInvestor) {
      toast.error('Only investors can message business owners');
      return;
    }

    try {
      await API.post('/messages/conversations/create', { businessId: id });
      navigate('/dashboard/messages');
      toast.success('Conversation started! You can now send messages.');
    } catch (err) {
      console.error('Error starting conversation:', err);
      toast.error(err.response?.data?.message || 'Failed to start conversation');
    }
  };

  // Render star rating
  const renderStars = (rating) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map(star => (
          <FaStar
            key={star}
            className={`${star <= rating ? 'text-yellow-400' : 'text-gray-300'} text-sm`}
          />
        ))}
      </div>
    );
  };

  // Chart configurations for scores out of 10
  const getRadarChartData = () => {
    if (!post?.esgScore) return null;
    
    return {
      labels: ['Environmental', 'Social', 'Governance'],
      datasets: [
        {
          label: 'ESG Score',
          data: [post.esgScore.E, post.esgScore.S, post.esgScore.G],
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 2,
          pointBackgroundColor: 'rgb(59, 130, 246)',
        }
      ]
    };
  };

  const getBarChartData = () => {
    if (!post?.esgScore || !esgBenchmark || !esgBenchmark.averages) return null;

    return {
      labels: ['Environmental', 'Social', 'Governance', 'Total'],
      datasets: [
        {
          label: 'This Business',
          data: [
            post.esgScore.E,
            post.esgScore.S,
            post.esgScore.G,
            post.esgScore.total
          ],
          backgroundColor: 'rgba(59, 130, 246, 0.8)',
        },
        {
          label: 'Industry Average',
          data: [
            esgBenchmark.averages?.environmental || 0,
            esgBenchmark.averages?.social || 0,
            esgBenchmark.averages?.governance || 0,
            esgBenchmark.averages?.total || 0
          ],
          backgroundColor: 'rgba(156, 163, 175, 0.5)',
        }
      ]
    };
  };

  const chartOptions = {
    scales: {
      r: {
        beginAtZero: true,
        max: 10,
        ticks: {
          stepSize: 2
        }
      }
    },
    plugins: {
      legend: {
        display: false
      }
    }
  };

  const barChartOptions = {
    responsive: true,
    scales: {
      y: {
        beginAtZero: true,
        max: 10,
        ticks: {
          stepSize: 2
        }
      }
    },
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'ESG Score Comparison (out of 10)'
      }
    }
  };

  // Get ESG performance label
  const getESGPerformanceLabel = (score) => {
    if (score >= 8) return { text: 'Excellent', color: 'text-green-600' };
    if (score >= 6) return { text: 'Good', color: 'text-blue-600' };
    if (score >= 4) return { text: 'Moderate', color: 'text-yellow-600' };
    return { text: 'Needs Improvement', color: 'text-red-600' };
  };

  // Comment Item Component with user names
  const CommentItem = ({ comment }) => {
    const isCommentAuthor = user?._id === comment.user?._id;
    const isEditing = editingComment === comment._id;
    const isReplying = replyTo === comment._id;

    // FIXED: Get username properly
    const commentAuthorName = comment.user?.name || 'Unknown User';

    return (
      <div className="border-l-2 border-gray-200 pl-4 py-3">
        <div className="flex items-start justify-between mb-2">
          <div>
            <div className="flex items-center space-x-2">
              {/* FIXED: Display actual user name */}
              <span className="font-semibold text-gray-800">{commentAuthorName}</span>
              <span className="text-xs text-gray-500">
                {new Date(comment.createdAt).toLocaleDateString()}
              </span>
              {comment.isEdited && (
                <span className="text-xs text-gray-400 italic">(edited)</span>
              )}
            </div>
          </div>

          {isCommentAuthor && !isEditing && (
            <div className="flex space-x-2">
              <button
                onClick={() => {
                  setEditingComment(comment._id);
                  setEditText(comment.text);
                }}
                className="text-blue-600 hover:text-blue-800 transition duration-200"
                title="Edit comment"
              >
                <FaEdit size={14} />
              </button>
              <button
                onClick={() => handleDeleteComment(comment._id)}
                className="text-red-600 hover:text-red-800 transition duration-200"
                title="Delete comment"
              >
                <FaTrash size={14} />
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={(e) => handleEditComment(e, comment._id)} className="mb-3">
            <textarea
              ref={editTextareaRef}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows="3"
              required
            />
            <div className="flex justify-end space-x-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingComment(null);
                  setEditText('');
                }}
                className="px-4 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition duration-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={commentLoading || !editText.trim()}
                className="px-4 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200"
              >
                {commentLoading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-gray-700 leading-relaxed mb-2">{comment.text}</p>
        )}

        {!isEditing && isAuthenticated && (
          <button
            onClick={() => setReplyTo(isReplying ? null : comment._id)}
            className="text-blue-600 hover:text-blue-800 text-sm flex items-center transition duration-200"
          >
            <FaReply className="mr-1" /> {isReplying ? 'Cancel Reply' : 'Reply'}
          </button>
        )}

        {isReplying && (
          <form onSubmit={(e) => handleAddReply(e, comment._id)} className="mt-3">
            <textarea
              ref={replyTextareaRef}
              onChange={(e) => replyText.current = e.target.value}
              placeholder="Write your reply..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows="3"
              required
            />
            <div className="flex justify-end space-x-2 mt-2">
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="px-4 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition duration-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={commentLoading}
                className="px-4 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200"
              >
                {commentLoading ? 'Posting...' : 'Post Reply'}
              </button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 space-y-3 ml-4">
            {comment.replies.map(reply => (
              <CommentItem key={reply._id} comment={reply} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500"></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-2xl font-bold text-red-800 mb-2">Error</h2>
          <p className="text-red-600">{error || 'Business not found'}</p>
          <button
            onClick={() => navigate('/explore')}
            className="mt-4 bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
          >
            Back to Explore
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
        >
          ← Back
        </button>

        {/* Hero Image Section - Cloudinary Image */}
        {post.image && post.image.url ? (
          <div className="relative mb-8 rounded-lg overflow-hidden shadow-lg">
            <img
              src={post.image.url}
              alt={post.title || post.businessName}
              className="w-full h-96 object-cover"
              onError={(e) => {
                e.target.src = "https://via.placeholder.com/1200x400?text=Business+Image";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60"></div>
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <h1 className="text-4xl font-bold mb-2">{post.title || post.businessName}</h1>
              <div className="flex items-center space-x-4 text-sm">
                {post.industry && (
                  <span className="bg-white bg-opacity-20 px-3 py-1 rounded-full backdrop-blur-sm">
                    {post.industry}
                  </span>
                )}
                {post.location && (
                  <span className="flex items-center">
                    <FaMapMarkerAlt className="mr-2" />
                    {post.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          {/* Title and Basic Info */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {post.title || post.businessName}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center">
                <FaUser className="mr-2 text-gray-400" />
                {post.createdBy?.name || 'Business Owner'}
              </span>
              {post.industry && (
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
                  {post.industry}
                </span>
              )}
              {post.location && (
                <span className="flex items-center">
                  <FaMapMarkerAlt className="mr-1 text-gray-400" />
                  {post.location}
                </span>
              )}
              {post.investmentNeeded && (
                <span className="flex items-center">
                  <FaDollarSign className="mr-1 text-gray-400" />
                  {post.investmentNeeded.toLocaleString()} needed
                </span>
              )}
              <span className="text-xs text-gray-400">
                Posted {new Date(post.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Action Buttons - Only for investors */}
            {isInvestor && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={startConversation}
                  className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                >
                  <FaEnvelope className="mr-2" />
                  Message Owner
                </button>
                
                <button
                  onClick={handleSave}
                  className={`flex items-center px-4 py-2 rounded-lg transition-colors shadow-md ${
                    isSaved
                      ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <FaBookmark className="mr-2" />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
                
                {/* Interest/Review buttons */}
                {!hasExpressedInterest ? (
                  <button
                    onClick={handleInterestSubmit}
                    className="flex items-center bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors shadow-md"
                  >
                    💡 I'm Interested in This Business
                  </button>
                ) : (
                  <button
                    onClick={() => setShowReviewForm(true)}
                    className="flex items-center bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors shadow-md"
                    title="Write a review"
                  >
                    <FaStar className="mr-2" />
                    Write Review
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          {post.description && (
            <div className="mt-4 prose max-w-none">
              <p className="text-gray-700 leading-relaxed">{post.description}</p>
            </div>
          )}
        </div>

        {/* ESG Score Section - Scores out of 10 */}
        {post.esgScore && post.esgScore.total > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">ESG Performance</h2>
            
            {/* Score Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-lg shadow-md border border-green-200">
                <div className="text-sm text-green-700 font-medium mb-1">Environmental</div>
                <div className="text-3xl font-bold text-green-800">{post.esgScore.E}</div>
                <div className="text-xs text-green-600">out of 10</div>
              </div>
              
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg shadow-md border border-blue-200">
                <div className="text-sm text-blue-700 font-medium mb-1">Social</div>
                <div className="text-3xl font-bold text-blue-800">{post.esgScore.S}</div>
                <div className="text-xs text-blue-600">out of 10</div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg shadow-md border border-purple-200">
                <div className="text-sm text-purple-700 font-medium mb-1">Governance</div>
                <div className="text-3xl font-bold text-purple-800">{post.esgScore.G}</div>
                <div className="text-xs text-purple-600">out of 10</div>
              </div>
              
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-lg shadow-md border border-gray-200">
                <div className="text-sm text-gray-700 font-medium mb-1">Total Score</div>
                <div className="text-3xl font-bold text-gray-800">{post.esgScore.total}</div>
                <div className="text-xs text-gray-600">out of 10</div>
                <div className={`text-sm font-semibold mt-2 ${getESGPerformanceLabel(post.esgScore.total).color}`}>
                  {getESGPerformanceLabel(post.esgScore.total).text}
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Radar Chart */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">ESG Overview</h3>
                {getRadarChartData() && (
                  <Radar data={getRadarChartData()} options={chartOptions} />
                )}
              </div>

              {/* Bar Chart Comparison */}
              {esgBenchmark && esgBenchmark.averages && getBarChartData() && (
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Industry Comparison</h3>
                  <Bar data={getBarChartData()} options={barChartOptions} />
                </div>
              )}
            </div>

            {/* ESG Analysis */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">ESG Analysis</h3>
              <div className="space-y-2 text-sm text-blue-800">
                <p>
                  <strong>Environmental Performance ({post.esgScore.E}/10):</strong>{' '}
                  {post.esgScore.E >= 7
                    ? 'This business demonstrates excellent environmental practices and sustainability initiatives.'
                    : post.esgScore.E >= 5
                    ? 'This business shows good environmental practices with room for improvement.'
                    : 'This business has opportunities to enhance its environmental impact.'}
                </p>
                <p>
                  <strong>Social Responsibility ({post.esgScore.S}/10):</strong>{' '}
                  {post.esgScore.S >= 7
                    ? 'Strong commitment to social responsibility and community engagement.'
                    : post.esgScore.S >= 5
                    ? 'Good social practices with potential for further development.'
                    : 'Opportunities exist to strengthen social responsibility initiatives.'}
                </p>
                <p>
                  <strong>Governance ({post.esgScore.G}/10):</strong>{' '}
                  {post.esgScore.G >= 7
                    ? 'Excellent governance structures and ethical business practices.'
                    : post.esgScore.G >= 5
                    ? 'Sound governance with areas for improvement.'
                    : 'Governance practices could benefit from enhancement.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Reviews Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-2xl font-semibold text-gray-800 flex items-center">
              <FaStar className="mr-3 text-yellow-400" />
              Customer Reviews
            </h2>
            {reviewStats && reviewStats.totalReviews > 0 && (
              <div className="text-right">
                <div className="flex items-center justify-end mb-1">
                  {renderStars(reviewStats.averageRating)}
                  <span className="ml-2 text-2xl font-bold text-gray-800">{reviewStats.averageRating.toFixed(1)}</span>
                </div>
                <p className="text-sm text-gray-600">{reviewStats.totalReviews} review{reviewStats.totalReviews !== 1 ? 's' : ''}</p>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="text-center py-12">
              <FaStar className="mx-auto text-5xl text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg mb-2">No reviews yet</p>
              <p className="text-gray-400 text-sm">Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map(review => (
                <div key={review._id} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="flex items-center mb-2">
                        <p className="font-semibold text-gray-800 mr-3">{review.investor?.name || 'Anonymous'}</p>
                        {renderStars(review.rating)}
                      </div>
                      <p className="text-sm text-gray-500">
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>
                  
                  <h4 className="font-semibold text-gray-800 mb-2">{review.title}</h4>
                  <p className="text-gray-700 leading-relaxed mb-3">{review.comment}</p>
                  
                  {/* Category Ratings */}
                  {review.categories && Object.values(review.categories).some(v => v) && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-semibold text-gray-700 mb-3">Detailed Ratings:</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(review.categories).map(([key, value]) => (
                          value && (
                            <div key={key}>
                              <p className="text-xs text-gray-600 capitalize mb-1">{key}</p>
                              {renderStars(value)}
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comments Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
            <FaComment className="mr-3 text-blue-600" />
            Comments & Discussion ({comments.length})
          </h2>

          {commentError && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3 mb-4">
              {commentError}
            </div>
          )}

          {/* Add Comment Form */}
          {isAuthenticated ? (
            <form onSubmit={handleAddComment} className="mb-6">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share your thoughts or questions about this business..."
                className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows="4"
                required
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={commentLoading || !commentText.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200"
                >
                  {commentLoading ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-center">
              <p className="text-blue-800">
                Please <Link to="/login" className="font-semibold underline">login</Link> to join the discussion
              </p>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No comments yet. Be the first to comment!</p>
            ) : (
              comments.map(comment => (
                <CommentItem key={comment._id} comment={comment} />
              ))
            )}
          </div>
        </div>

        {/* Review Form Modal */}
        {showReviewForm && (
          <SubmitReview
            businessId={id}
            businessName={post.title || post.businessName}
            onClose={() => setShowReviewForm(false)}
            onSuccess={() => {
              setShowReviewForm(false);
              fetchReviews();
              toast.success('Review submitted successfully! It will be reviewed by admins.');
            }}
          />
        )}
      </div>
    </div>
  );
};

export default PostDetailPage;