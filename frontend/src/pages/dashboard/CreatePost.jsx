import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaImage, FaTimes } from 'react-icons/fa';
import API from "../../api";
import { toast } from 'react-toastify';
import AuthContext from '../../context/AuthContext';

const CreatePost = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    title: '',
    businessName: '',
    industry: '',
    location: '',
    investmentNeeded: '',
    description: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      console.warn('⚠️ [CreatePost] User not authenticated, redirecting to login');
      toast.error('Please log in to create a post');
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Verify token on component mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    console.log('🔐 [CreatePost] Component mounted');
    console.log('🔐 [CreatePost] Token exists:', !!token);
    console.log('🔐 [CreatePost] User:', user);
    console.log('🔐 [CreatePost] User role:', user?.role);
    
    if (!token) {
      console.error('❌ [CreatePost] No token found in localStorage');
      toast.error('Authentication token missing. Please log in again.');
      navigate('/login');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    const value = e.target.name === 'investmentNeeded' 
      ? e.target.value.replace(/[^0-9]/g, '')
      : e.target.value;
      
    setFormData({
      ...formData,
      [e.target.name]: value,
    });
    
    if (e.target.name === 'businessName') {
      setFormData(prev => ({
        ...prev,
        title: value
      }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }
      
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    // Validate required fields
    const requiredFields = ['title', 'industry', 'investmentNeeded', 'description'];
    const missingFields = requiredFields.filter(field => !formData[field]?.trim());
    
    if (missingFields.length > 0) {
      const errorMsg = `Please complete all required fields: ${missingFields.join(', ')}`;
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    // Get and verify token
    const token = localStorage.getItem('token');
    console.log('🔐 [CreatePost] Submitting with token:', !!token);
    
    if (!token) {
      const errorMsg = 'No auth token found. Please log in again.';
      setError(errorMsg);
      toast.error(errorMsg);
      navigate('/login');
      return;
    }

    // Create FormData for file upload
    const postFormData = new FormData();
    postFormData.append('title', formData.businessName || formData.title);
    postFormData.append('businessName', formData.businessName || formData.title);
    postFormData.append('description', formData.description);
    postFormData.append('industry', formData.industry);
    postFormData.append('location', formData.location);
    postFormData.append('investmentNeeded', parseInt(formData.investmentNeeded, 10) || 0);
    
    if (imageFile) {
      postFormData.append('image', imageFile);
      console.log('📸 [CreatePost] Image attached:', imageFile.name);
    }

    console.log('📝 [CreatePost] Submitting post...');
    console.log('📝 [CreatePost] Form data:', {
      title: formData.businessName || formData.title,
      industry: formData.industry,
      hasImage: !!imageFile
    });

    try {
      setLoading(true);
      
      // Use API instance which has interceptors
      const response = await API.post('/posts/create', postFormData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          // Token is already added by interceptor, but we can add it explicitly too
          'Authorization': `Bearer ${token}`
        },
      });

      console.log('✅ [CreatePost] Post created successfully:', response.data);
      
      setSuccessMessage('Business listing created successfully! It will be reviewed by an admin.');
      toast.success('Business listing created successfully!');
      
      // Reset form
      setFormData({
        title: '',
        businessName: '',
        industry: '',
        location: '',
        investmentNeeded: '',
        description: ''
      });
      setImageFile(null);
      setImagePreview(null);
      
      // Redirect after delay
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
      
    } catch (err) {
      console.error('❌ [CreatePost] Error:', err.response?.data || err.message);
      
      const errorMsg = err.response?.data?.message || err.message || 'Failed to create business listing';
      const fullError = `Failed to create business listing: ${errorMsg}`;
      
      setError(fullError);
      toast.error(fullError);
      
      // If 401, redirect to login
      if (err.response?.status === 401) {
        console.error('❌ [CreatePost] 401 Unauthorized - redirecting to login');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  const industries = [
    'Technology',
    'Food & Beverage',
    'Healthcare',
    'Retail',
    'Manufacturing',
    'Real Estate',
    'Finance',
    'Education',
    'Transportation',
    'Entertainment',
    'Other'
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <button 
          onClick={() => navigate('/dashboard')}
          className="mb-6 flex items-center text-blue-600 hover:text-blue-800"
        >
          <FaArrowLeft className="mr-2" /> Back to Dashboard
        </button>
        
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-800">Create New Business Listing</h1>
            <p className="text-gray-600 mt-1">Share your investment opportunity with potential investors</p>
          </div>
          
          <div className="p-6">
            {error && (
              <div className="mb-6 p-4 bg-red-100 text-red-700 rounded border border-red-300">
                {error}
              </div>
            )}
            
            {successMessage && (
              <div className="mb-6 p-4 bg-green-100 text-green-700 rounded border border-green-300">
                {successMessage}
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
              {/* Image Upload Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Image (Optional)
                </label>
                
                {!imagePreview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
                    <input
                      type="file"
                      id="image-upload"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="image-upload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <FaImage className="text-gray-400 text-5xl mb-3" />
                      <span className="text-blue-600 hover:text-blue-800 font-medium">
                        Click to upload an image
                      </span>
                      <span className="text-gray-500 text-sm mt-1">
                        PNG, JPG, WEBP up to 5MB
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-64 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
                    >
                      <FaTimes />
                    </button>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Business Name *</label>
                <input
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Your business name"
                  required
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Industry *</label>
                  <select
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select an industry</option>
                    {industries.map(industry => (
                      <option key={industry} value={industry}>{industry}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="City, State"
                  />
                </div>
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Investment Needed (PKR) *</label>
                <input
                  type="text"
                  name="investmentNeeded"
                  value={formData.investmentNeeded}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Amount in PKR"
                  required
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Business Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe your business, the opportunity, and how the investment will be used"
                  rows="8"
                  required
                />
              </div>
              
              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={loading}
                  className={`py-3 px-6 rounded-lg font-medium ${
                    loading 
                      ? 'bg-gray-400 cursor-not-allowed text-white' 
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {loading ? 'Submitting...' : 'Submit Business Listing'}
                </button>
                
                <span className="text-sm text-gray-500">* Required fields</span>
              </div>
            </form>
            
            <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-lg font-semibold text-blue-800 mb-2">Review Process</h3>
              <p className="text-blue-700">
                All business listings require admin approval before they become visible to investors.
                You will be notified once your listing is reviewed. This typically takes 1-2 business days.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;