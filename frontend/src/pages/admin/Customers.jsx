import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, fmtDate } from "@/components/shared";

export default function Customers() {
  const [items, setItems] = useState([]);
  useEffect(() => { (async () => { const { data } = await api.get("/customers"); setItems(data || []); })(); }, []);

  return (
    <>
      <PageHeader title="Customers" subtitle="Registered users" />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No customers yet" subtitle="When users register, they'll appear here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Name</th><th className="py-3 font-semibold">Email</th>
                <th className="py-3 font-semibold">Phone</th><th className="py-3 font-semibold">Joined</th>
              </tr></thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-medium flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-brand-50 grid place-items-center text-brand-600 text-xs font-bold">{c.name?.[0]?.toUpperCase()}</div>{c.name}</td>
                    <td className="py-4 text-ink-muted">{c.email}</td>
                    <td className="py-4 text-ink-muted">{c.phone || "—"}</td>
                    <td className="py-4 text-ink-muted">{fmtDate(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </>
  );
}
