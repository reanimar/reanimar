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

export default function Products() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const blank = { name: "", description: "", price: 0, stock: 0, category: "Accessories", active: true };
  const [form, setForm] = useState(blank);

  const load = async () => { const { data } = await api.get("/products/all"); setItems(data || []); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock) };
      if (editing) await api.put(`/products/${editing.id}`, body);
      else await api.post("/products", body);
      toast.success("Saved"); setOpen(false); await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };
  const del = async (id) => { if (!confirm("Delete?")) return; await api.delete(`/products/${id}`); toast.success("Deleted"); await load(); };

  return (
    <>
      <PageHeader title="Products" subtitle="Inventory & accessories"
        action={<Button className="btn-primary" onClick={() => { setEditing(null); setForm(blank); setOpen(true); }} data-testid="add-product-btn"><Plus className="w-4 h-4 mr-2" />Add product</Button>} />
      <SectionCard>
        {items.length === 0 ? <EmptyState title="No products yet" subtitle="Add products to bundle with services." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left border-b border-border">
                <th className="py-3 font-semibold">Name</th><th className="py-3 font-semibold">Category</th>
                <th className="py-3 font-semibold">Price</th><th className="py-3 font-semibold">Stock</th>
                <th className="py-3 font-semibold">Status</th><th className="py-3" />
              </tr></thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0 hover:bg-secondary/50">
                    <td className="py-4 font-medium">{p.name}</td>
                    <td className="py-4 text-ink-muted">{p.category}</td>
                    <td className="py-4 font-mono">{fmtCurrency(p.price)}</td>
                    <td className="py-4"><span className={`font-mono ${p.stock < 5 ? "text-red-600" : "text-ink"}`}>{p.stock}</span></td>
                    <td className="py-4"><span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${p.active ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-50 text-slate-600 border-slate-100"}`}>{p.active ? "Active" : "Off"}</span></td>
                    <td className="py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(p); setForm({ ...p }); setOpen(true); }}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => del(p.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "Edit product" : "Add product"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="product-name-input" /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Price (₹)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div className="space-y-2"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
              <div className="space-y-2"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            </div>
            <div className="flex items-center gap-3"><Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} /><Label>Active</Label></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button className="btn-primary" onClick={save} data-testid="product-save-btn">Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
