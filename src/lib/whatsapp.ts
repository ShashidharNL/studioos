import { money, showDate, STATUS } from "./format";
import type { OrderItem, OrderStatus } from "./types";

type BillInfo = {
  shopName: string;
  branchName: string;
  shopPhone?: string | null;
  orderNo: number;
  date: string;
  customerName: string;
  phone: string;
  items: Pick<OrderItem, "name" | "qty" | "price" | "amount">[];
  discount: number;
  total: number;
  paid: number;
  balance: number;
  status: OrderStatus;
  dueDate: string | null;
  note?: string | null;
};

export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function shopLine(b: BillInfo) {
  const name = b.branchName && b.branchName !== b.shopName ? `${b.shopName} (${b.branchName})` : b.shopName;
  return `*${name}*${b.shopPhone ? `\nPh: ${b.shopPhone}` : ""}`;
}

export function billMessage(b: BillInfo) {
  const lines = [
    shopLine(b),
    "",
    `Bill No: *${b.orderNo}*   Date: ${showDate(b.date)}`,
    `Name: ${b.customerName}`,
    "",
    ...b.items.map((i) => `• ${i.name}  ${i.qty} x ${money(i.price)} = ${money(i.amount)}`),
    "",
  ];
  if (b.discount > 0) lines.push(`Discount: -${money(b.discount)}`);
  lines.push(`*Total: ${money(b.total)}*`, `Paid: ${money(b.paid)}`);
  lines.push(b.balance > 0 ? `*Balance to pay: ${money(b.balance)}*` : "Fully paid ✅");
  if (b.status !== "delivered" && b.status !== "cancelled") {
    lines.push("", `Status: ${STATUS[b.status].label}`);
    if (b.dueDate) lines.push(`Ready by: ${showDate(b.dueDate)}`);
  }
  if (b.note) lines.push("", b.note);
  return lines.join("\n");
}

export function readyMessage(b: BillInfo) {
  return [
    `Hello ${b.customerName} 🙏`,
    "",
    `Your order (Bill No *${b.orderNo}*) is *ready* ✅`,
    "Please come and collect it.",
    b.balance > 0 ? `Balance to pay: *${money(b.balance)}*` : "",
    "",
    shopLine(b),
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");
}

export function dueMessage(b: Pick<BillInfo, "customerName" | "orderNo" | "balance" | "date" | "shopName" | "branchName" | "shopPhone">) {
  return [
    `Hello ${b.customerName} 🙏`,
    "",
    `This is a reminder that *${money(b.balance)}* is still to be paid for Bill No *${b.orderNo}* (${showDate(b.date)}).`,
    "Please pay when you can. You can pay by cash or UPI.",
    "",
    shopLine(b as BillInfo),
  ].join("\n");
}
