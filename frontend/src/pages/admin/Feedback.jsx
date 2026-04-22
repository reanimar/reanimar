import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, fmtDate } from "@/components/shared";
import { Star } from "lucide-react";

export default function Feedback() {
  const [items, setItems] = useState([]);
  useEffect(() => { (async () => { const { data } = await api.get("/feedback"); setItems(data || []); })(); }, []);

  const avg = items.length ? (items.reduce((a, b) => a + b.rating, 0) / items.length).toFixed(2) : "0.00";

  return (
    <>
      <PageHeader title="Feedback" subtitle={`${items.length} reviews · ${avg} ★ average`} />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No feedback yet" subtitle="Completed bookings will generate feedback." /> : (
          <div className="grid md:grid-cols-2 gap-5">
            {items.map((f) => (
              <div key={f.id} className="card-flat p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{f.customer_name}</div>
                    <div className="text-xs text-ink-muted font-mono">{f.booking_code}</div>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4" fill={i < f.rating ? "currentColor" : "none"} />
                    ))}
                  </div>
                </div>
                {f.comment && <p className="mt-3 text-sm text-ink leading-relaxed">"{f.comment}"</p>}
                <div className="mt-3 text-xs text-ink-muted">{fmtDate(f.created_at)}</div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </>
  );
}
