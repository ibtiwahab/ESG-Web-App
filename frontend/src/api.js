import axios from 'axios';

// CRITICAL: Set your backend URL
const BACKEND_URL = 'http://localhost:5000/api';

// Create an instance of axios with default configs
const API = axios.create({
  baseURL: BACKEND_URL,
});

// Add a request interceptor to attach the authentication token to every request
API.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    // If token exists, add it to request headers
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`🔐 [API] ${config.method.toUpperCase()} ${config.url} - Token attached`);
    } else {
      console.warn(`⚠️ [API] ${config.method.toUpperCase()} ${config.url} - No token found`);
    }
    
    return config;
  },
  (error) => {
    console.error('❌ [API] Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle common errors
API.interceptors.response.use(
  (response) => {
    console.log(`✅ [API] Response from ${response.config.url}:`, response.status);
    return response;
  },
  (error) => {
    // Log the error details
    if (error.response) {
      console.error(`❌ [API] Response error from ${error.config?.url}:`, {
        status: error.response.status,
        message: error.response.data?.message,
        data: error.response.data
      });
    } else if (error.request) {
      console.error('❌ [API] No response received:', error.message);
    } else {
      console.error('❌ [API] Request setup error:', error.message);
    }

    // Handle 401 Unauthorized errors (token expired or invalid)
    if (error.response && error.response.status === 401) {
      console.error('❌ [API] 401 Unauthorized - clearing token');
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      localStorage.removeItem('userEmail');
      
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

export default API;