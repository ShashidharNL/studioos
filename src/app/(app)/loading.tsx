export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-500">
      <span className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-600" />
      <p className="text-sm font-medium">Loading…</p>
    </div>
  );
}
