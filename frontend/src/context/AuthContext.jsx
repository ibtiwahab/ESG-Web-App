import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// CRITICAL: Set your backend URL
const BACKEND_URL = 'http://localhost:5000';

// Create an axios instance with base URL
const api = axios.create({
  baseURL: BACKEND_URL,
});

// Utility function to get the token
export const getToken = () => {
  return localStorage.getItem('token');
};

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Setup axios interceptors to always include current token
  useEffect(() => {
    const requestInterceptor = api.interceptors.request.use(
      config => {
        const token = getToken();
        if (token) {
          config.headers['Authorization'] = `Bearer ${token}`;
          console.log('🔐 [API] Request with token:', config.url);
        } else {
          console.warn('⚠️ [API] Request without token:', config.url);
        }
        return config;
      },
      error => {
        console.error('❌ [API] Request error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor for handling 401 errors
    const responseInterceptor = api.interceptors.response.use(
      response => response,
      error => {
        if (error.response?.status === 401) {
          console.error('❌ [API] 401 Unauthorized - logging out');
          cleanupAuth();
          navigate('/login');
          toast.error('Session expired. Please log in again.');
        }
        return Promise.reject(error);
      }
    );

    // Clean up interceptors on unmount
    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, [navigate]);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = getToken();
        
        if (!token) {
          console.log('ℹ️ [Auth] No token found');
          setLoading(false);
          return;
        }
        
        console.log('🔐 [Auth] Token found, validating...');
        
        // Check if token is expired
        try {
          const decoded = jwtDecode(token);
          const currentTime = Date.now() / 1000;
          
          if (decoded.exp && decoded.exp < currentTime) {
            console.error('❌ [Auth] Token expired');
            cleanupAuth();
            setLoading(false);
            return;
          }
          
          console.log('✅ [Auth] Token valid, decoded:', {
            id: decoded.id,
            exp: new Date(decoded.exp * 1000).toISOString()
          });

          // Create user object from token
          const userData = {
            _id: decoded.id,
            name: localStorage.getItem('userName') || 'User',
            email: localStorage.getItem('userEmail') || decoded.email,
            role: localStorage.getItem('userRole') || decoded.role || 'investor',
            token: token
          };
          
          setUser(userData);
          console.log('✅ [Auth] User loaded:', {
            id: userData._id,
            role: userData.role
          });
          
        } catch (decodeError) {
          console.error('❌ [Auth] Token decode error:', decodeError);
          cleanupAuth();
        }
      } catch (err) {
        console.error('❌ [Auth] Load user error:', err);
        cleanupAuth();
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // Helper to clean up all auth data
  const cleanupAuth = () => {
    console.log('🧹 [Auth] Cleaning up auth data');
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    setUser(null);
  };

  // Register user
  const register = async (userData) => {
    try {
      setLoading(true);
      console.log('📝 [Register] Attempting registration...');
      
      const res = await api.post('/api/auth/register', userData);
      
      if (res.data.token) {
        const token = res.data.token;
        
        console.log('✅ [Register] Success, storing token');
        
        // Store token and user data
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', res.data.role);
        localStorage.setItem('userName', res.data.name);
        localStorage.setItem('userEmail', res.data.email);
        
        setUser({
          _id: res.data._id,
          name: res.data.name,
          email: res.data.email,
          role: res.data.role,
          token: token
        });
        
        toast.success('Registration successful!');
        return true;
      }
      
      console.error('❌ [Register] No token in response');
      return false;
    } catch (err) {
      console.error('❌ [Register] Error:', err.response?.data || err.message);
      toast.error(err.response?.data?.message || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const login = async (userData) => {
    try {
      setLoading(true);
      console.log('🔐 [Login] Attempting login...');
      
      const res = await api.post('/api/auth/login', userData);
      
      if (res.data.token) {
        const token = res.data.token;
        
        console.log('✅ [Login] Success, storing token');
        console.log('✅ [Login] Token length:', token.length);
        console.log('✅ [Login] User role:', res.data.role);
        
        // Store token and user data
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', res.data.role);
        localStorage.setItem('userName', res.data.name);
        localStorage.setItem('userEmail', res.data.email);
        
        // Verify token was stored
        const storedToken = localStorage.getItem('token');
        console.log('✅ [Login] Token stored successfully:', !!storedToken);
        
        setUser({
          _id: res.data._id,
          name: res.data.name,
          email: res.data.email,
          role: res.data.role,
          token: token
        });
        
        toast.success('Login successful!');
        return true;
      }
      
      console.error('❌ [Login] No token in response');
      return false;
    } catch (err) {
      console.error('❌ [Login] Error:', err.response?.data || err.message);
      toast.error(err.response?.data?.message || 'Invalid credentials');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logout = () => {
    console.log('👋 [Logout] Logging out user');
    cleanupAuth();
    navigate('/login');
    toast.info('You have been logged out');
  };

  // Get axios instance with current auth headers (for components that don't use the context api)
  const getAuthAxios = () => {
    const token = getToken();
    return axios.create({
      baseURL: BACKEND_URL,
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
      }
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        login,
        logout,
        getAuthAxios,
        isAuthenticated: !!user,
        api
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;