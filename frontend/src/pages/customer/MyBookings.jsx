import React, { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SectionCard, EmptyState, StatusBadge, fmtDate } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Star, MapPin, Clock, MessageSquare } from "lucide-react";
import { toast } from "sonner";

const STEPS = [
  { k: "pending", label: "Booked" },
  { k: "assigned", label: "Technician assigned" },
  { k: "on_the_way", label: "On the way" },
  { k: "reached", label: "Reached" },
  { k: "in_progress", label: "In progress" },
  { k: "completed", label: "Completed" },
];

export default function MyBookings() {
  const [items, setItems] = useState([]);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = async () => {
    const [b, f] = await Promise.all([api.get("/bookings"), api.get("/feedback")]);
    setItems(b.data || []);
    const map = {}; (f.data || []).forEach((x) => { map[x.booking_id] = x; });
    setFeedbackMap(map);
  };
  useEffect(() => { load(); }, []);

  const openFeedback = (b) => { setCurrent(b); setRating(5); setComment(""); setOpen(true); };
  const submit = async () => {
    try {
      await api.post("/feedback", { booking_id: current.id, rating, comment });
      toast.success("Thanks for your feedback!");
      setOpen(false);
      await load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const stepIdx = (status) => {
    const i = STEPS.findIndex((s) => s.k === status);
    return i < 0 ? 0 : i;
  };

  return (
    <>
      <PageHeader title="My bookings" subtitle="Live tracking and history" />
      {items.length === 0 ? <EmptyState title="No bookings" subtitle="Book your first service to get started." /> : (
        <div className="space-y-4">
          {items.map((b) => {
            const idx = stepIdx(b.status);
            return (
              <div key={b.id} className="card-flat p-6" data-testid={`booking-card-${b.id}`}>
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-brand-600">{b.code}</div>
                    <h3 className="mt-1 font-heading text-xl font-semibold">{b.service_name}</h3>
                    <div className="mt-2 space-y-1 text-sm text-ink-muted">
                      <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> {fmtDate(b.scheduled_at)} · {b.mode}</div>
                      <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> {b.address} · {b.pincode}</div>
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                {b.status !== "cancelled" && (
                  <div className="mt-5">
                    <div className="flex items-center gap-2">
                      {STEPS.map((s, i) => (
                        <React.Fragment key={s.k}>
                          <div className="flex flex-col items-center min-w-[60px]">
                            <div className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold transition ${
                              i <= idx ? "bg-brand-500 text-white" : "bg-secondary text-ink-muted"
                            }`}>{i + 1}</div>
                            <div className="text-[10px] text-ink-muted mt-1 text-center">{s.label}</div>
                          </div>
                          {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${i < idx ? "bg-brand-500" : "bg-border"}`} />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                {b.status === "completed" && !feedbackMap[b.id] && (
                  <div className="mt-4">
                    <Button variant="outline" onClick={() => openFeedback(b)} data-testid={`feedback-btn-${b.id}`}>
                      <MessageSquare className="w-4 h-4 mr-1" /> Rate & review
                    </Button>
                  </div>
                )}
                {feedbackMap[b.id] && (
                  <div className="mt-4 p-3 bg-brand-50 rounded-lg flex items-center gap-2 text-sm text-brand-900">
                    <div className="flex text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-4 h-4" fill={i < feedbackMap[b.id].rating ? "currentColor" : "none"} />
                      ))}
                    </div>
                    <span className="font-medium">You rated this service</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Rate your service</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} data-testid={`star-${n}`}>
                  <Star className={`w-9 h-9 ${n <= rating ? "text-amber-400" : "text-slate-200"}`} fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <Textarea placeholder="Tell us how it went (optional)" value={comment} onChange={(e) => setComment(e.target.value)} data-testid="feedback-comment" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="btn-primary" onClick={submit} data-testid="feedback-submit">Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
