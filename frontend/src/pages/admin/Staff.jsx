import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, fmtDate } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, UserCog } from "lucide-react";
import { toast } from "sonner";

export default function Staff() {
  const [items, setItems] = useState([]);
  const [centers, setCenters] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const blank = { name: "", email: "", phone: "", password: "", service_center_id: "" };
  const [form, setForm] = useState(blank);

  const load = async () => {
    const [s, c] = await Promise.all([api.get("/staff"), api.get("/service-centers")]);
    setItems(s.data || []);
    setCenters(c.data || []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (editing) {
        const body = { ...form };
        if (!body.password) body.password = "unchanged_dummy_placeholder_12345";
        await api.put(`/staff/${editing.id}`, body);
      } else {
        await api.post("/staff", form);
      }
      toast.success("Saved"); setOpen(false); await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const del = async (id) => { if (!confirm("Delete staff?")) return; await api.delete(`/staff/${id}`); toast.success("Deleted"); await load(); };

  const centerName = (id) => centers.find((c) => c.id === id)?.name || "Unassigned";

  return (
    <>
      <PageHeader title="Staff" subtitle="Technicians and field operators"
        action={<Button className="btn-primary" onClick={() => { setEditing(null); setForm(blank); setOpen(true); }} data-testid="add-staff-btn"><Plus className="w-4 h-4 mr-2" />Add staff</Button>} />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No staff" subtitle="Add your first technician." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Name</th><th className="py-3 font-semibold">Email</th>
                <th className="py-3 font-semibold">Phone</th><th className="py-3 font-semibold">Center</th>
                <th className="py-3 font-semibold">Joined</th><th className="py-3" />
              </tr></thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-medium flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-brand-50 grid place-items-center text-brand-600 text-xs font-bold">{s.name?.[0]?.toUpperCase()}</div>{s.name}</td>
                    <td className="py-4 text-ink-muted">{s.email}</td>
                    <td className="py-4 text-ink-muted">{s.phone || "—"}</td>
                    <td className="py-4">{centerName(s.service_center_id)}</td>
                    <td className="py-4 text-ink-muted">{fmtDate(s.created_at)}</td>
                    <td className="py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setForm({ ...s, password: "" }); setOpen(true); }}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => del(s.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit staff" : "Add staff"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="staff-name-input" /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editing} data-testid="staff-email-input" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Phone</Label><Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="space-y-2"><Label>{editing ? "New password (optional)" : "Password"}</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} data-testid="staff-password-input" /></div>
            </div>
            <div className="space-y-2"><Label>Service center</Label>
              <Select value={form.service_center_id || "none"} onValueChange={(v) => setForm({ ...form, service_center_id: v === "none" ? "" : v })}>
                <SelectTrigger data-testid="staff-center-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {centers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button className="btn-primary" onClick={save} data-testid="staff-save-btn">Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
