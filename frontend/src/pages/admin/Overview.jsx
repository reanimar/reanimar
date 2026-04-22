import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Kpi, SectionCard, fmtCurrency, StatusBadge, fmtDate } from "@/components/shared";
import { Calendar, Users, Wrench, Receipt, TrendingUp, Building2 } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from "recharts";

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    (async () => {
      const [o, b] = await Promise.all([
        api.get("/analytics/overview"),
        api.get("/bookings"),
      ]);
      setData(o.data);
      setRecent((b.data || []).slice(0, 6));
    })();
  }, []);

  if (!data) return <div className="text-ink-muted">Loading analytics…</div>;

  const { income, counts, revenue_series, service_revenue, center_performance } = data;

  return (
    <>
      <PageHeader title="Overview" subtitle="Your live business pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Kpi label="Today's income" value={fmtCurrency(income.daily.total)} sub={`${income.daily.count} invoices`} icon={TrendingUp} />
        <Kpi label="Weekly income" value={fmtCurrency(income.weekly.total)} sub={`${income.weekly.count} invoices`} icon={Receipt} />
        <Kpi label="Active bookings" value={counts.active_bookings} sub={`${counts.bookings} total`} icon={Calendar} />
        <Kpi label="Customers" value={counts.customers} sub={`${counts.staff} staff · ${counts.service_centers} centers`} icon={Users} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
        <SectionCard title="Revenue (last 14 days)" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue_series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="revenue" stroke="#0052FF" strokeWidth={2.5} dot={{ r: 3, fill: "#0052FF" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
        <SectionCard title="Top services">
          <div className="space-y-3">
            {service_revenue.length === 0 && <div className="text-sm text-ink-muted">No revenue yet.</div>}
            {service_revenue.map((s, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="text-sm font-medium truncate max-w-[60%]">{s.name}</div>
                <div className="text-sm font-mono text-brand-600">{fmtCurrency(s.revenue)}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
        <SectionCard title="Center performance" className="lg:col-span-2">
          {center_performance.length === 0 ? (
            <div className="text-sm text-ink-muted">Add service centers to see performance.</div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={center_performance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                    {center_performance.map((_, i) => (
                      <Cell key={i} fill={i % 2 === 0 ? "#0052FF" : "#7FA0FF"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
        <SectionCard title="Recent bookings">
          <div className="space-y-3">
            {recent.length === 0 && <div className="text-sm text-ink-muted">No bookings yet.</div>}
            {recent.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <div className="text-sm font-medium">{b.code}</div>
                  <div className="text-xs text-ink-muted">{b.customer_name} · {b.service_name}</div>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
