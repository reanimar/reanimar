import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Kpi, SectionCard, EmptyState, StatusBadge, fmtDate, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Calendar, CheckCircle2, Clock, Star, ArrowRight } from "lucide-react";

export default function CustomerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    (async () => {
      const [b, i] = await Promise.all([api.get("/bookings"), api.get("/invoices")]);
      setBookings(b.data || []); setInvoices(i.data || []);
    })();
  }, []);

  const active = bookings.filter((b) => !["completed", "cancelled"].includes(b.status));
  const completed = bookings.filter((b) => b.status === "completed");
  const totalSpent = invoices.reduce((a, b) => a + Number(b.total || 0), 0);

  return (
    <>
      <PageHeader title="Hi there!" subtitle="Your service activity at a glance"
        action={<Link to="/customer/book"><Button className="btn-primary">Book a service</Button></Link>} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        <Kpi label="Active bookings" value={active.length} icon={Clock} />
        <Kpi label="Completed" value={completed.length} icon={CheckCircle2} />
        <Kpi label="Invoices" value={invoices.length} icon={Calendar} />
        <Kpi label="Total spent" value={fmtCurrency(totalSpent)} icon={Star} />
      </div>

      <SectionCard title="Recent bookings" action={<Link to="/customer/bookings" className="text-sm text-brand-600 font-semibold">View all <ArrowRight className="inline w-3.5 h-3.5" /></Link>}>
        {bookings.length === 0 ? (
          <EmptyState title="No bookings yet" subtitle="Book your first service in under a minute." action={<Link to="/customer/book"><Button className="btn-primary">Book now</Button></Link>} />
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 5).map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div>
                  <div className="font-medium">{b.service_name} <span className="text-xs text-ink-muted font-mono ml-2">{b.code}</span></div>
                  <div className="text-xs text-ink-muted">{fmtDate(b.scheduled_at)} · {b.mode} · {b.pincode}</div>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </>
  );
}
