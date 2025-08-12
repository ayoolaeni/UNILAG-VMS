import React, { useState, useEffect } from 'react';
import { Building, User, FileText, MapPin, Upload, CreditCard, CheckCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';

export const ApplyPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<'payment' | 'application'>('payment');
  const [catchmentAreas, setCatchmentAreas] = useState<any[]>([]);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    business_name: '',
    full_name: '',
    what_to_sell: '',
    catchment_area_id: '',
    payment_ticket_number: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingTicket, setIsGeneratingTicket] = useState(false);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remitaUrl, setRemitaUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchCatchmentAreas();
  }, []);

  const fetchCatchmentAreas = async () => {
    try {
      const response = await api.getCatchmentAreas();
      const data = await response.json();
      
      if (response.ok) {
        setCatchmentAreas(data.catchment_areas || []);
      } else {
        console.error('Failed to fetch catchment areas:', data.error);
      }
    } catch (error) {
      console.error('Error fetching catchment areas:', error);
    }
  };

  const generatePaymentTicket = async () => {
    setIsGeneratingTicket(true);
    setError(null);

    try {
      const response = await api.generatePaymentTicket();
      const data = await response.json();
      
      if (response.ok) {
        setPaymentData(data);
        setFormData(prev => ({ ...prev, payment_ticket_number: data.ticket_number }));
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

    // In production, this would be the actual Remita URL with proper parameters
    const remitaPaymentUrl = `https://remita.net/pay/UNILAG/${paymentData.rrr_reference}`;
    
    // Open Remita in new tab
    window.open(remitaPaymentUrl, '_blank');
    
    // Show instructions
    alert(`Payment Instructions:

1. Complete your payment on the Remita page that just opened
2. Save your payment receipt as PDF
3. Return here to upload your receipt
4. Use RRR: ${paymentData.rrr_reference}
5. Amount: ₦50,000`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (file.type !== 'application/pdf') {
        setError('Please upload a PDF file only');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setReceiptFile(file);
      setError(null);
    }
  };

  const uploadReceipt = async () => {
    if (!receiptFile || !paymentData) {
      setError('Please select a receipt file');
      return;
    }

    setIsUploadingReceipt(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('receipt', receiptFile);
      formData.append('payment_id', paymentData.payment.id);
      formData.append('rrr_reference', paymentData.rrr_reference);

      const response = await api.uploadReceipt(formData);
      const data = await response.json();
      
      if (response.ok) {
        // Update payment data with receipt info
        setPaymentData(prev => ({
          ...prev,
          payment: { ...prev.payment, receipt_filename: receiptFile.name, payment_status: 'completed' }
        }));
        setCurrentStep('application');
      } else {
        setError(data.error || 'Failed to upload receipt');
      }
    } catch (error) {
      console.error('Upload receipt error:', error);
      setError('Network error. Please try again.');
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.payment_ticket_number) {
      setError('Payment ticket number is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      console.log('Submitting application:', formData);
      const response = await api.submitApplication(formData);
      const data = await response.json();
      
      if (response.ok) {
        console.log('Application submitted successfully:', data);
        navigate('/vendor/applications');
      } else {
        console.error('Application submission failed:', data);
        setError(data.error || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Application submission error:', error);
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Apply for Catchment Area</h1>
        <p className="mt-2 text-gray-600">Complete payment first, then submit your application</p>
      </div>

      {/* Application Process Steps */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Application Process</h2>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium ${
              currentStep === 'payment' ? 'bg-green-500 text-white' : paymentData ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              1
            </div>
            <span className={`ml-2 text-sm font-medium ${
              currentStep === 'payment' ? 'text-green-600' : paymentData ? 'text-green-600' : 'text-gray-500'
            }`}>Make Payment</span>
          </div>
          <div className="flex-1 h-px bg-gray-300"></div>
          <div className="flex items-center">
            <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium ${
              currentStep === 'application' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              2
            </div>
            <span className={`ml-2 text-sm ${
              currentStep === 'application' ? 'text-green-600 font-medium' : 'text-gray-500'
            }`}>Submit Application</span>
          </div>
        </div>
      </div>

      {/* Payment Step */}
      {currentStep === 'payment' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Step 1: Payment</h2>
          </div>
          <div className="p-6">
            {!paymentData ? (
              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <div className="flex items-center">
                    <CreditCard className="h-8 w-8 text-blue-600 mr-4" />
                    <div>
                      <h3 className="text-lg font-semibold text-blue-800">Application Fee</h3>
                      <p className="text-2xl font-bold text-blue-900">{formatCurrency(50000)}</p>
                      <p className="text-sm text-blue-700">One-time application processing fee</p>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />
                    <div>
                      <h3 className="text-sm font-medium text-yellow-800">Payment Required First</h3>
                      <p className="text-sm text-yellow-700 mt-1">
                        You must complete payment and upload your receipt before you can access the application form.
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={generatePaymentTicket}
                  disabled={isGeneratingTicket}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isGeneratingTicket ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Generating Payment Details...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5" />
                      <span>Generate RRR for Payment</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    <div>
                      <p className="text-sm font-medium text-green-800">Payment Details Generated</p>
                      <p className="text-sm text-green-700">RRR: {paymentData.rrr_reference}</p>
                      <p className="text-sm text-green-700">Ticket: {paymentData.ticket_number}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-800 mb-2">Payment Instructions:</h4>
                  <ol className="list-decimal list-inside text-sm text-blue-700 space-y-1">
                    <li>Click "Pay with Remita" to open the payment page</li>
                    <li>Complete your payment using your preferred method</li>
                    <li>Save your payment receipt as PDF</li>
                    <li>Return here and upload the PDF receipt below</li>
                  </ol>
                </div>

                <div className="flex space-x-4 mb-6">
                  <button
                    onClick={redirectToRemita}
                    className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
                  >
                    <ExternalLink className="h-5 w-5" />
                    <span>Pay with Remita</span>
                  </button>
                </div>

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

                <button
                  onClick={uploadReceipt}
                  disabled={!receiptFile || isUploadingReceipt}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isUploadingReceipt ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Uploading Receipt...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5" />
                      <span>Upload Receipt & Continue</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Application Step */}
      {currentStep === 'application' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Step 2: Application Details</h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                  {error}
                </div>
              )}

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <div>
                    <p className="text-sm font-medium text-green-800">Payment Completed</p>
                    <p className="text-sm text-green-700">Ticket Number: {formData.payment_ticket_number}</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <User className="inline h-4 w-4 mr-1" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="inline h-4 w-4 mr-1" />
                    Business Name
                  </label>
                  <input
                    type="text"
                    name="business_name"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={formData.business_name}
                    onChange={handleChange}
                    placeholder="Enter your business name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="inline h-4 w-4 mr-1" />
                  Preferred Catchment Area
                </label>
                <select
                  name="catchment_area_id"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.catchment_area_id}
                  onChange={handleChange}
                >
                  <option value="">Select a catchment area</option>
                  {catchmentAreas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FileText className="inline h-4 w-4 mr-1" />
                  What do you intend to sell?
                </label>
                <textarea
                  name="what_to_sell"
                  required
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  value={formData.what_to_sell}
                  onChange={handleChange}
                  placeholder="Describe the products or services you plan to offer..."
                />
              </div>

              <div className="flex space-x-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5" />
                      <span>Submit Application</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/vendor')}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
    </div>
  );
};