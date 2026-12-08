"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";

export function SearchBox({ initial, placeholder = "Search name, mobile or bill no." }: { initial: string; placeholder?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(initial);

  function go(text: string) {
    const next = new URLSearchParams(params);
    if (text.trim()) next.set("q", text.trim());
    else next.delete("q");
    next.delete("page");
    const s = next.toString();
    router.replace(s ? `?${s}` : "?");
  }

  return (
    <form
      className="mb-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      <div className="relative flex-1">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          className="input pl-10"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (e.target.value === "") go("");
          }}
        />
      </div>
      <button className="btn-primary shrink-0">Search</button>
    </form>
  );
}
