import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import { Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

export default function ServiceCenters() {
  const [items, setItems] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const load = async () => {
    const [c, p] = await Promise.all([api.get("/service-centers"), api.get("/pincodes")]);
    setItems(c.data || []);
    setPincodes(p.data || []);
  };
  useEffect(() => { load(); }, []);

  const blank = { name: "", address: "", contact: "", pincodes: [], active: true };
  const [form, setForm] = useState(blank);

  const openNew = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c }); setOpen(true); };

  const save = async () => {
    try {
      if (editing) await api.put(`/service-centers/${editing.id}`, form);
      else await api.post("/service-centers", form);
      toast.success("Saved");
      setOpen(false);
      await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const del = async (id) => {
    if (!confirm("Delete this center?")) return;
    await api.delete(`/service-centers/${id}`);
    toast.success("Deleted");
    await load();
  };

  const togglePin = (code) => {
    const set = new Set(form.pincodes || []);
    set.has(code) ? set.delete(code) : set.add(code);
    setForm({ ...form, pincodes: Array.from(set) });
  };

  return (
    <>
      <PageHeader
        title="Service Centers"
        subtitle="Manage physical locations and their coverage"
        action={<Button className="btn-primary" onClick={openNew} data-testid="add-center-btn"><Plus className="w-4 h-4 mr-2" /> Add center</Button>}
      />
      <SectionCard>
        {items.length === 0 ? (
          <EmptyState title="No centers yet" subtitle="Create your first service center to start operations." action={<Button className="btn-primary" onClick={openNew}>Add center</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-border">
                  <th className="py-3 font-semibold">Name</th>
                  <th className="py-3 font-semibold">Address</th>
                  <th className="py-3 font-semibold">Contact</th>
                  <th className="py-3 font-semibold">Pincodes</th>
                  <th className="py-3 font-semibold">Status</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} data-testid={`center-row-${c.id}`} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-medium">{c.name}</td>
                    <td className="py-4 text-ink-muted max-w-xs truncate">{c.address}</td>
                    <td className="py-4 text-ink-muted">{c.contact}</td>
                    <td className="py-4">
                      <div className="flex flex-wrap gap-1">
                        {(c.pincodes || []).slice(0, 3).map((p) => (
                          <span key={p} className="px-2 py-0.5 bg-brand-50 text-brand-700 rounded text-xs font-mono">{p}</span>
                        ))}
                        {c.pincodes?.length > 3 && <span className="text-xs text-ink-muted">+{c.pincodes.length - 3}</span>}
                      </div>
                    </td>
                    <td className="py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${c.active ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-50 text-slate-600 border-slate-100"}`}>
                        {c.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(c)} data-testid={`edit-center-${c.id}`}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => del(c.id)} data-testid={`delete-center-${c.id}`} className="text-red-600 hover:text-red-700"><Trash2 className="w-4 h-4" /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "Edit center" : "Add service center"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="center-name-input" />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} data-testid="center-address-input" />
            </div>
            <div className="space-y-2">
              <Label>Contact</Label>
              <Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} data-testid="center-contact-input" />
            </div>
            <div className="space-y-2">
              <Label>Assigned pincodes</Label>
              {pincodes.length === 0 ? (
                <div className="text-sm text-ink-muted">No pincodes available. Add pincodes first.</div>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 border border-border rounded-lg">
                  {pincodes.map((p) => (
                    <button
                      type="button" key={p.id} onClick={() => togglePin(p.pincode)}
                      className={`px-2.5 py-1 rounded-full text-xs font-mono border transition ${
                        form.pincodes?.includes(p.pincode)
                          ? "bg-brand-500 text-white border-brand-500"
                          : "bg-white text-ink border-border hover:border-brand-400"
                      }`}
                    >
                      {p.pincode} · {p.city}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} data-testid="center-active-switch" />
              <Label>Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={save} data-testid="center-save-btn">{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
