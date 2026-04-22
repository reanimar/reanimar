import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { EmptyState, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Wrench, Clock } from "lucide-react";

export default function CustomerServices() {
  const [items, setItems] = useState([]);
  useEffect(() => { (async () => { const { data } = await api.get("/services"); setItems(data || []); })(); }, []);

  return (
    <>
      <PageHeader title="Services" subtitle="Browse and book services" />
      {items.length === 0 ? <EmptyState title="No services" subtitle="Services will appear here when added." /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((s) => (
            <div key={s.id} className="card-flat p-6">
              <div className="w-10 h-10 rounded-lg bg-brand-50 grid place-items-center mb-4"><Wrench className="w-5 h-5 text-brand-500" /></div>
              <div className="text-xs text-ink-muted">{s.category}</div>
              <h3 className="mt-0.5 font-heading text-xl font-semibold">{s.name}</h3>
              <p className="mt-2 text-sm text-ink-muted line-clamp-2">{s.description}</p>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <div className="font-heading text-xl font-bold text-brand-600">{fmtCurrency(s.price)}</div>
                  <div className="text-xs text-ink-muted flex items-center gap-1"><Clock className="w-3 h-3" /> ~{s.est_time_minutes} min</div>
                </div>
                <Link to={`/customer/book?service=${s.id}`}>
                  <Button className="btn-primary" data-testid={`book-service-${s.id}`}>Book</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
