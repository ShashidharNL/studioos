"use server";

import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/auth";
import { friendlyError } from "@/lib/validate";
import type { OrderStatus, PayMethod } from "@/lib/types";

type Result = { error?: string };

export async function changeStatus(orderId: string, status: OrderStatus): Promise<Result> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("set_order_status", { p_order_id: orderId, p_status: status });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/bills/${orderId}`);
  return {};
}

export async function takePayment(orderId: string, amount: number, method: PayMethod): Promise<Result> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("add_payment", { p_order_id: orderId, p_amount: amount, p_method: method });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/bills/${orderId}`);
  return {};
}

export async function removePayment(paymentId: string, orderId: string): Promise<Result> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("delete_payment", { p_payment_id: paymentId });
  if (error) return { error: friendlyError(error) };
  revalidatePath(`/bills/${orderId}`);
  return {};
}
