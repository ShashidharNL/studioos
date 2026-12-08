export type Role = "owner" | "staff";
export type OrderStatus = "working" | "ready" | "delivered" | "cancelled";
export type PayMethod = "cash" | "upi" | "card" | "other";

export type Business = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  receipt_note: string | null;
};

export type Branch = {
  id: string;
  business_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  is_active: boolean;
};

export type Profile = {
  id: string;
  business_id: string;
  branch_id: string | null;
  full_name: string;
  username: string;
  role: Role;
  is_active: boolean;
};

export type Service = {
  id: string;
  name: string;
  price: number;
  sort_order: number;
  is_active: boolean;
};

export type Customer = { id: string; name: string; phone: string; created_at: string };

export type Order = {
  id: string;
  branch_id: string;
  order_no: number;
  customer_id: string;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  balance: number;
  status: OrderStatus;
  due_date: string | null;
  note: string | null;
  created_by: string;
  created_at: string;
};

export type OrderWithCustomer = Order & { customer: Pick<Customer, "id" | "name" | "phone"> };

export type OrderItem = { id: string; name: string; qty: number; price: number; amount: number };

export type Payment = {
  id: string;
  order_id: string;
  branch_id: string;
  amount: number;
  method: PayMethod;
  received_by: string;
  created_at: string;
};

export type Expense = {
  id: string;
  branch_id: string;
  category: string;
  amount: number;
  method: PayMethod;
  note: string | null;
  spent_on: string;
  created_by: string;
  created_at: string;
};

export type PeriodReport = {
  sales: number;
  bills: number;
  discount: number;
  received: number;
  received_cash: number;
  received_upi: number;
  received_other: number;
  expenses: number;
  expenses_cash: number;
  days: { day: string; sales: number; bills: number; received: number; expenses: number }[];
  expense_categories: { category: string; amount: number }[];
  staff: { name: string; bills: number; sales: number; received: number }[];
};

export type DuesSummary = { due_total: number; due_count: number; working: number; ready: number };

/** Result returned by every form action. */
export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
