"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setBranch } from "./actions";

export function BranchPicker({ branches, value }: { branches: { id: string; name: string }[]; value: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <select
      aria-label="Choose shop"
      value={value}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          await setBranch(e.target.value);
          router.refresh();
        })
      }
      className="input max-w-[45%] w-auto py-2 text-sm font-medium disabled:opacity-60"
    >
      <option value="all">All shops</option>
      {branches.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  );
}
