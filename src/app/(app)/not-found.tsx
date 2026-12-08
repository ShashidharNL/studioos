import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-12 max-w-md space-y-4 py-10 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name="search" className="size-6" />
      </span>
      <div>
        <p className="text-lg font-semibold text-slate-900">Not found</p>
        <p className="mt-1 text-sm text-slate-500">This bill or page does not exist, or it belongs to another shop.</p>
      </div>
      <Link href="/" className="btn-primary w-full">Go to Home</Link>
    </div>
  );
}
