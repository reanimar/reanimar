import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, StatusBadge, fmtDate, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Minus, Receipt, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";

const STATUSES = ["assigned", "on_the_way", "reached", "in_progress", "completed", "cancelled"];

export default function StaffJobs() {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [billOpen, setBillOpen] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [items_bill, setItemsBill] = useState([]);
  const [tax, setTax] = useState(18);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");

  const load = async () => {
    const [b, p, s] = await Promise.all([api.get("/bookings"), api.get("/products"), api.get("/services")]);
    setItems(b.data || []); setProducts(p.data || []); setServices(s.data || []);
  };
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try { await api.put(`/bookings/${id}/status`, { status }); toast.success("Status updated"); await load(); }
    catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const openBill = (b) => {
    setActiveBooking(b);
    setItemsBill([{ name: b.service_name, qty: 1, price: b.service_price, kind: "service" }]);
    setTax(18); setDiscount(0); setNotes("");
    setBillOpen(true);
  };

  const addRow = (kind, ref) => {
    const src = kind === "service" ? services : products;
    const item = src.find((x) => x.id === ref);
    if (!item) return;
    setItemsBill([...items_bill, { name: item.name, qty: 1, price: item.price, kind, ref_id: item.id }]);
  };
  const updRow = (i, k, v) => { const c = [...items_bill]; c[i] = { ...c[i], [k]: v }; setItemsBill(c); };
  const delRow = (i) => setItemsBill(items_bill.filter((_, idx) => idx !== i));

  const subtotal = items_bill.reduce((a, b) => a + Number(b.price || 0) * Number(b.qty || 1), 0);
  const taxAmt = (subtotal * Number(tax || 0)) / 100;
  const total = subtotal + taxAmt - Number(discount || 0);

  const saveBill = async () => {
    try {
      await api.post("/invoices", {
        booking_id: activeBooking.id,
        customer_id: activeBooking.customer_id,
        items: items_bill.map((i) => ({ ...i, qty: Number(i.qty), price: Number(i.price) })),
        tax_rate: Number(tax),
        discount: Number(discount),
        notes,
      });
      toast.success("Invoice created");
      setBillOpen(false);
      await updateStatus(activeBooking.id, "completed");
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="My jobs" subtitle="Assigned bookings" />
        <EmptyState title="No jobs assigned" subtitle="New assignments will appear here." />
      </>
    );
  }

  return (
    <>
      <PageHeader title="My jobs" subtitle={`${items.length} assigned bookings`} />
      <div className="grid md:grid-cols-2 gap-5">
        {items.map((b) => (
          <div key={b.id} className="card-flat p-6" data-testid={`job-card-${b.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-mono text-brand-600">{b.code}</div>
                <h3 className="mt-1 font-heading text-xl font-semibold">{b.service_name}</h3>
                <div className="mt-1 text-sm text-ink-muted">{b.customer_name} · {b.customer_phone || "no phone"}</div>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-ink-muted"><MapPin className="w-4 h-4" /> {b.address} · {b.pincode}</div>
              <div className="flex items-center gap-2 text-ink-muted"><Clock className="w-4 h-4" /> {fmtDate(b.scheduled_at)} · {b.mode}</div>
              {b.notes && <div className="text-sm bg-secondary rounded p-2 text-ink-muted"><strong>Note:</strong> {b.notes}</div>}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Select value={b.status} onValueChange={(v) => updateStatus(b.id, v)}>
                <SelectTrigger className="w-44" data-testid={`status-select-${b.id}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
                </SelectContent>
              </Select>
              {b.status !== "completed" && b.status !== "cancelled" && (
                <Button className="btn-primary ml-auto" onClick={() => openBill(b)} data-testid={`bill-btn-${b.id}`}>
                  <Receipt className="w-4 h-4 mr-1" /> Create invoice
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={billOpen} onOpenChange={setBillOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Create invoice · {activeBooking?.code}</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            <div className="space-y-2">
              {items_bill.map((it, i) => (
                <div key={i} className="flex items-center gap-2 bg-secondary/60 rounded p-2">
                  <Input value={it.name} onChange={(e) => updRow(i, "name", e.target.value)} className="bg-white" />
                  <Input type="number" value={it.qty} onChange={(e) => updRow(i, "qty", e.target.value)} className="w-20 bg-white" />
                  <Input type="number" value={it.price} onChange={(e) => updRow(i, "price", e.target.value)} className="w-28 bg-white" />
                  <Button variant="ghost" size="sm" onClick={() => delRow(i)} className="text-red-600"><Minus className="w-4 h-4" /></Button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select onValueChange={(v) => addRow("service", v)}>
                <SelectTrigger><SelectValue placeholder="+ Add service" /></SelectTrigger>
                <SelectContent>{services.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — ₹{s.price}</SelectItem>)}</SelectContent>
              </Select>
              <Select onValueChange={(v) => addRow("product", v)}>
                <SelectTrigger><SelectValue placeholder="+ Add product" /></SelectTrigger>
                <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — ₹{p.price}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Tax %</Label><Input type="number" value={tax} onChange={(e) => setTax(e.target.value)} /></div>
              <div className="space-y-2"><Label>Discount (₹)</Label><Input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            <div className="border border-border rounded-lg p-4 bg-secondary/40">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-mono">{fmtCurrency(subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span>Tax ({tax}%)</span><span className="font-mono">{fmtCurrency(taxAmt)}</span></div>
              <div className="flex justify-between text-sm"><span>Discount</span><span className="font-mono">-{fmtCurrency(discount)}</span></div>
              <div className="flex justify-between text-lg font-bold mt-2 pt-2 border-t border-border"><span>Total</span><span className="font-mono text-brand-600">{fmtCurrency(total)}</span></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBillOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={saveBill} data-testid="bill-save-btn">Generate invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
