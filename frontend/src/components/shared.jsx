import React from "react";

export function Kpi({ label, value, sub, icon: Icon, accent = "brand" }) {
  return (
    <div className="card-flat p-6" data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg grid place-items-center ${accent === "brand" ? "bg-brand-50 text-brand-600" : "bg-emerald-50 text-emerald-600"}`}>
            <Icon className="w-4 h-4" strokeWidth={1.8} />
          </div>
        )}
      </div>
      <div className="mt-3 font-heading text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-ink-muted">{sub}</div>}
    </div>
  );
}

export function SectionCard({ title, action, children, className = "" }) {
  return (
    <div className={`card-flat p-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-5">
          {title && <h3 className="font-heading text-lg font-semibold tracking-tight">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    pending: "bg-amber-50 text-amber-700 border-amber-100",
    assigned: "bg-blue-50 text-blue-700 border-blue-100",
    on_the_way: "bg-indigo-50 text-indigo-700 border-indigo-100",
    reached: "bg-violet-50 text-violet-700 border-violet-100",
    in_progress: "bg-sky-50 text-sky-700 border-sky-100",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-100",
    cancelled: "bg-red-50 text-red-700 border-red-100",
    paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };
  const cls = map[status] || "bg-slate-50 text-slate-700 border-slate-100";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {(status || "").replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ title, subtitle, action }) {
  return (
    <div className="text-center py-14 border border-dashed border-border rounded-xl">
      <div className="mx-auto w-12 h-12 rounded-full bg-brand-50 grid place-items-center text-brand-500 font-heading font-bold">!</div>
      <h3 className="mt-4 font-heading text-lg font-semibold">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-ink-muted max-w-sm mx-auto">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function fmtCurrency(n) {
  const v = Number(n || 0);
  return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtDate(s) {
  if (!s) return "—";
  try { return new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }); }
  catch { return s; }
}
