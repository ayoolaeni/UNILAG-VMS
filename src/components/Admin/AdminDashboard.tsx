import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, FileText, MapPin, Clock, TrendingUp, AlertCircle } from 'lucide-react';
import { api } from '../../utils/api';
import { useSocket } from '../../contexts/SocketContext';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [stats, setStats] = useState({
    total_vendors: 0,
    pending_applications: 0,
    total_catchment_areas: 0,
    expiring_soon: 0,
    total_revenue: 0,
    monthly_revenue: 0,
  });
  const [recentApplications, setRecentApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (socket) {
      // Listen for real-time updates
      socket.on('new-vendor-registration', (vendor) => {
        console.log('New vendor registered:', vendor);
        setNotifications(prev => [...prev, {
          id: Date.now(),
          type: 'new_registration',
          title: 'New Vendor Registration',
          message: `${vendor.full_name} registered ${vendor.business_name}`,
          timestamp: new Date().toISOString(),
        }]);
        fetchDashboardData(); // Refresh stats
      });

      socket.on('new-application', (application) => {
        console.log('New application:', application);
        setNotifications(prev => [...prev, {
          id: Date.now(),
          type: 'new_application',
          title: 'New Application Submitted',
          message: `${application.business_name} applied for ${application.catchment_area_name}`,
          timestamp: new Date().toISOString(),
        }]);
        setRecentApplications(prev => [application, ...prev.slice(0, 4)]);
        fetchDashboardData(); // Refresh stats
      });

      socket.on('application-updated', (application) => {
        console.log('Application updated:', application);
        setRecentApplications(prev => 
          prev.map(app => app.id === application.id ? application : app)
        );
        fetchDashboardData(); // Refresh stats
      });

      return () => {
        socket.off('new-vendor-registration');
        socket.off('new-application');
        socket.off('application-updated');
      };
    }
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch vendor stats
      const vendorStatsResponse = await api.getVendorStats();
      const vendorStatsData = await vendorStatsResponse.json();
      
      // Fetch application stats
      const appStatsResponse = await api.getApplicationStats();
      const appStatsData = await appStatsResponse.json();
      
      // Fetch catchment areas
      const catchmentResponse = await api.getCatchmentAreas();
      const catchmentData = await catchmentResponse.json();
      
      // Fetch recent applications
      const applicationsResponse = await api.getApplications({ limit: 5 });
      const applicationsData = await applicationsResponse.json();
      
      setStats({
        total_vendors: vendorStatsData.stats?.total_vendors || 0,
        pending_applications: appStatsData.stats?.pending_applications || 0,
        total_catchment_areas: catchmentData.catchment_areas?.length || 0,
        expiring_soon: vendorStatsData.stats?.expiring_soon || 0,
        total_revenue: vendorStatsData.revenue?.total_revenue || 0,
        monthly_revenue: vendorStatsData.revenue?.monthly_revenue || 0,
      });
      
      setRecentApplications(applicationsData.applications || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  const dashboardStats = [
    {
      label: 'Total Vendors',
      value: stats.total_vendors?.toString() || '0',
      change: '+12%',
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Pending Applications',
      value: stats.pending_applications?.toString() || '0',
      change: '+3',
      icon: FileText,
      color: 'bg-yellow-500',
    },
    {
      label: 'Catchment Areas',
      value: stats.total_catchment_areas?.toString() || '0',
      change: '+1',
      icon: MapPin,
      color: 'bg-green-500',
    },
    {
      label: 'Expiring Soon',
      value: stats.expiring_soon?.toString() || '0',
      change: '+18%',
      icon: Clock,
      color: 'bg-purple-500',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Overview of vendor management activities</p>
        </div>
        {notifications.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              {notifications.length} new notification{notifications.length > 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>

      {/* Real-time Notifications */}
      {notifications.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Activity</h3>
          <div className="space-y-2">
            {notifications.slice(0, 3).map((notification) => (
              <div key={notification.id} className="flex items-center p-2 bg-blue-50 rounded-lg">
                <AlertCircle className="h-4 w-4 text-blue-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-blue-900">{notification.title}</p>
                  <p className="text-xs text-blue-700">{notification.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {dashboardStats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className={`${stat.color} rounded-lg p-3`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                <div className="flex items-center">
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                  <span className="ml-2 text-sm font-medium text-green-600">{stat.change}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Applications */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Applications</h2>
        </div>
        {recentApplications.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Applications</h3>
            <p className="text-gray-600">No applications have been submitted yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Business
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Catchment Area
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentApplications.map((application: any) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {application.vendor_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {application.business_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {application.catchment_area_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          application.status === 'approved'
                            ? 'bg-green-100 text-green-800'
                            : application.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {application.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(application.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Revenue Tracking</h3>
              <p className="text-sm text-gray-600">Monitor payment collections</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/admin/revenue')}
            className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
          >
            View Reports
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <MapPin className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Manage Areas</h3>
              <p className="text-sm text-gray-600">Add or edit catchment areas</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/admin/catchment-areas')}
            className="mt-4 w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Manage Areas
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <AlertCircle className="h-8 w-8 text-red-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Alerts</h3>
              <p className="text-sm text-gray-600">System notifications</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/admin/alerts')}
            className="mt-4 w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
          >
            View Alerts
          </button>
        </div>
      </div>
    </div>
  );
};