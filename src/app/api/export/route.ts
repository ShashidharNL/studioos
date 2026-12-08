import { NextResponse, type NextRequest } from "next/server";
import { getMe } from "@/lib/auth";
import { dayRange, METHODS, STATUS, showDate, showDateTime } from "@/lib/format";
import type { Expense, OrderWithCustomer, Payment } from "@/lib/types";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ROWS = 20000;

function csv(rows: (string | number | null | undefined)[][]) {
  // Leading characters like = + - @ would run as formulas in Excel, so prefix them.
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

/** Supabase returns max 1000 rows per call, so read in pages. */
async function readAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null }>) {
  const out: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += 1000) {
    const { data } = await build(from, from + 999);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function GET(request: NextRequest) {
  const me = await getMe();
  if (!me.isOwner) return NextResponse.json({ error: "Only the owner can download." }, { status: 403 });

  const p = request.nextUrl.searchParams;
  const type = p.get("type");
  const from = p.get("from") ?? "";
  const to = p.get("to") ?? "";
  const branch = p.get("branch");
  if (!DAY.test(from) || !DAY.test(to)) return NextResponse.json({ error: "Wrong dates" }, { status: 400 });

  const { start, end } = dayRange(from, to);
  const { supabase } = me;
  const shop = (id: string) => me.allBranches.find((b) => b.id === id)?.name ?? "";
  const { data: team } = await supabase.from("profiles").select("id, full_name");
  const who = (id: string) => team?.find((t) => t.id === id)?.full_name ?? "";

  let rows: (string | number | null)[][];
  if (type === "bills") {
    const list = await readAll<OrderWithCustomer>((a, b) => {
      let q = supabase.from("orders").select("*, customer:customers(id, name, phone)").gte("created_at", start).lt("created_at", end);
      if (branch) q = q.eq("branch_id", branch);
      return q.order("created_at").range(a, b);
    });
    rows = [
      ["Bill No", "Date", "Shop", "Customer", "Mobile", "Total", "Discount", "Paid", "Balance", "Status", "Ready by", "Made by", "Note"],
      ...list.map((o) => [
        o.order_no, showDateTime(o.created_at), shop(o.branch_id), o.customer.name, o.customer.phone,
        o.total, o.discount, o.paid, o.balance, STATUS[o.status].label, showDate(o.due_date), who(o.created_by), o.note,
      ]),
    ];
  } else if (type === "payments") {
    const list = await readAll<Payment & { order: { order_no: number; customer: { name: string } } }>((a, b) => {
      let q = supabase.from("payments").select("*, order:orders(order_no, customer:customers(name))").gte("created_at", start).lt("created_at", end);
      if (branch) q = q.eq("branch_id", branch);
      return q.order("created_at").range(a, b);
    });
    rows = [
      ["Date", "Shop", "Bill No", "Customer", "Amount", "Paid by", "Taken by"],
      ...list.map((x) => [
        showDateTime(x.created_at), shop(x.branch_id), x.order?.order_no, x.order?.customer?.name, x.amount, METHODS[x.method].label, who(x.received_by),
      ]),
    ];
  } else if (type === "expenses") {
    const list = await readAll<Expense>((a, b) => {
      let q = supabase.from("expenses").select("*").gte("spent_on", from).lte("spent_on", to);
      if (branch) q = q.eq("branch_id", branch);
      return q.order("spent_on").range(a, b);
    });
    rows = [
      ["Date", "Shop", "Spent on", "Amount", "Paid by", "Note", "Added by"],
      ...list.map((e) => [showDate(e.spent_on), shop(e.branch_id), e.category, e.amount, METHODS[e.method].label, e.note, who(e.created_by)]),
    ];
  } else {
    return NextResponse.json({ error: "Wrong type" }, { status: 400 });
  }

  return new NextResponse(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}_${from}_to_${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
