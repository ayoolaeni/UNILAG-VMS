const API_BASE_URL = 'http://localhost:5000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('unilag_vms_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

export const api = {
  // Auth endpoints
  login: (email: string, password: string) =>
    fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),

  register: (userData: any) =>
    fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    }),

  getProfile: () =>
    fetch(`${API_BASE_URL}/auth/profile`, {
      headers: getAuthHeaders(),
    }),

  // Catchment Areas
  getCatchmentAreas: () =>
    fetch(`${API_BASE_URL}/catchment-areas`, {
      headers: getAuthHeaders(),
    }),

  createCatchmentArea: (data: { name: string; description: string }) =>
    fetch(`${API_BASE_URL}/catchment-areas`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }),

  updateCatchmentArea: (id: string, data: { name: string; description: string }) =>
    fetch(`${API_BASE_URL}/catchment-areas/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }),

  deleteCatchmentArea: (id: string) =>
    fetch(`${API_BASE_URL}/catchment-areas/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }),

  getCatchmentAreaVendors: (id: string, params?: { page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    return fetch(`${API_BASE_URL}/catchment-areas/${id}/vendors?${searchParams}`, {
      headers: getAuthHeaders(),
    });
  },

  // Vendors
  getVendors: (params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    return fetch(`${API_BASE_URL}/vendors?${searchParams}`, {
      headers: getAuthHeaders(),
    });
  },

  searchVendors: (query: string) =>
    fetch(`${API_BASE_URL}/vendors/search/${encodeURIComponent(query)}`, {
      headers: getAuthHeaders(),
    }),

  getVendorStats: () =>
    fetch(`${API_BASE_URL}/vendors/stats/overview`, {
      headers: getAuthHeaders(),
    }),

  getVendorDashboardStats: () =>
    fetch(`${API_BASE_URL}/vendors/dashboard/stats`, {
      headers: getAuthHeaders(),
    }),

  // Applications
  getApplications: (params?: { status?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    return fetch(`${API_BASE_URL}/applications?${searchParams}`, {
      headers: getAuthHeaders(),
    });
  },

  getMyApplications: () =>
    fetch(`${API_BASE_URL}/applications/my-applications`, {
      headers: getAuthHeaders(),
    }),

  submitApplication: (applicationData: any) =>
    fetch(`${API_BASE_URL}/applications`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(applicationData),
    }),

  updateApplicationStatus: (id: string, action: 'approve' | 'disapprove', admin_comment?: string) =>
    fetch(`${API_BASE_URL}/applications/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ action, admin_comment }),
    }),

  getApplicationStats: () =>
    fetch(`${API_BASE_URL}/applications/stats/overview`, {
      headers: getAuthHeaders(),
    }),

  // Payments
  generatePaymentTicket: () =>
    fetch(`${API_BASE_URL}/payments/generate-ticket`, {
      method: 'POST',
      headers: getAuthHeaders(),
    }),

  verifyTicket: (ticketNumber: string) =>
    fetch(`${API_BASE_URL}/payments/verify-ticket/${ticketNumber}`, {
      headers: getAuthHeaders(),
    }),

  generateRRR: (application_id: string) =>
    fetch(`${API_BASE_URL}/payments/generate-rrr`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ application_id }),
    }),

  uploadReceipt: (formData: FormData) =>
    fetch(`${API_BASE_URL}/payments/upload-receipt`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('unilag_vms_token')}`,
      },
      body: formData,
    }),

  getMyPayments: () =>
    fetch(`${API_BASE_URL}/payments/my-payments`, {
      headers: getAuthHeaders(),
    }),

  getAllPayments: (params?: { status?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    return fetch(`${API_BASE_URL}/payments?${searchParams}`, {
      headers: getAuthHeaders(),
    });
  },

  downloadReceipt: (filename: string) =>
    fetch(`${API_BASE_URL}/payments/receipt/${filename}`, {
      headers: getAuthHeaders(),
    }),

  getPaymentStats: () =>
    fetch(`${API_BASE_URL}/payments/stats/revenue`, {
      headers: getAuthHeaders(),
    }),
};