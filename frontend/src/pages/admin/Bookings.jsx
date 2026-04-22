import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, StatusBadge, fmtDate, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function AdminBookings() {
  const [items, setItems] = useState([]);
  const [staff, setStaff] = useState([]);
  const [centers, setCenters] = useState([]);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [assign, setAssign] = useState({ staff_id: "", service_center_id: "" });

  const load = async () => {
    const [b, s, c] = await Promise.all([api.get("/bookings"), api.get("/staff"), api.get("/service-centers")]);
    setItems(b.data || []); setStaff(s.data || []); setCenters(c.data || []);
  };
  useEffect(() => { load(); }, []);

  const openAssign = (b) => { setSelected(b); setAssign({ staff_id: b.staff_id || "", service_center_id: b.service_center_id || "" }); setOpen(true); };
  const saveAssign = async () => {
    try {
      await api.put(`/bookings/${selected.id}/assign`, {
        staff_id: assign.staff_id || null,
        service_center_id: assign.service_center_id || null,
      });
      toast.success("Updated"); setOpen(false); await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const staffName = (id) => staff.find((s) => s.id === id)?.name || "—";
  const centerName = (id) => centers.find((c) => c.id === id)?.name || "—";

  return (
    <>
      <PageHeader title="Bookings" subtitle="All bookings across centers" />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No bookings yet" subtitle="When customers book services, they'll show here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Code</th><th className="py-3 font-semibold">Customer</th>
                <th className="py-3 font-semibold">Service</th><th className="py-3 font-semibold">Pincode</th>
                <th className="py-3 font-semibold">Mode</th><th className="py-3 font-semibold">Center</th>
                <th className="py-3 font-semibold">Technician</th><th className="py-3 font-semibold">Scheduled</th>
                <th className="py-3 font-semibold">Status</th><th className="py-3" />
              </tr></thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id} className="border-b border-border last:border-0 hover:bg-secondary/50" data-testid={`booking-row-${b.id}`}>
                    <td className="py-4 font-mono">{b.code}</td>
                    <td className="py-4"><div className="font-medium">{b.customer_name}</div><div className="text-xs text-ink-muted">{b.customer_email}</div></td>
                    <td className="py-4">{b.service_name} <span className="text-xs text-ink-muted">{fmtCurrency(b.service_price)}</span></td>
                    <td className="py-4 font-mono">{b.pincode}</td>
                    <td className="py-4 capitalize">{b.mode}</td>
                    <td className="py-4">{centerName(b.service_center_id)}</td>
                    <td className="py-4">{staffName(b.staff_id)}</td>
                    <td className="py-4 text-ink-muted">{fmtDate(b.scheduled_at)}</td>
                    <td className="py-4"><StatusBadge status={b.status} /></td>
                    <td className="py-4 text-right">
                      <Button variant="outline" size="sm" onClick={() => openAssign(b)} data-testid={`assign-booking-${b.id}`}>Assign</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Assign booking {selected?.code}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Service Center</Label>
              <Select value={assign.service_center_id || "none"} onValueChange={(v) => setAssign({ ...assign, service_center_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {centers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Technician</Label>
              <Select value={assign.staff_id || "none"} onValueChange={(v) => setAssign({ ...assign, staff_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {staff.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={saveAssign} data-testid="assign-save-btn">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
