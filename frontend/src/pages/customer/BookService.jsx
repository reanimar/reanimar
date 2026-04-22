import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, fmtCurrency } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Loader2, CheckCircle2, MapPin } from "lucide-react";

export default function BookService() {
  const [services, setServices] = useState([]);
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    service_id: params.get("service") || "",
    scheduled_at: "",
    mode: "doorstep",
    address: "",
    pincode: "",
    notes: "",
  });
  const [checking, setChecking] = useState(false);
  const [pinInfo, setPinInfo] = useState(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { (async () => { const { data } = await api.get("/services"); setServices(data || []); })(); }, []);

  const selected = services.find((s) => s.id === form.service_id);

  const checkPin = async (code) => {
    if (!code || code.length < 4) { setPinInfo(null); return; }
    setChecking(true);
    try {
      const { data } = await api.get(`/pincodes/check/${code}`);
      setPinInfo(data);
    } finally { setChecking(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, scheduled_at: new Date(form.scheduled_at).toISOString() };
      const { data } = await api.post("/bookings", body);
      toast.success("Booking confirmed · " + data.code);
      navigate("/customer/bookings");
    } catch (err) { toast.error(formatApiErrorDetail(err.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Book a service" subtitle="Pick your service and slot" />
      <form onSubmit={submit} className="grid lg:grid-cols-3 gap-5">
        <SectionCard className="lg:col-span-2">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Service</Label>
              <Select value={form.service_id} onValueChange={(v) => setForm({ ...form, service_id: v })} required>
                <SelectTrigger data-testid="book-service-select"><SelectValue placeholder="Select a service" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — ₹{s.price}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Service mode</Label>
              <RadioGroup value={form.mode} onValueChange={(v) => setForm({ ...form, mode: v })} className="grid grid-cols-2 gap-3">
                {[{ v: "doorstep", t: "Doorstep", d: "Technician visits you" }, { v: "store", t: "Store visit", d: "You visit the center" }].map((o) => (
                  <label key={o.v} className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition ${form.mode === o.v ? "border-brand-500 bg-brand-50" : "border-border hover:border-brand-300"}`} data-testid={`mode-${o.v}`}>
                    <RadioGroupItem value={o.v} className="mt-0.5" />
                    <div><div className="font-medium">{o.t}</div><div className="text-xs text-ink-muted">{o.d}</div></div>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Pincode</Label>
                <Input value={form.pincode} onChange={(e) => { setForm({ ...form, pincode: e.target.value }); checkPin(e.target.value); }} required data-testid="book-pincode-input" />
                {checking && <div className="text-xs text-ink-muted">Checking...</div>}
                {pinInfo && (pinInfo.serviceable ? (
                  <div className="text-xs text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Serviceable · {pinInfo.pincode.city}</div>
                ) : (<div className="text-xs text-amber-600">Not listed — admin review may be needed.</div>))}
              </div>
              <div className="space-y-2">
                <Label>Date & time</Label>
                <Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} required data-testid="book-datetime-input" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required placeholder="Full address" data-testid="book-address-input" />
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything we should know about your device" />
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Summary">
          {selected ? (
            <div className="space-y-3">
              <div className="font-heading text-xl font-semibold">{selected.name}</div>
              <p className="text-sm text-ink-muted">{selected.description}</p>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-sm">Estimated price</span>
                <span className="font-mono font-bold text-brand-600">{fmtCurrency(selected.price)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Estimated time</span>
                <span className="font-mono">~{selected.est_time_minutes} min</span>
              </div>
              <Button type="submit" className="btn-primary w-full h-11 mt-2" disabled={saving} data-testid="book-submit-btn">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm booking"}
              </Button>
              <p className="text-xs text-ink-muted flex items-center gap-1"><MapPin className="w-3 h-3" /> Nearest center auto-assigned.</p>
            </div>
          ) : (
            <div className="text-sm text-ink-muted">Pick a service to see the summary.</div>
          )}
        </SectionCard>
      </form>
    </>
  );
}
