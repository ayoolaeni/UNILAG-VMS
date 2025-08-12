import React, { useState, useEffect } from 'react';
import { CreditCard, Download, Eye, CheckCircle, Clock, AlertTriangle, FileText } from 'lucide-react';
import { api } from '../../utils/api';

interface Payment {
  id: string;
  application_id: string;
  business_name: string;
  amount: number;
  rrr_reference: string;
  payment_date: string;
  status: 'completed' | 'pending' | 'failed';
  receipt_filename?: string;
  ticket_number?: string;
  payment_type: 'initial' | 'renewal';
}

export const PaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Load payment data from applications
    const applications = JSON.parse(localStorage.getItem('vendor_applications') || '[]');
    const paymentData = applications
      .filter((app: any) => app.payment_status === 'completed' || app.rrr_reference)
      .map((app: any) => ({
        id: app.id,
        application_id: app.id,
        business_name: app.business_name,
        amount: 50000, // Standard fee
        rrr_reference: app.rrr_reference || 'RRR' + Math.random().toString().substr(2, 9),
        payment_date: app.payment_date || app.created_at,
        status: app.payment_status === 'completed' ? 'completed' : 'pending',
        receipt_filename: app.receipt_filename,
        ticket_number: app.ticket_number,
        payment_type: app.is_renewal ? 'renewal' : 'initial',
      }));

    // Add demo payments if none exist
    if (paymentData.length === 0) {
      const demoPayments = [
        {
          id: '1',
          application_id: '1',
          business_name: 'Fresh Foods Ltd',
          amount: 50000,
          rrr_reference: 'RRR123456789',
          payment_date: '2024-01-15T10:00:00Z',
          status: 'completed' as const,
          receipt_filename: 'receipt_001.pdf',
          ticket_number: 'UNILAG-2024-001',
          payment_type: 'initial' as const,
        },
        {
          id: '2',
          application_id: '2',
          business_name: 'Tech Solutions',
          amount: 50000,
          rrr_reference: 'RRR987654321',
          payment_date: '2024-01-20T14:30:00Z',
          status: 'pending' as const,
          receipt_filename: 'receipt_002.jpg',
          payment_type: 'initial' as const,
        },
        {
          id: '3',
          application_id: '3',
          business_name: 'Fresh Foods Ltd',
          amount: 50000,
          rrr_reference: 'RRR456789123',
          payment_date: '2024-01-25T09:15:00Z',
          status: 'completed' as const,
          receipt_filename: 'renewal_receipt_001.pdf',
          ticket_number: 'UNILAG-2024-001-R1',
          payment_type: 'renewal' as const,
        },
      ];
      setPayments(demoPayments);
    } else {
      setPayments(paymentData);
    }
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const viewPaymentDetails = (payment: Payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
  };

  const downloadReceipt = (payment: Payment) => {
    // In a real application, this would download the actual receipt file
    alert(`Downloading receipt: ${payment.receipt_filename || 'receipt.pdf'}`);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  const totalPaid = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);
  
  const completedCount = payments.filter(p => p.status === 'completed').length;
  const pendingCount = payments.filter(p => p.status === 'pending').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payment History</h1>
        <p className="mt-2 text-gray-600">Track your payments and download receipts</p>
      </div>

      {/* Payment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-500 rounded-lg p-3">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Paid</p>
              <p className="text-2xl font-semibold text-gray-900">{formatCurrency(totalPaid)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-blue-500 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed Payments</p>
              <p className="text-2xl font-semibold text-gray-900">{completedCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-yellow-500 rounded-lg p-3">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Verification</p>
              <p className="text-2xl font-semibold text-gray-900">{pendingCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Payment Records</h2>
        </div>
        
        {payments.length === 0 ? (
          <div className="p-8 text-center">
            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Payments Yet</h3>
            <p className="text-gray-600 mb-4">You haven't made any payments yet.</p>
            <button
              onClick={() => window.location.href = '/vendor/apply'}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Submit Application
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Business
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    RRR Reference
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{payment.business_name}</div>
                        {payment.ticket_number && (
                          <div className="text-sm text-gray-500 font-mono">{payment.ticket_number}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">
                      {payment.rrr_reference}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        payment.payment_type === 'initial' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {payment.payment_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(payment.payment_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getStatusIcon(payment.status)}
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => viewPaymentDetails(payment)}
                          className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                        >
                          <Eye className="h-4 w-4" />
                          <span>View</span>
                        </button>
                        {payment.receipt_filename && (
                          <button
                            onClick={() => downloadReceipt(payment)}
                            className="text-green-600 hover:text-green-900 flex items-center space-x-1"
                          >
                            <Download className="h-4 w-4" />
                            <span>Receipt</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Details Modal */}
      {showModal && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Payment Details</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FileText className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Business Name</p>
                <p className="text-gray-900">{selectedPayment.business_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Amount</p>
                  <p className="text-lg font-semibold text-gray-900">{formatCurrency(selectedPayment.amount)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Payment Type</p>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    selectedPayment.payment_type === 'initial' 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {selectedPayment.payment_type}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-600">RRR Reference</p>
                <p className="text-gray-900 font-mono">{selectedPayment.rrr_reference}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Payment Date</p>
                  <p className="text-gray-900">{new Date(selectedPayment.payment_date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <div className="flex items-center">
                    {getStatusIcon(selectedPayment.status)}
                    <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedPayment.status)}`}>
                      {selectedPayment.status}
                    </span>
                  </div>
                </div>
              </div>

              {selectedPayment.ticket_number && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Ticket Number</p>
                  <p className="text-gray-900 font-mono">{selectedPayment.ticket_number}</p>
                </div>
              )}

              {selectedPayment.receipt_filename && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Receipt</p>
                  <button
                    onClick={() => downloadReceipt(selectedPayment)}
                    className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                  >
                    <Download className="h-4 w-4" />
                    <span>{selectedPayment.receipt_filename}</span>
                  </button>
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