"use client";

import { useActionState, useState, useTransition } from "react";
import { money } from "@/lib/format";
import { USERNAME_HELP } from "@/lib/validate";
import type { ActionResult, Branch, Business, Profile, Service } from "@/lib/types";
import {
  addStaff,
  changeMyPassword,
  saveBranch,
  saveBusiness,
  saveService,
  setBranchActive,
  setServiceActive,
  setStaffActive,
  updateStaff,
} from "./actions";

type FormAction = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

function Status({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return state.ok ? (
    <p className="text-sm font-medium text-emerald-600">{state.message ?? "Saved ✓"}</p>
  ) : (
    <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-sm font-medium text-rose-700">{state.error}</p>
  );
}

function useToggle(action: (id: string, on: boolean) => Promise<ActionResult>) {
  const [pending, start] = useTransition();
  return {
    pending,
    toggle: (id: string, on: boolean, ask?: string) => {
      if (ask && !confirm(ask)) return;
      start(async () => {
        const r = await action(id, on);
        if (!r.ok) alert(r.error);
      });
    },
  };
}

// ---------- Price list ----------

export function ServiceSection({ services }: { services: Service[] }) {
  const [adding, setAdding] = useState(false);
  const { pending, toggle } = useToggle(setServiceActive);
  return (
    <div className="card space-y-2">
      {services.map((s) => (
        <ServiceRow key={s.id} service={s} pending={pending} onToggle={() => toggle(s.id, !s.is_active)} />
      ))}
      {adding ? (
        <EditForm action={saveService} onDone={() => setAdding(false)}>
          <input name="name" className="input py-2 text-base" placeholder="Item name, e.g. Photo frame 16x20" autoFocus />
          <input name="price" className="input w-32 py-2 text-base" inputMode="decimal" placeholder="Price ₹" />
        </EditForm>
      ) : (
        <button type="button" className="btn w-full border border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700" onClick={() => setAdding(true)}>+ Add item</button>
      )}
    </div>
  );
}

function ServiceRow({ service, pending, onToggle }: { service: Service; pending: boolean; onToggle: () => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <EditForm action={saveService} onDone={() => setEditing(false)}>
        <input type="hidden" name="id" value={service.id} />
        <input name="name" className="input py-2 text-base" defaultValue={service.name} autoFocus />
        <input name="price" className="input w-32 py-2 text-base" inputMode="decimal" defaultValue={String(service.price)} />
      </EditForm>
    );
  }
  return (
    <div className={`flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 transition hover:border-slate-300 ${service.is_active ? "" : "bg-slate-50 opacity-70"}`}>
      <span className="min-w-0">
        <span className="block truncate font-medium text-slate-900">{service.name}</span>
        <span className="text-sm font-semibold text-brand-600 tabular-nums">{money(service.price)}</span>
        {!service.is_active && <span className="chip ml-2 border-slate-200 bg-white text-slate-500">hidden</span>}
      </span>
      <span className="flex shrink-0 gap-1">
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" disabled={pending} onClick={onToggle}>
          {service.is_active ? "Hide" : "Show"}
        </button>
      </span>
    </div>
  );
}

/** Small inline form: fields + Save/Cancel. Closes itself after a successful save. */
function EditForm({ action, onDone, children }: { action: FormAction; onDone: () => void; children: React.ReactNode }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const r = await action(prev, form);
    if (r.ok) onDone();
    return r;
  }, null);
  return (
    <form action={formAction} className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3.5 ring-1 ring-brand-100">
      <div className="flex flex-wrap gap-2 sm:flex-nowrap">{children}</div>
      <Status state={state} />
      <div className="flex gap-2">
        <button className="btn-primary min-h-10 flex-1" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <button type="button" className="btn-outline min-h-10" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- Staff ----------

export function StaffSection({ staff, branches }: { staff: Profile[]; branches: { id: string; name: string }[] }) {
  const [adding, setAdding] = useState(false);
  const { pending, toggle } = useToggle(setStaffActive);
  return (
    <div className="card space-y-2">
      {staff.length === 0 && <p className="text-slate-500">No staff yet.</p>}
      {staff.map((p) => (
        <StaffRow
          key={p.id}
          person={p}
          branches={branches}
          pending={pending}
          onToggle={() =>
            toggle(p.id, !p.is_active, p.is_active ? `Turn off ${p.full_name}? They will not be able to log in.` : undefined)
          }
        />
      ))}
      {adding ? (
        <StaffForm action={addStaff} branches={branches} onDone={() => setAdding(false)} />
      ) : (
        <button type="button" className="btn w-full border border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700" onClick={() => setAdding(true)}>+ Add staff</button>
      )}
    </div>
  );
}

function StaffRow({ person, branches, pending, onToggle }: { person: Profile; branches: { id: string; name: string }[]; pending: boolean; onToggle: () => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <StaffForm action={updateStaff} branches={branches} person={person} onDone={() => setEditing(false)} />;
  return (
    <div className={`flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 transition hover:border-slate-300 ${person.is_active ? "" : "bg-slate-50 opacity-70"}`}>
      <span className="min-w-0">
        <span className="block truncate font-medium text-slate-900">{person.full_name}</span>
        <span className="text-sm text-slate-500">
          @{person.username} · {branches.find((b) => b.id === person.branch_id)?.name ?? "No shop"}
          {!person.is_active && " · OFF"}
        </span>
      </span>
      <span className="flex shrink-0 gap-1">
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" disabled={pending} onClick={onToggle}>
          {person.is_active ? "Turn off" : "Turn on"}
        </button>
      </span>
    </div>
  );
}

function StaffForm({
  action,
  branches,
  person,
  onDone,
}: {
  action: FormAction;
  branches: { id: string; name: string }[];
  person?: Profile;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const r = await action(prev, form);
    if (r.ok) onDone();
    return r;
  }, null);
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-3.5 ring-1 ring-brand-100">
      {person && <input type="hidden" name="id" value={person.id} />}
      <div>
        <label className="label">Name</label>
        <input name="full_name" className="input py-2 text-base" defaultValue={person?.full_name} placeholder="e.g. Ravi" required />
      </div>
      {!person && (
        <div>
          <label className="label">Username (for login)</label>
          <input name="username" className="input py-2 text-base" autoCapitalize="none" placeholder="e.g. ravi18" required />
          <p className="mt-1 text-xs text-slate-500">{USERNAME_HELP}</p>
        </div>
      )}
      <div>
        <label className="label">{person ? "New password (leave empty to keep old)" : "Password"}</label>
        <input name="password" className="input py-2 text-base" type="text" autoComplete="new-password" placeholder="at least 6 letters" required={!person} />
      </div>
      <div>
        <label className="label">Shop</label>
        <select name="branch_id" className="input py-2 text-base" defaultValue={person?.branch_id ?? branches[0]?.id}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>
      <Status state={state} />
      <div className="flex gap-2">
        <button className="btn-primary min-h-10 flex-1" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <button type="button" className="btn-outline min-h-10" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- Shops ----------

export function BranchSection({ branches }: { branches: Branch[] }) {
  const [adding, setAdding] = useState(false);
  const { pending, toggle } = useToggle(setBranchActive);
  return (
    <div className="card space-y-2">
      {branches.map((b) => (
        <BranchRow
          key={b.id}
          branch={b}
          pending={pending}
          onToggle={() => toggle(b.id, !b.is_active, b.is_active ? `Close shop "${b.name}"? Old bills stay safe.` : undefined)}
        />
      ))}
      {adding ? (
        <BranchForm onDone={() => setAdding(false)} />
      ) : (
        <button type="button" className="btn w-full border border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700" onClick={() => setAdding(true)}>+ Add shop</button>
      )}
    </div>
  );
}

function BranchRow({ branch, pending, onToggle }: { branch: Branch; pending: boolean; onToggle: () => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <BranchForm branch={branch} onDone={() => setEditing(false)} />;
  return (
    <div className={`flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 transition hover:border-slate-300 ${branch.is_active ? "" : "bg-slate-50 opacity-70"}`}>
      <span className="min-w-0">
        <span className="block truncate font-medium text-slate-900">{branch.name}{!branch.is_active && " (closed)"}</span>
        <span className="block truncate text-sm text-slate-500">{[branch.phone, branch.address].filter(Boolean).join(" · ") || "No phone/address"}</span>
      </span>
      <span className="flex shrink-0 gap-1">
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className="btn-outline min-h-9 rounded-lg px-3 text-sm" disabled={pending} onClick={onToggle}>
          {branch.is_active ? "Close" : "Open"}
        </button>
      </span>
    </div>
  );
}

function BranchForm({ branch, onDone }: { branch?: Branch; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const r = await saveBranch(prev, form);
    if (r.ok) onDone();
    return r;
  }, null);
  return (
    <form action={formAction} className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3.5 ring-1 ring-brand-100">
      {branch && <input type="hidden" name="id" value={branch.id} />}
      <input name="name" className="input py-2 text-base" defaultValue={branch?.name} placeholder="Shop name" required autoFocus />
      <input name="phone" className="input py-2 text-base" inputMode="tel" defaultValue={branch?.phone ?? ""} placeholder="Shop phone" />
      <input name="address" className="input py-2 text-base" defaultValue={branch?.address ?? ""} placeholder="Shop address" />
      <Status state={state} />
      <div className="flex gap-2">
        <button className="btn-primary min-h-10 flex-1" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <button type="button" className="btn-outline min-h-10" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- Studio + password ----------

export function BusinessForm({ business }: { business: Business }) {
  const [state, formAction, pending] = useActionState(saveBusiness, null);
  return (
    <form action={formAction} className="card space-y-3">
      <div>
        <label className="label" htmlFor="b-name">Studio name</label>
        <input id="b-name" name="name" className="input py-2 text-base" defaultValue={business.name} required />
      </div>
      <div>
        <label className="label" htmlFor="b-phone">Phone</label>
        <input id="b-phone" name="phone" className="input py-2 text-base" inputMode="tel" defaultValue={business.phone ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="b-address">Address</label>
        <input id="b-address" name="address" className="input py-2 text-base" defaultValue={business.address ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="b-note">Line at the end of every WhatsApp bill</label>
        <textarea id="b-note" name="receipt_note" rows={2} className="input py-2 text-base" defaultValue={business.receipt_note ?? ""} />
      </div>
      <Status state={state} />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changeMyPassword, null);
  return (
    <form action={formAction} className="card flex flex-wrap gap-2">
      <input name="password" type="text" autoComplete="new-password" className="input min-w-48 flex-1 py-2 text-base" placeholder="New password (6+ letters)" required />
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Change"}</button>
      <div className="w-full"><Status state={state} /></div>
    </form>
  );
}
