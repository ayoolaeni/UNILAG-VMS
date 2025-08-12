import React, { useState, useEffect } from 'react';
import { Calendar, Clock, AlertTriangle, CreditCard, CheckCircle, RefreshCw, ExternalLink, Upload, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';

interface ApprovedApplication {
  id: string;
  business_name: string;
  catchment_area_id: string;
  ticket_number: string;
  expiry_date: string;
  status: 'active' | 'expiring' | 'expired';
  days_until_expiry: number;
}

export const RenewalsPage: React.FC = () => {
  const navigate = useNavigate();
  const [approvedApplications, setApprovedApplications] = useState<ApprovedApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ApprovedApplication | null>(null);
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [renewalFormData, setRenewalFormData] = useState({
    ticket_number: '',
    what_to_sell: '',
  });
  const [isGeneratingTicket, setIsGeneratingTicket] = useState(false);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [isSubmittingRenewal, setIsSubmittingRenewal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [catchmentAreas, setCatchmentAreas] = useState<any[]>([]);

  useEffect(() => {
    fetchApprovedApplications();
    fetchCatchmentAreas();
  }, []);

  const fetchApprovedApplications = async () => {
    try {
      const response = await api.getMyApplications();
      const data = await response.json();
      
      if (response.ok) {
        const approved = data.applications
          .filter((app: any) => app.status === 'approved' && app.ticket_number)
          .map((app: any) => {
            const expiryDate = new Date(app.expiry_date);
            const today = new Date();
            const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            
            let status: 'active' | 'expiring' | 'expired' = 'active';
            if (daysUntilExpiry < 0) {
              status = 'expired';
            } else if (daysUntilExpiry <= 30) {
              status = 'expiring';
            }

            return {
              id: app.id,
              business_name: app.business_name,
              catchment_area_id: app.catchment_area_id,
              ticket_number: app.ticket_number,
              expiry_date: app.expiry_date,
              status,
              days_until_expiry: daysUntilExpiry,
            };
          });
        
        setApprovedApplications(approved);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const fetchCatchmentAreas = async () => {
    try {
      const response = await api.getCatchmentAreas();
      const data = await response.json();
      
      if (response.ok) {
        setCatchmentAreas(data.catchment_areas || []);
      }
    } catch (error) {
      console.error('Error fetching catchment areas:', error);
    }
  };

  const getCatchmentAreaName = (catchmentAreaId: string) => {
    const area = catchmentAreas.find(area => area.id === catchmentAreaId);
    return area ? area.name : 'Unknown Area';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'expiring':
        return 'bg-yellow-100 text-yellow-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'expiring':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'expired':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const handleRenewal = (application: ApprovedApplication) => {
    setSelectedApplication(application);
    setRenewalFormData({
      ticket_number: '',
      what_to_sell: '',
    });
    setPaymentData(null);
    setReceiptFile(null);
    setError(null);
    setShowRenewalModal(true);
  };

  const generatePaymentTicket = async () => {
    setIsGeneratingTicket(true);
    setError(null);

    try {
      const response = await api.generatePaymentTicket();
      const data = await response.json();
      
      if (response.ok) {
        setPaymentData(data);
        setRenewalFormData(prev => ({ ...prev, ticket_number: data.ticket_number }));
        setShowRenewalModal(false);
        setShowPaymentModal(true);
      } else {
        setError(data.error || 'Failed to generate payment ticket');
      }
    } catch (error) {
      console.error('Generate ticket error:', error);
      setError('Network error. Please try again.');
    } finally {
      setIsGeneratingTicket(false);
    }
  };

  const redirectToRemita = () => {
    if (!paymentData) {
      setError('Please generate payment details first');
      return;
    }

    // In production, this would be the actual Remita URL
    const remitaPaymentUrl = `https://remita.net/pay/UNILAG/${paymentData.rrr_reference}`;
    
    window.open(remitaPaymentUrl, '_blank');
    
    alert(`Renewal Payment Instructions:

1. Complete your payment on the Remita page that just opened
2. Save your payment receipt as PDF
3. Return here to upload your receipt
4. Use RRR: ${paymentData.rrr_reference}
5. Amount: ₦50,000`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please upload a PDF file only');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setReceiptFile(file);
      setError(null);
    }
  };

  const uploadReceiptAndSubmitRenewal = async () => {
    if (!selectedApplication) return;
    if (!receiptFile || !paymentData) {
      setError('Please upload payment receipt');
      return;
    }
    if (!renewalFormData.what_to_sell.trim()) {
      setError('Please describe what you intend to sell');
      return;
    }

    setIsSubmittingRenewal(true);
    setError(null);

    try {
      // First upload receipt
      const formData = new FormData();
      formData.append('receipt', receiptFile);
      formData.append('payment_id', paymentData.payment.id);
      formData.append('rrr_reference', paymentData.rrr_reference);

      const uploadResponse = await api.uploadReceipt(formData);
      const uploadData = await uploadResponse.json();
      
      if (!uploadResponse.ok) {
        setError(uploadData.error || 'Failed to upload receipt');
        return;
      }

      // Then submit renewal application
      const renewalData = {
        business_name: selectedApplication.business_name,
        what_to_sell: renewalFormData.what_to_sell,
        catchment_area_id: selectedApplication.catchment_area_id,
        payment_ticket_number: renewalFormData.ticket_number,
        is_renewal: true,
        original_application_id: selectedApplication.id,
      };

      const applicationResponse = await api.submitApplication(renewalData);
      const applicationData = await applicationResponse.json();
      
      if (applicationResponse.ok) {
        setShowPaymentModal(false);
        alert('Renewal application submitted successfully! It will be reviewed by admin.');
        fetchApprovedApplications(); // Refresh the list
      } else {
        setError(applicationData.error || 'Failed to submit renewal application');
      }
    } catch (error) {
      console.error('Renewal submission error:', error);
      setError('Network error. Please try again.');
    } finally {
      setIsSubmittingRenewal(false);
    }
  };

  const expiringCount = approvedApplications.filter(app => app.status === 'expiring').length;
  const expiredCount = approvedApplications.filter(app => app.status === 'expired').length;
  const activeCount = approvedApplications.filter(app => app.status === 'active').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Renewals</h1>
        <p className="mt-2 text-gray-600">Manage your ticket renewals and track expiry dates</p>
      </div>

      {/* Renewal Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-500 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Tickets</p>
              <p className="text-2xl font-semibold text-gray-900">{activeCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-yellow-500 rounded-lg p-3">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
              <p className="text-2xl font-semibold text-gray-900">{expiringCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-red-500 rounded-lg p-3">
              <AlertTriangle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Expired</p>
              <p className="text-2xl font-semibold text-gray-900">{expiredCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Renewal Alerts */}
      {(expiringCount > 0 || expiredCount > 0) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />
            <div>
              <h3 className="text-sm font-medium text-yellow-800">Renewal Required</h3>
              <p className="text-sm text-yellow-700 mt-1">
                {expiringCount > 0 && `${expiringCount} ticket(s) expiring soon. `}
                {expiredCount > 0 && `${expiredCount} ticket(s) have expired. `}
                Please renew to continue operating in your catchment areas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tickets List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Your Tickets</h2>
        </div>
        
        {approvedApplications.length === 0 ? (
          <div className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Tickets</h3>
            <p className="text-gray-600 mb-4">You don't have any approved applications yet.</p>
            <button
              onClick={() => navigate('/vendor/apply')}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Submit New Application
            </button>
          </div>
        ) : (
          <div className="p-6">
            <div className="space-y-4">
              {approvedApplications.map((application) => (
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
                            {getCatchmentAreaName(application.catchment_area_id)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Ticket Number</p>
                          <p className="text-sm text-gray-900 font-mono">{application.ticket_number}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Expiry Date</p>
                          <p className="text-sm text-gray-900">
                            {new Date(application.expiry_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Days Remaining</p>
                          <p className={`text-sm font-medium ${
                            application.days_until_expiry < 0 
                              ? 'text-red-600' 
                              : application.days_until_expiry <= 30 
                              ? 'text-yellow-600' 
                              : 'text-green-600'
                          }`}>
                            {application.days_until_expiry < 0 
                              ? `Expired ${Math.abs(application.days_until_expiry)} days ago`
                              : `${application.days_until_expiry} days`}
                          </p>
                        </div>
                      </div>

                      {application.status === 'expiring' && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 text-yellow-600 mr-2" />
                            <p className="text-sm text-yellow-800">
                              Your ticket expires in {application.days_until_expiry} days. Renew now to avoid interruption.
                            </p>
                          </div>
                        </div>
                      )}

                      {application.status === 'expired' && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                          <div className="flex items-center">
                            <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                            <p className="text-sm text-red-800">
                              Your ticket has expired. You must renew immediately to continue operations.
                            </p>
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
                      
                      {(application.status === 'expiring' || application.status === 'expired') && (
                        <button
                          onClick={() => handleRenewal(application)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 text-sm"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>Renew Now</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Renewal Modal */}
      {showRenewalModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Confirm Renewal</h2>
            
            <div className="space-y-4 mb-6">
              <div>
                <p className="text-sm font-medium text-gray-600">Business</p>
                <p className="text-gray-900">{selectedApplication.business_name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Catchment Area</p>
                <p className="text-gray-900">{getCatchmentAreaName(selectedApplication.catchment_area_id)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Current Ticket</p>
                <p className="text-gray-900 font-mono">{selectedApplication.ticket_number}</p>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <CreditCard className="h-5 w-5 text-blue-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-blue-800">Renewal Fee</p>
                  <p className="text-lg font-bold text-blue-900">₦50,000</p>
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={generatePaymentTicket}
                disabled={isGeneratingTicket}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
              >
                {isGeneratingTicket ? 'Generating...' : 'Generate Payment Details'}
              </button>
              <button
                onClick={() => setShowRenewalModal(false)}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedApplication && paymentData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Renewal Payment & Application</h2>
            
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4">
                {error}
              </div>
            )}

            <div className="space-y-6">
              {/* Payment Details */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <div>
                    <p className="text-sm font-medium text-green-800">Payment Details Generated</p>
                    <p className="text-sm text-green-700">RRR: {paymentData.rrr_reference}</p>
                    <p className="text-sm text-green-700">Ticket: {paymentData.ticket_number}</p>
                    <p className="text-sm text-green-700">Amount: ₦50,000</p>
                  </div>
                </div>
              </div>

              {/* Payment Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Payment Instructions:</h4>
                <ol className="list-decimal list-inside text-sm text-blue-700 space-y-1">
                  <li>Click "Pay with Remita" to open the payment page</li>
                  <li>Complete your payment using your preferred method</li>
                  <li>Save your payment receipt as PDF</li>
                  <li>Return here and upload the PDF receipt below</li>
                </ol>
              </div>

              {/* Remita Payment Button */}
              <button
                onClick={redirectToRemita}
                className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
              >
                <ExternalLink className="h-5 w-5" />
                <span>Pay with Remita</span>
              </button>

              {/* Receipt Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Payment Receipt (PDF only)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Click to upload your payment receipt
                    </p>
                    <p className="text-xs text-gray-500">
                      PDF format only (Max 5MB)
                    </p>
                  </div>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="mt-4"
                  />
                </div>
                {receiptFile && (
                  <div className="mt-2 flex items-center text-sm text-green-600">
                    <FileText className="h-4 w-4 mr-1" />
                    <span>{receiptFile.name}</span>
                  </div>
                )}
              </div>

              {/* Renewal Details */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  What do you intend to sell? (Update if changed)
                </label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  value={renewalFormData.what_to_sell}
                  onChange={(e) => setRenewalFormData(prev => ({ ...prev, what_to_sell: e.target.value }))}
                  placeholder="Describe the products or services you plan to offer..."
                />
              </div>

              {/* Submit Button */}
              <div className="flex space-x-3">
                <button
                  onClick={uploadReceiptAndSubmitRenewal}
                  disabled={!receiptFile || !renewalFormData.what_to_sell.trim() || isSubmittingRenewal}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isSubmittingRenewal ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Submitting Renewal...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5" />
                      <span>Submit Renewal Application</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowPaymentModal(false)}
                  disabled={isSubmittingRenewal}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};