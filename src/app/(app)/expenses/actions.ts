"use server";

import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/auth";
import { friendlyError } from "@/lib/validate";
import type { PayMethod } from "@/lib/types";

export async function addExpense(input: {
  branchId: string;
  category: string;
  amount: number;
  method: PayMethod;
  note: string;
  day: string;
}): Promise<{ error?: string }> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("add_expense", {
    p_branch_id: input.branchId,
    p_category: input.category,
    p_amount: input.amount,
    p_method: input.method,
    p_note: input.note,
    p_spent_on: input.day,
  });
  if (error) return { error: friendlyError(error) };
  revalidatePath("/expenses");
  return {};
}

export async function deleteExpense(expenseId: string): Promise<{ error?: string }> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("delete_expense", { p_expense_id: expenseId });
  if (error) return { error: friendlyError(error) };
  revalidatePath("/expenses");
  return {};
}
