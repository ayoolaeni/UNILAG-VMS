import React, { useState, useEffect } from 'react';
import { FileText, Clock, CheckCircle, XCircle, Eye, MessageSquare, Calendar, Download } from 'lucide-react';
import { api } from '../../utils/api';
import { useSocket } from '../../contexts/SocketContext';

interface Application {
  id: string;
  business_name: string;
  full_name: string;
  what_to_sell: string;
  catchment_area_id: string;
  status: 'pending' | 'approved' | 'disapproved';
  created_at: string;
  admin_comment?: string;
  ticket_number?: string;
  expiry_date?: string;
  payment_status?: 'pending' | 'completed';
}

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  const catchmentAreas: { [key: string]: string } = {
    '1': 'Faculty of Science',
    '2': 'Engineering Complex',
    '3': 'Main Library',
    '4': 'Student Union Building',
    '5': 'Faculty of Arts',
    '6': 'Medical School',
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (socket) {
      // Listen for real-time application status updates
      socket.on('application-status-update', (data) => {
        console.log('Received application status update:', data);
        fetchApplications(); // Refresh applications when status changes
      });

      return () => {
        socket.off('application-status-update');
      };
    }
  }, [socket]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      console.log('Fetching vendor applications...');
      const response = await api.getMyApplications();
      const data = await response.json();
      
      if (response.ok) {
        console.log('Fetched applications:', data.applications);
        setApplications(data.applications || []);
      } else {
        console.error('Failed to fetch applications:', data.error);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'disapproved':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'disapproved':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const viewDetails = (application: Application) => {
    setSelectedApplication(application);
    setShowModal(true);
  };

  const downloadReceipt = async (filename: string) => {
    try {
      const response = await api.downloadReceipt(filename);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Failed to download receipt');
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download receipt');
    }
  };

  const getExpiryStatus = (expiryDate?: string) => {
    if (!expiryDate) return null;
    
    const expiry = new Date(expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) {
      return { text: 'Expired', color: 'text-red-600' };
    } else if (daysUntilExpiry <= 30) {
      return { text: `Expires in ${daysUntilExpiry} days`, color: 'text-yellow-600' };
    } else {
      return { text: `Valid for ${daysUntilExpiry} days`, color: 'text-green-600' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Applications</h1>
        <p className="mt-2 text-gray-600">Track the status of your catchment area applications</p>
      </div>

      {/* Application Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-500 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-semibold text-gray-900">
                {applications.filter(app => app.status === 'approved').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-yellow-500 rounded-lg p-3">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-semibold text-gray-900">
                {applications.filter(app => app.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-red-500 rounded-lg p-3">
              <XCircle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Disapproved</p>
              <p className="text-2xl font-semibold text-gray-900">
                {applications.filter(app => app.status === 'disapproved').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Application History</h2>
        </div>
        
        {applications.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications Yet</h3>
            <p className="text-gray-600 mb-4">You haven't submitted any applications yet.</p>
            <button
              onClick={() => window.location.href = '/vendor/apply'}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Submit Your First Application
            </button>
          </div>
        ) : (
          <div className="p-6">
            <div className="space-y-4">
              {applications.map((application) => {
                const expiryStatus = getExpiryStatus(application.expiry_date);
                
                return (
                  <div
                    key={application.id}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          {getStatusIcon(application.status)}
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {application.business_name}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {application.catchment_area_name || 'Unknown Area'}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <p className="text-sm font-medium text-gray-600">What to Sell</p>
                            <p className="text-sm text-gray-900">{application.what_to_sell}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Submitted</p>
                            <p className="text-sm text-gray-900">
                              {new Date(application.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        {application.ticket_number && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className="text-sm font-medium text-gray-600">Ticket Number</p>
                              <p className="text-sm text-gray-900 font-mono">{application.ticket_number}</p>
                            </div>
                            {application.expiry_date && (
                              <div>
                                <p className="text-sm font-medium text-gray-600">Expiry Status</p>
                                <p className={`text-sm font-medium ${expiryStatus?.color}`}>
                                  {expiryStatus?.text}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {application.payment_receipt_url && (
                          <div className="mb-4">
                            <button
                              onClick={() => downloadReceipt(application.payment_receipt_url!)}
                              className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                            >
                              <Download className="h-4 w-4" />
                              <span>Download Payment Receipt</span>
                            </button>
                          </div>
                        )}

                        {application.admin_comment && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                            <div className="flex items-start">
                              <MessageSquare className="h-4 w-4 text-red-600 mt-0.5 mr-2" />
                              <div>
                                <p className="text-sm font-medium text-red-800">Admin Comment</p>
                                <p className="text-sm text-red-700">{application.admin_comment}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="ml-6 flex flex-col items-end space-y-2">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                            application.status
                          )}`}
                        >
                          {application.status}
                        </span>
                        <button
                          onClick={() => viewDetails(application)}
                          className="text-blue-600 hover:text-blue-900 flex items-center space-x-1 text-sm"
                        >
                          <Eye className="h-4 w-4" />
                          <span>View Details</span>
                        </button>
                      </div>
                    </div>

                    {application.status === 'approved' && application.expiry_date && (
                      <div className="mt-4 pt-4 border-t border-gray-200 flex space-x-3">
                        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm">
                          Renew Application
                        </button>
                        <button className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm">
                          Download Certificate
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Application Details Modal */}
      {showModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Application Details</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Business Name</p>
                  <p className="text-gray-900">{selectedApplication.business_name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Full Name</p>
                  <p className="text-gray-900">{selectedApplication.full_name}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-600">Catchment Area</p>
                <p className="text-gray-900">{selectedApplication.catchment_area_name}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-600">What to Sell</p>
                <p className="text-gray-900">{selectedApplication.what_to_sell}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <span
                    className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      selectedApplication.status
                    )}`}
                  >
                    {selectedApplication.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Submitted</p>
                  <p className="text-gray-900">
                    {new Date(selectedApplication.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {selectedApplication.ticket_number && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Ticket Number</p>
                    <p className="text-gray-900 font-mono">{selectedApplication.ticket_number}</p>
                  </div>
                  {selectedApplication.expiry_date && (
                    <div>
                      <p className="text-sm font-medium text-gray-600">Expiry Date</p>
                      <p className="text-gray-900">
                        {new Date(selectedApplication.expiry_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedApplication.admin_comment && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-red-800 mb-2">Admin Comment</p>
                  <p className="text-sm text-red-700">{selectedApplication.admin_comment}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};