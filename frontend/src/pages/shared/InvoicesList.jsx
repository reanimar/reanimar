// Reusable invoices list used by staff & customer (plus admin has own file).
import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, StatusBadge, fmtDate, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

export default function InvoicesList() {
  const [items, setItems] = useState([]);
  useEffect(() => { (async () => { const { data } = await api.get("/invoices"); setItems(data || []); })(); }, []);

  const dl = async (iid, num) => {
    try {
      const res = await api.get(`/invoices/${iid}/pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a"); a.href = url; a.download = `${num}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
    } catch { toast.error("Failed to download"); }
  };

  return (
    <>
      <PageHeader title="Invoices" subtitle="Your billing history" />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No invoices" subtitle="Your invoices will appear once generated." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Invoice #</th><th className="py-3 font-semibold">Booking</th>
                <th className="py-3 font-semibold">Total</th><th className="py-3 font-semibold">Date</th>
                <th className="py-3 font-semibold">Status</th><th className="py-3" />
              </tr></thead>
              <tbody>
                {items.map((inv) => (
                  <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-mono font-semibold">{inv.invoice_number}</td>
                    <td className="py-4 font-mono text-ink-muted">{inv.booking_code || "—"}</td>
                    <td className="py-4 font-mono font-semibold">{fmtCurrency(inv.total)}</td>
                    <td className="py-4 text-ink-muted">{fmtDate(inv.created_at)}</td>
                    <td className="py-4"><StatusBadge status={inv.status} /></td>
                    <td className="py-4 text-right">
                      <Button variant="outline" size="sm" onClick={() => dl(inv.id, inv.invoice_number)} data-testid={`invoice-download-${inv.id}`}>
                        <Download className="w-4 h-4 mr-1" /> PDF
                      </Button>
                    </td>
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
