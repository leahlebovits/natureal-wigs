export type Role = 'admin' | 'seller';

export interface SessionData {
  token: string;
  role: Role;
  sellerId?: string;
  sellerName?: string;
}

export interface Wig {
  id: string;
  style: string;
  color: string;
  size: string;
  barcode: string;
  price: number;
  status: string;
}

export interface Seller {
  id: string;
  name: string;
  company?: string;
  phone?: string;
  phone_2?: string;
  email?: string;
  work_address?: string;
  home_address?: string;
}

export interface Assignment {
  id: string;
  wig_id: string;
  seller_id: string;
  seller_name?: string;
  wig_style?: string;
  wig_color?: string;
  wig_size?: string;
  barcode?: string;
  status: string;
  assigned_at?: string;
  dispatched_at?: string;
  sold_at?: string;
  returned_at?: string;
}

export interface StockGroup {
  style: string;
  color: string;
  size: string;
  total: number;
  available: number;
  assigned: number;
  sold: number;
}


export interface WigRequest {
  id: number;
  seller_id: string;
  seller_name: string;
  style: string;
  color: string;
  size: string;
  quantity: number;
  notes?: string;
  status: string;
}

export interface RecallRequest {
  id: number;
  assignment_id: string;
  wig_id: string;
  wig_name: string;
  wig_color: string;
  wig_size: string;
  barcode: string;
  seller_id: string;
  seller_name: string;
  status: string;
}

export interface Payment {
  id: string;
  seller_id: string;
  amount: number;
  payment_date: string;
  notes?: string;
  wig_ids?: string[];
  created_at: string;
}

export interface SellerBillingSummary {
  seller_id: string;
  seller_name: string;
  wig_count: number;
  total_billed: number;
  total_paid: number;
  outstanding: number;
}

export interface BillingLineItem extends Assignment {
  price: number;
}

export interface SellerBillingDetail {
  seller: {
    id: string;
    first_name: string;
    last_name: string;
    phone_1?: string;
    email?: string;
  };
  line_items: BillingLineItem[];
  payments: Payment[];
  total_billed: number;
  total_paid: number;
  outstanding: number;
}
