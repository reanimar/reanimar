import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, fmtCurrency } from "@/components/shared";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend
} from "recharts";
import { Star } from "lucide-react";

const COLORS = ["#0052FF", "#4878FF", "#7FA0FF", "#B5C9FF", "#DBE5FF", "#001A4D"];

export default function Analytics() {
  const [data, setData] = useState(null);
  useEffect(() => { (async () => { const r = await api.get("/analytics/overview"); setData(r.data); })(); }, []);
  if (!data) return <div className="text-ink-muted">Loading…</div>;

  return (
    <>
      <PageHeader title="Analytics" subtitle="Deep-dive into performance" />

      <div className="grid md:grid-cols-3 gap-5 mb-6">
        {[
          { k: "Daily", v: data.income.daily.total, n: data.income.daily.count },
          { k: "Weekly", v: data.income.weekly.total, n: data.income.weekly.count },
          { k: "Monthly", v: data.income.monthly.total, n: data.income.monthly.count },
        ].map((r, i) => (
          <div key={i} className="card-flat p-6">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">{r.k} income</div>
            <div className="mt-2 font-heading text-3xl font-bold tabular-nums">{fmtCurrency(r.v)}</div>
            <div className="mt-1 text-xs text-ink-muted">{r.n} invoices</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <SectionCard title="Revenue trend (14d)" className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.revenue_series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8 }} />
                <Line type="monotone" dataKey="revenue" stroke="#0052FF" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
        <SectionCard title="Service mix">
          {data.service_revenue.length === 0 ? <div className="text-sm text-ink-muted">No revenue yet.</div> : (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.service_revenue} dataKey="revenue" nameKey="name" innerRadius={50} outerRadius={90}>
                    {data.service_revenue.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <SectionCard title="Center performance">
          {data.center_performance.length === 0 ? <div className="text-sm text-ink-muted">No data yet.</div> : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={data.center_performance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8 }} />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]} fill="#0052FF" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
        <SectionCard title="Staff performance">
          {data.staff_performance.length === 0 ? <div className="text-sm text-ink-muted">No staff yet.</div> : (
            <div className="space-y-3">
              {data.staff_performance.map((s, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-ink-muted">{s.completed} jobs completed</div>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500 text-sm font-semibold">
                    <Star className="w-4 h-4" fill="currentColor" /> {s.avg_rating || "—"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </>
  );
}
