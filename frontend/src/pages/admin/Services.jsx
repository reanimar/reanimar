import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Services() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const blank = { name: "", description: "", price: 0, est_time_minutes: 60, category: "Repair", active: true };
  const [form, setForm] = useState(blank);

  const load = async () => {
    const { data } = await api.get("/services/all");
    setItems(data || []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      const body = { ...form, price: Number(form.price), est_time_minutes: Number(form.est_time_minutes) };
      if (editing) await api.put(`/services/${editing.id}`, body);
      else await api.post("/services", body);
      toast.success("Saved"); setOpen(false); await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const del = async (id) => {
    if (!confirm("Delete service?")) return;
    await api.delete(`/services/${id}`); toast.success("Deleted"); await load();
  };

  return (
    <>
      <PageHeader title="Services" subtitle="Your service catalog"
        action={<Button className="btn-primary" onClick={() => { setEditing(null); setForm(blank); setOpen(true); }} data-testid="add-service-btn"><Plus className="w-4 h-4 mr-2" />Add service</Button>} />
      <SectionCard>
        {items.length === 0 ? (
          <EmptyState title="No services yet" subtitle="Create your first service to accept bookings." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((s) => (
              <div key={s.id} className="card-flat p-5" data-testid={`service-${s.id}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs text-ink-muted">{s.category}</div>
                    <h3 className="font-heading text-lg font-semibold mt-0.5">{s.name}</h3>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${s.active ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-50 text-slate-600 border-slate-100"}`}>
                    {s.active ? "Active" : "Off"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted line-clamp-2">{s.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <div className="font-heading text-xl font-bold text-brand-600">{fmtCurrency(s.price)}</div>
                    <div className="text-xs text-ink-muted">~{s.est_time_minutes} min</div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setForm({ ...s }); setOpen(true); }}><Pencil className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => del(s.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "Edit service" : "Add service"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="service-name-input" /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Price (₹)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} data-testid="service-price-input" /></div>
              <div className="space-y-2"><Label>Time (min)</Label><Input type="number" value={form.est_time_minutes} onChange={(e) => setForm({ ...form, est_time_minutes: e.target.value })} /></div>
              <div className="space-y-2"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            </div>
            <div className="flex items-center gap-3"><Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /><Label>Active</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={save} data-testid="service-save-btn">{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
