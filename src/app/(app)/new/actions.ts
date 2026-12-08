"use server";

import { redirect } from "next/navigation";
import { getMe } from "@/lib/auth";
import { cleanPhone } from "@/lib/format";
import { friendlyError } from "@/lib/validate";
import type { PayMethod } from "@/lib/types";

export async function findCustomer(phone: string) {
  const digits = cleanPhone(phone);
  if (digits.length !== 10) return null;
  const { supabase } = await getMe();
  const { data: customer } = await supabase.from("customers").select("id, name").eq("phone", digits).maybeSingle();
  if (!customer) return null;
  const { data: dues } = await supabase
    .from("orders")
    .select("balance")
    .eq("customer_id", customer.id)
    .neq("status", "cancelled")
    .gt("balance", 0);
  const due = (dues ?? []).reduce((sum, o) => sum + Number(o.balance), 0);
  return { id: customer.id as string, name: customer.name as string, due };
}

export type NewBillInput = {
  branchId: string;
  name: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  discount: number;
  paid: number;
  method: PayMethod;
  givenNow: boolean;
  dueDate: string | null;
  note: string;
};

export async function createBill(input: NewBillInput): Promise<{ error: string }> {
  const { supabase } = await getMe();
  const { data: orderId, error } = await supabase.rpc("create_order", {
    p_branch_id: input.branchId,
    p_customer_name: input.name,
    p_customer_phone: input.phone,
    p_items: input.items,
    p_discount: input.discount,
    p_paid: input.paid,
    p_method: input.method,
    p_due_date: input.givenNow ? null : input.dueDate || null,
    p_note: input.note,
    p_delivered: input.givenNow,
  });
  if (error || !orderId) return { error: friendlyError(error) };
  redirect(`/bills/${orderId}?new=1`);
}
