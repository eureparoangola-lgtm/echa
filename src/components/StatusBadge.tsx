import { useTranslations } from "next-intl";
import type { BookingStatus } from "@/lib/types";

const COLORS: Record<BookingStatus, string> = {
  requested: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  paid: "bg-emerald-100 text-emerald-800",
  in_progress: "bg-indigo-100 text-indigo-800",
  completed: "bg-slate-200 text-slate-700",
  cancelled: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const t = useTranslations("statuses");
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${COLORS[status]}`}>{t(status)}</span>;
}
