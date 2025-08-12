import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, Upload, CheckCircle, AlertTriangle, FileText, ExternalLink } from 'lucide-react';

export const PaymentPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [paymentStep, setPaymentStep] = useState<'payment' | 'upload' | 'complete'>('payment');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [rrr, setRrr] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [applicationData, setApplicationData] = useState<any>(null);

  const applicationId = location.state?.applicationId;
  const paymentAmount = 50000; // ₦50,000

  useEffect(() => {
    if (applicationId) {
      // Load application data
      const applications = JSON.parse(localStorage.getItem('vendor_applications') || '[]');
      const app = applications.find((a: any) => a.id === applicationId);
      setApplicationData(app);
    }
  }, [applicationId]);

  const generateRRR = () => {
    // Simulate RRR generation
    const mockRRR = 'RRR' + Math.random().toString().substr(2, 9);
    setRrr(mockRRR);
    setPaymentStep('upload');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please upload a valid image (JPG, PNG) or PDF file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }
      
      setReceiptFile(file);
    }
  };

  const handleUpload = async () => {
    if (!receiptFile || !rrr) {
      alert('Please select a receipt file and ensure RRR is generated');
      return;
    }

    setIsUploading(true);

    // Simulate file upload
    setTimeout(() => {
      // Update application with payment info
      const applications = JSON.parse(localStorage.getItem('vendor_applications') || '[]');
      const updatedApplications = applications.map((app: any) => {
        if (app.id === applicationId) {
          return {
            ...app,
            payment_status: 'completed',
            rrr_reference: rrr,
            receipt_uploaded: true,
            receipt_filename: receiptFile.name,
            payment_date: new Date().toISOString(),
          };
        }
        return app;
      });

      localStorage.setItem('vendor_applications', JSON.stringify(updatedApplications));
      setIsUploading(false);
      setPaymentStep('complete');
    }, 2000);
  };

  const redirectToRemita = () => {
    // In a real application, this would redirect to actual Remita payment gateway
    // For demo purposes, we'll simulate the payment process
    alert('Redirecting to Remita Payment Gateway...\n\nFor demo purposes, click "Generate RRR" to simulate payment completion.');
  };

  if (!applicationData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Application Not Found</h2>
          <p className="text-gray-600 mb-4">The application you're trying to pay for could not be found.</p>
          <button
            onClick={() => navigate('/vendor')}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payment Processing</h1>
        <p className="mt-2 text-gray-600">Complete your payment to submit your application for review</p>
      </div>

      {/* Payment Progress */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-4">
          <div className={`flex items-center ${paymentStep === 'payment' ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium ${
              paymentStep === 'payment' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              1
            </div>
            <span className="ml-2 text-sm font-medium">Make Payment</span>
          </div>
          <div className="flex-1 h-px bg-gray-300"></div>
          <div className={`flex items-center ${paymentStep === 'upload' ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium ${
              paymentStep === 'upload' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              2
            </div>
            <span className="ml-2 text-sm font-medium">Upload Receipt</span>
          </div>
          <div className="flex-1 h-px bg-gray-300"></div>
          <div className={`flex items-center ${paymentStep === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium ${
              paymentStep === 'complete' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              3
            </div>
            <span className="ml-2 text-sm font-medium">Complete</span>
          </div>
        </div>
      </div>

      {/* Application Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Application Summary</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Business Name</p>
              <p className="text-gray-900">{applicationData.business_name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Catchment Area</p>
              <p className="text-gray-900">
                {applicationData.catchment_area_id === '1' ? 'Faculty of Science' :
                 applicationData.catchment_area_id === '2' ? 'Engineering Complex' :
                 applicationData.catchment_area_id === '3' ? 'Main Library' :
                 applicationData.catchment_area_id === '4' ? 'Student Union Building' :
                 applicationData.catchment_area_id === '5' ? 'Faculty of Arts' : 'Medical School'}
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-gray-600">What to Sell</p>
              <p className="text-gray-900">{applicationData.what_to_sell}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Step */}
      {paymentStep === 'payment' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Payment Details</h2>
          </div>
          <div className="p-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
              <div className="flex items-center">
                <CreditCard className="h-8 w-8 text-green-600 mr-4" />
                <div>
                  <h3 className="text-lg font-semibold text-green-800">Payment Amount</h3>
                  <p className="text-2xl font-bold text-green-900">₦{paymentAmount.toLocaleString()}</p>
                  <p className="text-sm text-green-700">One-time application fee</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Payment Instructions:</h4>
                <ol className="list-decimal list-inside text-sm text-blue-700 space-y-1">
                  <li>Click "Pay with Remita" to be redirected to the payment gateway</li>
                  <li>Complete your payment using your preferred method</li>
                  <li>Save your payment receipt/confirmation</li>
                  <li>Return here to upload your receipt</li>
                </ol>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={redirectToRemita}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <ExternalLink className="h-5 w-5" />
                  <span>Pay with Remita</span>
                </button>
                <button
                  onClick={generateRRR}
                  className="bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Generate RRR (Demo)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Step */}
      {paymentStep === 'upload' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Upload Payment Receipt</h2>
          </div>
          <div className="p-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-green-800">RRR Generated Successfully</p>
                  <p className="text-sm text-green-700 font-mono">{rrr}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Payment Receipt
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Click to upload or drag and drop your payment receipt
                    </p>
                    <p className="text-xs text-gray-500">
                      Supported formats: JPG, PNG, PDF (Max 5MB)
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*,.pdf"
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
                onClick={handleUpload}
                disabled={!receiptFile || isUploading}
                className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-5 w-5" />
                    <span>Submit Receipt</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Step */}
      {paymentStep === 'complete' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Payment Submitted Successfully!</h2>
            <p className="text-gray-600 mb-6">
              Your payment receipt has been uploaded and your application is now under review.
            </p>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="font-medium text-blue-800 mb-2">What happens next?</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Admin will verify your payment receipt</li>
                <li>• Your application will be reviewed within 3-5 business days</li>
                <li>• You'll receive a ticket number if approved</li>
                <li>• Check your application status in "My Applications"</li>
              </ul>
            </div>

            <div className="flex space-x-4 justify-center">
              <button
                onClick={() => navigate('/vendor/applications')}
                className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                View My Applications
              </button>
              <button
                onClick={() => navigate('/vendor')}
                className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};