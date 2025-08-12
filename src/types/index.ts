export interface User {
  id: string;
  email: string;
  full_name: string;
  user_type: 'admin' | 'vendor';
  created_at: string;
}

export interface Vendor extends User {
  business_name: string;
  nin: string;
  contact_address: string;
  what_to_sell: string;
  ticket_number?: string;
  expiry_date?: string;
}

export interface CatchmentArea {
  id: string;
  name: string;
  description: string;
  created_at: string;
  admin_id: string;
}

export interface VendorApplication {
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
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}