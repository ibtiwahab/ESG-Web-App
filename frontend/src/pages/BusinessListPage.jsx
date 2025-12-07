import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaSearch, FaLeaf, FaHandshake, FaGlobe, FaImage } from 'react-icons/fa';
import API from "../api";

const BusinessCard = ({ post }) => {
  const placeholderImage = "https://via.placeholder.com/400x250?text=No+Image";
  
  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden transition-transform duration-300 hover:transform hover:scale-105">
      {/* Image Section */}
      <div className="relative h-48 bg-gray-200">
        {post.image && post.image.url ? (
          <img
            src={post.image.url}
            alt={post.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = placeholderImage;
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-200">
            <FaImage className="text-blue-400 text-6xl" />
          </div>
        )}
        <div className="absolute top-2 right-2 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
          {post.industry || 'Business'}
        </div>
      </div>

      <div className="p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-2 line-clamp-1">{post.title}</h3>
        <p className="text-gray-600 mb-4 line-clamp-3">
          {post.description.length > 150
            ? `${post.description.substring(0, 150)}...`
            : post.description}
        </p>
        
        <div className="flex items-center text-sm text-gray-500 mb-4">
          <div className="flex items-center mr-4">
            <FaLeaf className="mr-1 text-green-500" />
            <span>ESG Certified</span>
          </div>
          <div className="flex items-center">
            <FaGlobe className="mr-1 text-blue-500" />
            <span>{post.createdBy?.name || 'Business Owner'}</span>
          </div>
        </div>

        {post.investmentNeeded && (
          <div className="mb-4 text-sm">
            <span className="font-semibold text-green-600">
              Investment: PKR {Number(post.investmentNeeded).toLocaleString()}
            </span>
          </div>
        )}

        <Link
          to={`/post/${post._id}`}
          className="block text-center bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md font-medium transition-colors"
        >
          View Details
        </Link>
      </div>
    </div>
  );
};

const BusinessListPage = () => {
  const [allPosts, setAllPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const postsPerPage = 9; // Changed to 9 for better grid layout

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const res = await API.get('/posts');
        setAllPosts(res.data.posts);
        setFilteredPosts(res.data.posts);
        setTotalPages(Math.ceil(res.data.posts.length / postsPerPage));
        setLoading(false);
      } catch (err) {
        setError('Failed to load business listings');
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    
    const filtered = allPosts.filter(post => {
      const searchLower = searchTerm.toLowerCase();
      return (
        post.title?.toLowerCase().includes(searchLower) || 
        post.description?.toLowerCase().includes(searchLower) ||
        post.industry?.toLowerCase().includes(searchLower) ||
        post.createdBy?.name?.toLowerCase().includes(searchLower)
      );
    });
    
    setFilteredPosts(filtered);
    setTotalPages(Math.ceil(filtered.length / postsPerPage));
    setCurrentPage(1);
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getCurrentPosts = () => {
    const startIndex = (currentPage - 1) * postsPerPage;
    const endIndex = startIndex + postsPerPage;
    return filteredPosts.slice(startIndex, endIndex);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading businesses...</p>
        </div>
      </div>
    );
  }

  const currentPosts = getCurrentPosts();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto mb-12 text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Discover Sustainable Businesses
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Connect with ESG-focused businesses and find your next investment opportunity
          </p>

          <form onSubmit={handleSearch} className="flex w-full max-w-lg mx-auto mb-8">
            <input
              type="text"
              placeholder="Search by business name, industry, or keywords..."
              className="flex-grow px-4 py-3 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-r-md transition-colors"
            >
              <FaSearch />
            </button>
          </form>

          <div className="text-sm text-gray-600">
            Showing {filteredPosts.length} business{filteredPosts.length !== 1 ? 'es' : ''}
          </div>
        </div>

        {error ? (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-8 rounded">
            <p>{error}</p>
          </div>
        ) : null}

        {filteredPosts.length === 0 ? (
          <div className="text-center py-12">
            <FaHandshake className="mx-auto text-gray-400 text-6xl mb-4" />
            <h3 className="text-2xl font-medium text-gray-500 mb-2">No businesses found</h3>
            <p className="text-gray-500">Try a different search query or check back later</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentPosts.map((post) => (
                <BusinessCard key={post._id} post={post} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-12">
                <nav>
                  <ul className="flex items-center space-x-2">
                    <li>
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className={`px-4 py-2 rounded-md font-medium ${
                          currentPage === 1
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-white border border-gray-300 text-blue-600 hover:bg-blue-50'
                        }`}
                      >
                        Previous
                      </button>
                    </li>
                    
                    {[...Array(totalPages).keys()].map((num) => {
                      const pageNum = num + 1;
                      // Show first page, last page, current page, and pages around current
                      if (
                        pageNum === 1 ||
                        pageNum === totalPages ||
                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                      ) {
                        return (
                          <li key={pageNum}>
                            <button
                              onClick={() => handlePageChange(pageNum)}
                              className={`px-4 py-2 rounded-md font-medium ${
                                currentPage === pageNum
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white border border-gray-300 text-blue-600 hover:bg-blue-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          </li>
                        );
                      } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                        return <li key={pageNum} className="px-2">...</li>;
                      }
                      return null;
                    })}
                    
                    <li>
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className={`px-4 py-2 rounded-md font-medium ${
                          currentPage === totalPages
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-white border border-gray-300 text-blue-600 hover:bg-blue-50'
                        }`}
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BusinessListPage;