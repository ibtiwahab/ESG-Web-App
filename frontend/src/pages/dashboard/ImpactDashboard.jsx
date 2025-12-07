import React, { useState, useEffect, useContext } from 'react';
import { FaLeaf, FaUsers, FaBalanceScale, FaDownload, FaFilter, FaChartBar, FaSync } from 'react-icons/fa';
import { Bar, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import API from '../../api';
import AuthContext from '../../context/AuthContext';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const ImpactDashboard = () => {
  const { user } = useContext(AuthContext);
  const [impactData, setImpactData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [chartType, setChartType] = useState('bar'); // 'bar' or 'radar'
  
  // Filter states
  const [selectedBusiness, setSelectedBusiness] = useState('all');
  const [dateRange, setDateRange] = useState('all');

  useEffect(() => {
    fetchImpactData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [impactData, selectedBusiness, dateRange]);

  const fetchImpactData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Call the API endpoint - it automatically filters based on user role
      const res = await API.get('/impact');
      
      console.log('📊 Impact data fetched from MongoDB:', res.data);
      
      if (Array.isArray(res.data)) {
        setImpactData(res.data);
      } else {
        console.error('Unexpected API response format:', res);
        setImpactData([]);
        setError('Received invalid data format from server');
      }
    } catch (err) {
      console.error('❌ Error fetching impact data:', err);
      
      if (err.response?.status === 404) {
        setError('No impact records found. Try syncing data from approved posts.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view impact data.');
      } else {
        setError(err.response?.data?.message || 'Failed to load impact data');
      }
      
      setImpactData([]);
    } finally {
      setLoading(false);
    }
  };

  const syncImpactRecords = async () => {
    if (!['admin', 'superadmin'].includes(user?.role)) {
      setError('Only admins can sync impact records');
      return;
    }

    try {
      setSyncing(true);
      setError(null);
      
      const res = await API.post('/impact/sync');
      
      console.log('✅ Sync response:', res.data);
      
      // Show success message
      alert(`✅ Sync complete!\nSynced: ${res.data.synced}\nSkipped: ${res.data.skipped}\nTotal: ${res.data.total}`);
      
      // Refresh the data
      await fetchImpactData();
    } catch (err) {
      console.error('❌ Error syncing impact records:', err);
      setError(err.response?.data?.message || 'Failed to sync impact records');
    } finally {
      setSyncing(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...impactData];

    // Filter by business
    if (selectedBusiness !== 'all') {
      filtered = filtered.filter(record => 
        record.businessId?._id === selectedBusiness
      );
    }

    // Filter by date range
    if (dateRange !== 'all') {
      const now = new Date();
      const rangeDate = new Date();
      
      switch(dateRange) {
        case '7days':
          rangeDate.setDate(now.getDate() - 7);
          break;
        case '30days':
          rangeDate.setDate(now.getDate() - 30);
          break;
        case '90days':
          rangeDate.setDate(now.getDate() - 90);
          break;
        case '1year':
          rangeDate.setFullYear(now.getFullYear() - 1);
          break;
        default:
          break;
      }
      
      filtered = filtered.filter(record => 
        new Date(record.timestamp) >= rangeDate
      );
    }

    setFilteredData(filtered);
  };

  const calculateAverages = () => {
    if (filteredData.length === 0) {
      return { avgE: 0, avgS: 0, avgG: 0, avgTotal: 0 };
    }

    const totals = filteredData.reduce((acc, record) => {
      acc.E += record.esgScores?.E || 0;
      acc.S += record.esgScores?.S || 0;
      acc.G += record.esgScores?.G || 0;
      acc.total += record.esgScores?.total || 0;
      return acc;
    }, { E: 0, S: 0, G: 0, total: 0 });

    const count = filteredData.length;
    return {
      avgE: (totals.E / count).toFixed(1),
      avgS: (totals.S / count).toFixed(1),
      avgG: (totals.G / count).toFixed(1),
      avgTotal: (totals.total / count).toFixed(1)
    };
  };

  const getUniqueBusinesses = () => {
    const businesses = impactData
      .map(record => record.businessId)
      .filter(business => business && business._id);
    
    // Remove duplicates
    const uniqueBusinesses = Array.from(
      new Map(businesses.map(b => [b._id, b])).values()
    );
    
    return uniqueBusinesses;
  };

  const exportToJSON = () => {
    const exportData = filteredData.map(record => ({
      businessName: record.businessId?.businessName || record.businessId?.title || 'N/A',
      owner: record.ownerId?.name || 'N/A',
      esgScores: record.esgScores,
      metrics: record.metrics,
      timestamp: record.timestamp,
      year: record.year,
      quarter: record.quarter
    }));

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `impact-data-${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const exportToCSV = () => {
    if (filteredData.length === 0) {
      alert('No data to export');
      return;
    }

    const csvRows = [];
    
    // Headers
    csvRows.push([
      'Business Name',
      'Owner',
      'Environmental (E)',
      'Social (S)',
      'Governance (G)',
      'Total Score',
      'Carbon Reduction',
      'Community Projects',
      'Diversity Index',
      'Governance Compliance',
      'Date',
      'Year',
      'Quarter'
    ].join(','));

    // Data rows
    filteredData.forEach(record => {
      csvRows.push([
        `"${record.businessId?.businessName || record.businessId?.title || 'N/A'}"`,
        `"${record.ownerId?.name || 'N/A'}"`,
        record.esgScores?.E || 0,
        record.esgScores?.S || 0,
        record.esgScores?.G || 0,
        record.esgScores?.total || 0,
        record.metrics?.carbonReduction || 0,
        record.metrics?.communityProjects || 0,
        (record.metrics?.diversityIndex || 0).toFixed(2),
        record.metrics?.governanceCompliance || 0,
        new Date(record.timestamp).toLocaleDateString(),
        record.year || new Date(record.timestamp).getFullYear(),
        record.quarter || ''
      ].join(','));
    });

    const csvString = csvRows.join('\n');
    const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvString);
    const exportFileDefaultName = `impact-data-${new Date().toISOString().split('T')[0]}.csv`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Prepare chart data
  const getBarChartData = () => {
    const averages = calculateAverages();
    
    return {
      labels: ['Environmental', 'Social', 'Governance', 'Total'],
      datasets: [
        {
          label: 'Average ESG Scores',
          data: [averages.avgE, averages.avgS, averages.avgG, averages.avgTotal],
          backgroundColor: [
            'rgba(34, 197, 94, 0.7)',
            'rgba(59, 130, 246, 0.7)',
            'rgba(168, 85, 247, 0.7)',
            'rgba(234, 179, 8, 0.7)'
          ],
          borderColor: [
            'rgba(34, 197, 94, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(168, 85, 247, 1)',
            'rgba(234, 179, 8, 1)'
          ],
          borderWidth: 2,
        },
      ],
    };
  };

  const getRadarChartData = () => {
    const averages = calculateAverages();
    
    return {
      labels: ['Environmental', 'Social', 'Governance'],
      datasets: [
        {
          label: 'ESG Performance',
          data: [averages.avgE, averages.avgS, averages.avgG],
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 2,
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: 'rgba(59, 130, 246, 1)',
        },
      ],
    };
  };

  const getBusinessComparisonData = () => {
    const businesses = getUniqueBusinesses().slice(0, 5);
    
    if (businesses.length === 0) {
      return null;
    }

    const labels = businesses.map(b => b.businessName || b.title || 'Unknown');
    const eData = businesses.map(b => {
      const record = filteredData.find(r => r.businessId?._id === b._id);
      return record?.esgScores?.E || 0;
    });
    const sData = businesses.map(b => {
      const record = filteredData.find(r => r.businessId?._id === b._id);
      return record?.esgScores?.S || 0;
    });
    const gData = businesses.map(b => {
      const record = filteredData.find(r => r.businessId?._id === b._id);
      return record?.esgScores?.G || 0;
    });

    return {
      labels,
      datasets: [
        {
          label: 'Environmental',
          data: eData,
          backgroundColor: 'rgba(34, 197, 94, 0.7)',
          borderColor: 'rgba(34, 197, 94, 1)',
          borderWidth: 2,
        },
        {
          label: 'Social',
          data: sData,
          backgroundColor: 'rgba(59, 130, 246, 0.7)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 2,
        },
        {
          label: 'Governance',
          data: gData,
          backgroundColor: 'rgba(168, 85, 247, 0.7)',
          borderColor: 'rgba(168, 85, 247, 1)',
          borderWidth: 2,
        },
      ],
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: false,
      },
    },
    scales: chartType === 'bar' ? {
      y: {
        beginAtZero: true,
        max: 10,
      },
    } : {
      r: {
        beginAtZero: true,
        max: 10,
        ticks: {
          stepSize: 2
        }
      }
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading impact data from database...</p>
        </div>
      </div>
    );
  }

  const averages = calculateAverages();
  const businesses = getUniqueBusinesses();
  const comparisonData = getBusinessComparisonData();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Impact Tracking Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Monitor and analyze ESG performance metrics from MongoDB
            </p>
            {impactData.length > 0 && (
              <p className="text-sm text-gray-500 mt-1">
                📊 Showing {filteredData.length} of {impactData.length} records from database
              </p>
            )}
          </div>
          
          {/* Export & Sync Buttons */}
          <div className="flex gap-2">
            {['admin', 'superadmin'].includes(user?.role) && (
              <button
                onClick={syncImpactRecords}
                disabled={syncing}
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaSync className={`mr-2 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync from Posts'}
              </button>
            )}
            <button
              onClick={exportToJSON}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg flex items-center"
              disabled={filteredData.length === 0}
            >
              <FaDownload className="mr-2" /> JSON
            </button>
            <button
              onClick={exportToCSV}
              className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg flex items-center"
              disabled={filteredData.length === 0}
            >
              <FaDownload className="mr-2" /> CSV
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6" role="alert">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="font-medium">Error</p>
                <p>{error}</p>
              </div>
            </div>
          </div>
        )}

        {impactData.length === 0 && !error && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6" role="alert">
            <div className="flex items-start">
              <div className="ml-3">
                <p className="font-medium">No Impact Records Found</p>
                <p className="mt-2">There are no impact records in the database yet.</p>
                {['admin', 'superadmin'].includes(user?.role) && (
                  <p className="mt-2">💡 Click "Sync from Posts" to create impact records from approved posts.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        {impactData.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <div className="flex items-center mb-4">
              <FaFilter className="text-gray-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-800">Filters</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Business Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business
                </label>
                <select
                  value={selectedBusiness}
                  onChange={(e) => setSelectedBusiness(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Businesses ({impactData.length})</option>
                  {businesses.map(business => (
                    <option key={business._id} value={business._id}>
                      {business.businessName || business.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range
                </label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Time</option>
                  <option value="7days">Last 7 Days</option>
                  <option value="30days">Last 30 Days</option>
                  <option value="90days">Last 90 Days</option>
                  <option value="1year">Last Year</option>
                </select>
              </div>

              {/* Chart Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chart Type
                </label>
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bar">Bar Chart</option>
                  <option value="radar">Radar Chart</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {filteredData.length > 0 && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {/* Environmental Score */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-green-100 rounded-full">
                    <FaLeaf className="text-green-600 text-xl" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-600">Environmental</p>
                    <p className="text-2xl font-bold text-gray-800">{averages.avgE}</p>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(averages.avgE / 10) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Social Score */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <FaUsers className="text-blue-600 text-xl" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-600">Social</p>
                    <p className="text-2xl font-bold text-gray-800">{averages.avgS}</p>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(averages.avgS / 10) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Governance Score */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-purple-100 rounded-full">
                    <FaBalanceScale className="text-purple-600 text-xl" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-600">Governance</p>
                    <p className="text-2xl font-bold text-gray-800">{averages.avgG}</p>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(averages.avgG / 10) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Total Score */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-yellow-100 rounded-full">
                    <FaChartBar className="text-yellow-600 text-xl" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-600">Total Impact</p>
                    <p className="text-2xl font-bold text-gray-800">{averages.avgTotal}</p>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-yellow-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(averages.avgTotal / 10) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Average ESG Scores Chart */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  {chartType === 'bar' ? 'Average ESG Scores' : 'ESG Performance Radar'}
                </h2>
                <div style={{ height: '300px' }}>
                  {chartType === 'bar' ? (
                    <Bar data={getBarChartData()} options={chartOptions} />
                  ) : (
                    <Radar data={getRadarChartData()} options={chartOptions} />
                  )}
                </div>
              </div>

              {/* Business Comparison Chart */}
              {comparisonData && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4">Business Comparison</h2>
                  <div style={{ height: '300px' }}>
                    <Bar data={comparisonData} options={chartOptions} />
                  </div>
                </div>
              )}
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Impact Records from MongoDB</h2>
                <p className="text-gray-600 mt-1">
                  Showing {filteredData.length} of {impactData.length} records
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Business
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Environmental
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Social
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Governance
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total Score
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredData.map((record, index) => (
                      <tr key={record._id || index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {record.businessId?.businessName || record.businessId?.title || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500">
                            Owner: {record.ownerId?.name || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.esgScores?.E || 0}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.esgScores?.S || 0}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.esgScores?.G || 0}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">
                            {record.esgScores?.total || 0}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-500">
                            {new Date(record.timestamp).toLocaleDateString()}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ImpactDashboard;