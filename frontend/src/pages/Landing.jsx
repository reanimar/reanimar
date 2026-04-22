import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, MapPin, Clock, Star, CheckCircle2, Menu, Zap, Wrench, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const SERVICE_IMG = "https://images.pexels.com/photos/6755075/pexels-photo-6755075.jpeg";
const TECH_IMG = "https://images.pexels.com/photos/6754846/pexels-photo-6754846.jpeg";
const AVATAR = "https://images.unsplash.com/photo-1585240975858-7264fd020798";

export default function Landing() {
  const { user } = useAuth();
  const dashLink = user && user.role ? `/${user.role}` : "/login";

  return (
    <div className="min-h-screen bg-white text-ink">
      {/* Header */}
      <header className="glass-header sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <Link to="/" data-testid="nav-logo" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-brand-500 grid place-items-center text-white font-heading font-bold">R</div>
            <span className="font-heading text-xl font-bold tracking-tight">REANIMAR</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-ink-muted">
            <a href="#services" className="hover:text-ink transition">Services</a>
            <a href="#how" className="hover:text-ink transition">How it works</a>
            <a href="#why" className="hover:text-ink transition">Why us</a>
            <a href="#contact" className="hover:text-ink transition">Contact</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to={dashLink} data-testid="nav-dashboard">
                <Button className="btn-primary">Go to dashboard<ArrowRight className="ml-2 w-4 h-4" /></Button>
              </Link>
            ) : (
              <>
                <Link to="/login" data-testid="nav-login" className="text-sm font-medium text-ink hover:text-brand-600 hidden sm:inline">Sign in</Link>
                <Link to="/register" data-testid="nav-register">
                  <Button className="btn-primary">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-grid-bg">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16 md:py-28 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 animate-fade-up">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-600 bg-brand-50 border border-brand-100 px-3 py-1.5 rounded-full">
              <Zap className="w-3.5 h-3.5" /> Doorstep mobile repair
            </span>
            <h1 className="mt-6 font-heading text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.02]">
              Your device, <br />
              <span className="text-brand-500">reanimated</span> at your door.
            </h1>
            <p className="mt-6 text-lg text-ink-muted max-w-xl leading-relaxed">
              Book certified technicians for mobile repairs, diagnostics and accessories —
              with real-time tracking, transparent pricing, and instant invoices.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" data-testid="hero-cta-primary">
                <Button className="btn-primary h-12 px-6 text-[15px]">
                  Book a service <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <a href="#services" data-testid="hero-cta-secondary">
                <Button variant="outline" className="h-12 px-6 text-[15px] border-border hover:bg-secondary">
                  Explore services
                </Button>
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-muted">
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> 90-day warranty</div>
              <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-brand-500" /> Same-day service</div>
              <div className="flex items-center gap-2"><Star className="w-4 h-4 text-brand-500" /> 4.9 avg rating</div>
            </div>
          </div>

          <div className="lg:col-span-5 relative animate-fade-up delay-2">
            <div className="relative rounded-2xl overflow-hidden border border-border">
              <img src={SERVICE_IMG} alt="Mobile repair" className="w-full h-[480px] object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur rounded-xl p-4 border border-white/60">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-500 grid place-items-center text-white font-heading font-bold">RJ</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">Rajesh is on the way</div>
                    <div className="text-xs text-ink-muted">Arriving in 12 min · Screen replacement</div>
                  </div>
                  <div className="text-xs font-mono text-brand-600 bg-brand-50 px-2 py-1 rounded">#RN-042</div>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-4 hidden md:block">
              <div className="card-flat p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 grid place-items-center">
                  <CheckCircle2 className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <div className="text-xs text-ink-muted">Today's completed</div>
                  <div className="font-heading text-xl font-bold">₹28,450</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-20 md:py-28 bg-[#F8F9FA] border-t border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">What we fix</span>
            <h2 className="mt-3 font-heading text-4xl md:text-5xl font-semibold tracking-tight">
              Full-stack mobile care, at home.
            </h2>
            <p className="mt-4 text-ink-muted text-lg">
              From cracked displays to water damage — our technicians carry genuine parts and fix on the spot.
            </p>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { title: "Screen replacement", desc: "Genuine OLED/LCD for all flagship models.", price: "from ₹1,499" },
              { title: "Battery replacement", desc: "Certified cells with 1-year warranty.", price: "from ₹899" },
              { title: "Water damage", desc: "Ultrasonic cleanup and component-level repair.", price: "from ₹1,299" },
              { title: "Charging port", desc: "Type-C, Lightning, micro-USB — all fixed.", price: "from ₹699" },
              { title: "Camera & speaker", desc: "Front/rear modules replaced with OEM parts.", price: "from ₹999" },
              { title: "Software & diagnostics", desc: "Bootloop, IMEI, data recovery, unlocking.", price: "from ₹499" },
            ].map((s, i) => (
              <div key={i} data-testid={`service-card-${i}`} className="card-flat p-6 group">
                <div className="w-10 h-10 rounded-lg bg-brand-50 grid place-items-center mb-4 group-hover:bg-brand-500 transition">
                  <Wrench className="w-5 h-5 text-brand-500 group-hover:text-white transition" />
                </div>
                <h3 className="font-heading text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{s.desc}</p>
                <div className="mt-4 text-sm font-mono text-brand-600">{s.price}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">How it works</span>
              <h2 className="mt-3 font-heading text-4xl md:text-5xl font-semibold tracking-tight">
                Three taps. One working phone.
              </h2>
              <p className="mt-4 text-ink-muted text-lg">
                Our system auto-assigns the nearest service center and available technician based on your pincode.
              </p>
              <div className="mt-8">
                <img src={TECH_IMG} alt="Technician" className="rounded-xl border border-border w-full max-h-80 object-cover" />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              {[
                { n: "01", title: "Book a service", desc: "Pick a service, slot, and address. We detect your pincode automatically." },
                { n: "02", title: "Technician assigned", desc: "Smart engine picks the closest center + least-busy technician in seconds." },
                { n: "03", title: "Track & repair", desc: "Follow status from assigned → on the way → reached → completed, live." },
                { n: "04", title: "Pay & rate", desc: "Auto-generated PDF invoice in your inbox. Rate the experience." },
              ].map((st, i) => (
                <div key={i} data-testid={`how-step-${i}`} className="card-flat p-6 flex gap-5">
                  <div className="font-heading text-3xl font-bold text-brand-500 tabular-nums">{st.n}</div>
                  <div>
                    <h3 className="font-heading text-xl font-semibold">{st.title}</h3>
                    <p className="mt-1 text-ink-muted">{st.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section id="why" className="py-20 md:py-28 bg-ink text-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">Why REANIMAR</span>
              <h2 className="mt-3 font-heading text-4xl md:text-5xl font-semibold tracking-tight max-w-2xl">
                Built for scale. Tuned for speed.
              </h2>
            </div>
            <p className="text-white/60 max-w-md">
              We operate across multiple cities with a unified backend — bookings, routing, billing and insights in one place.
            </p>
          </div>
          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { k: "120+", v: "Service centers" },
              { k: "900+", v: "Certified technicians" },
              { k: "48k", v: "Devices repaired" },
              { k: "4.9/5", v: "Customer rating" },
            ].map((m, i) => (
              <div key={i} className="border border-white/10 rounded-xl p-6 bg-white/[0.03]">
                <div className="font-heading text-4xl font-bold text-brand-300 tabular-nums">{m.k}</div>
                <div className="mt-2 text-sm text-white/70">{m.v}</div>
              </div>
            ))}
          </div>

          <div className="mt-14 grid md:grid-cols-3 gap-5">
            {[
              { icon: MapPin, t: "Pincode-smart routing", d: "Auto-match nearest center from your area." },
              { icon: Users, t: "Workload-balanced assign", d: "Technicians get evenly distributed jobs." },
              { icon: ShieldCheck, t: "End-to-end audit", d: "Every status change, payment and invoice logged." },
            ].map((f, i) => {
              const I = f.icon;
              return (
                <div key={i} className="border border-white/10 rounded-xl p-6 bg-white/[0.03]">
                  <I className="w-6 h-6 text-brand-300" />
                  <h3 className="mt-4 font-heading text-xl font-semibold">{f.t}</h3>
                  <p className="mt-2 text-sm text-white/70">{f.d}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonial */}
      <section className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <img src={AVATAR} alt="customer" className="w-14 h-14 rounded-full mx-auto object-cover border border-border" />
          <p className="mt-6 font-heading text-2xl md:text-3xl font-medium tracking-tight leading-snug">
            "Booked a screen replacement at 10am, got it back fixed at 1pm without leaving my desk.
            The status tracker and the invoice in my inbox was a delightful touch."
          </p>
          <div className="mt-4 text-sm text-ink-muted">Neha Verma · Bengaluru</div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="pb-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-10 md:p-16 text-white relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h3 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight max-w-xl">
                  Ready to reanimate your device?
                </h3>
                <p className="mt-3 text-white/80 max-w-md">Book in under a minute. We'll take it from there.</p>
              </div>
              <Link to="/register" data-testid="cta-footer">
                <Button className="bg-white text-brand-600 hover:bg-brand-50 h-12 px-8 font-semibold">
                  Get started <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="absolute inset-0 dot-bg opacity-10" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 text-sm text-ink-muted">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-brand-500 grid place-items-center text-white text-xs font-bold">R</div>
            <span className="font-heading font-bold text-ink">REANIMAR</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-ink">Privacy</a>
            <a href="#" className="hover:text-ink">Terms</a>
            <a href="mailto:hello@reanimar.com" className="hover:text-ink">hello@reanimar.com</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
