import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

export default function Pincodes() {
  const [items, setItems] = useState([]);
  const [centers, setCenters] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const blank = { pincode: "", area: "", city: "", state: "", service_center_ids: [], active: true };
  const [form, setForm] = useState(blank);

  const load = async () => {
    const [p, c] = await Promise.all([api.get("/pincodes"), api.get("/service-centers")]);
    setItems(p.data || []);
    setCenters(c.data || []);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (x) => { setEditing(x); setForm({ ...x }); setOpen(true); };

  const save = async () => {
    try {
      if (editing) await api.put(`/pincodes/${editing.id}`, form);
      else await api.post("/pincodes", form);
      toast.success("Saved"); setOpen(false); await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const del = async (id) => {
    if (!confirm("Delete this pincode?")) return;
    await api.delete(`/pincodes/${id}`); toast.success("Deleted"); await load();
  };

  const toggleCenter = (cid) => {
    const set = new Set(form.service_center_ids || []);
    set.has(cid) ? set.delete(cid) : set.add(cid);
    setForm({ ...form, service_center_ids: Array.from(set) });
  };

  return (
    <>
      <PageHeader
        title="Pincodes" subtitle="Define serviceable areas"
        action={<Button className="btn-primary" onClick={openNew} data-testid="add-pincode-btn"><Plus className="w-4 h-4 mr-2" />Add pincode</Button>}
      />
      <SectionCard>
        {items.length === 0 ? (
          <EmptyState title="No pincodes" subtitle="Add pincodes to enable service coverage." action={<Button className="btn-primary" onClick={openNew}>Add pincode</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Pincode</th><th className="py-3 font-semibold">Area</th>
                <th className="py-3 font-semibold">City</th><th className="py-3 font-semibold">Centers</th>
                <th className="py-3 font-semibold">Status</th><th className="py-3" />
              </tr></thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-mono font-semibold">{x.pincode}</td>
                    <td className="py-4">{x.area}</td>
                    <td className="py-4 text-ink-muted">{x.city}, {x.state}</td>
                    <td className="py-4 text-ink-muted">{(x.service_center_ids || []).length}</td>
                    <td className="py-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${x.active ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-50 text-slate-600 border-slate-100"}`}>
                        {x.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(x)}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => del(x.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "Edit pincode" : "Add pincode"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Pincode</Label>
                <Input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} data-testid="pincode-code-input" />
              </div>
              <div className="space-y-2"><Label>Area</Label>
                <Input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} data-testid="pincode-area-input" />
              </div>
              <div className="space-y-2"><Label>City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="space-y-2"><Label>State</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Linked service centers</Label>
              {centers.length === 0 ? (
                <div className="text-sm text-ink-muted">No service centers available.</div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 border border-border rounded-lg">
                  {centers.map((c) => (
                    <button type="button" key={c.id} onClick={() => toggleCenter(c.id)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition ${
                        form.service_center_ids?.includes(c.id)
                          ? "bg-brand-500 text-white border-brand-500"
                          : "bg-white text-ink border-border hover:border-brand-400"
                      }`}>{c.name}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              <Label>Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={save} data-testid="pincode-save-btn">{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
