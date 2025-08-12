import React, { useState } from 'react';
import { useEffect } from 'react';
import { Eye, Check, X, FileText, Upload, MessageSquare, Download } from 'lucide-react';
import { api } from '../../utils/api';
import { useSocket } from '../../contexts/SocketContext';

interface VendorApplication {
  id: string;
  vendor_id: string;
  catchment_area_id: string;
  business_name: string;
  what_to_sell: string;
  status: 'pending' | 'approved' | 'disapproved';
  admin_comment?: string;
  payment_receipt_url?: string;
  rrr_reference?: string;
  ticket_number?: string;
  expiry_date?: string;
  created_at: string;
  updated_at: string;
  vendor_name?: string;
  vendor_email?: string;
  catchment_area_name?: string;
}

export const ApplicationsPage: React.FC = () => {
  const { socket } = useSocket();
  const [applications, setApplications] = useState<VendorApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<VendorApplication | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'disapprove' | null>(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (socket) {
      // Listen for real-time application updates
      socket.on('new-application', (application) => {
        console.log('Received new application:', application);
        setApplications(prev => [application, ...prev]);
      });

      socket.on('application-updated', (updatedApplication) => {
        console.log('Received application update:', updatedApplication);
        setApplications(prev => 
          prev.map(app => app.id === updatedApplication.id ? updatedApplication : app)
        );
      });

      return () => {
        socket.off('new-application');
        socket.off('application-updated');
      };
    }
  }, [socket]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      console.log('Fetching all applications for admin...');
      const response = await api.getApplications();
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

  const handleAction = (application: VendorApplication, action: 'approve' | 'disapprove') => {
    setSelectedApplication(application);
    setActionType(action);
    setComment('');
    setShowModal(true);
  };

  const submitAction = async () => {
    if (!selectedApplication || !actionType) return;
    
    try {
      setSubmitting(true);
      console.log('Submitting action:', actionType, 'for application:', selectedApplication.id);
      const response = await api.updateApplicationStatus(
        selectedApplication.id, 
        actionType, 
        actionType === 'disapprove' ? comment : undefined
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Action submitted successfully:', data);
        // Update will be handled by socket event
        setShowModal(false);
        setSelectedApplication(null);
        setActionType(null);
        setComment('');
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to update application');
      }
    } catch (error) {
      console.error('Error updating application:', error);
      alert('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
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

  const statusCounts = {
    pending: applications.filter(app => app.status === 'pending').length,
    approved: applications.filter(app => app.status === 'approved').length,
    disapproved: applications.filter(app => app.status === 'disapproved').length,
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
        <h1 className="text-3xl font-bold text-gray-900">Vendor Applications</h1>
        <p className="mt-2 text-gray-600">Review and manage vendor applications</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-yellow-500 rounded-lg p-3">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Applications</p>
              <p className="text-2xl font-semibold text-gray-900">{statusCounts.pending}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-500 rounded-lg p-3">
              <Check className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-semibold text-gray-900">{statusCounts.approved}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-red-500 rounded-lg p-3">
              <X className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Disapproved</p>
              <p className="text-2xl font-semibold text-gray-900">{statusCounts.disapproved}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">All Applications</h2>
        </div>
        {applications.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications</h3>
            <p className="text-gray-600">No vendor applications have been submitted yet.</p>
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
                    What to Sell
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Catchment Area
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Submitted
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {applications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{application.vendor_name}</div>
                      <div className="text-sm text-gray-500">{application.vendor_email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{application.business_name}</div>
                      {application.payment_ticket_number && (
                        <div className="text-sm text-gray-500 font-mono">Ticket: {application.payment_ticket_number}</div>
                      )}
                      {application.ticket_number && (
                        <div className="text-sm text-gray-500 font-mono">{application.ticket_number}</div>
                      )}
                      {application.payment_receipt_url && (
                        <button
                          onClick={() => downloadReceipt(application.payment_receipt_url!)}
                          className="text-green-600 hover:text-green-900 flex items-center space-x-1 text-xs mt-1"
                        >
                          <Download className="h-3 w-3" />
                          <span>Payment Receipt</span>
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                      {application.what_to_sell}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {application.catchment_area_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(application.status)}`}>
                        {application.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(application.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        {application.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleAction(application, 'approve')}
                              className="text-green-600 hover:text-green-900 flex items-center space-x-1"
                            >
                              <Check className="h-4 w-4" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => handleAction(application, 'disapprove')}
                              className="text-red-600 hover:text-red-900 flex items-center space-x-1"
                            >
                              <X className="h-4 w-4" />
                              <span>Disapprove</span>
                            </button>
                          </>
                        )}
                        <button className="text-blue-600 hover:text-blue-900 flex items-center space-x-1">
                          <Eye className="h-4 w-4" />
                          <span>View</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Action Modal */}
      {showModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {actionType === 'approve' ? 'Approve Application' : 'Disapprove Application'}
            </h2>
            <div className="mb-4">
              <p className="text-sm text-gray-600">Business: {selectedApplication.business_name}</p>
              <p className="text-sm text-gray-600">What to sell: {selectedApplication.what_to_sell}</p>
            </div>
            
            {actionType === 'disapprove' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason for disapproval
                </label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Provide a reason for disapproval..."
                  required
                />
              </div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={submitAction}
                disabled={(actionType === 'disapprove' && !comment.trim()) || submitting}
                className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
                  actionType === 'approve'
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-red-600 text-white hover:bg-red-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {submitting 
                  ? 'Processing...' 
                  : actionType === 'approve' ? 'Approve' : 'Disapprove'
                }
              </button>
              <button
                onClick={() => setShowModal(false)}
                disabled={submitting}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};