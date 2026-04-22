import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) { setError(res.error); toast.error(res.error); return; }
    toast.success("Welcome back!");
    const to = location.state?.from || `/${res.user.role}`;
    navigate(to, { replace: true });
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your bookings">
      <form onSubmit={onSubmit} className="space-y-5" data-testid="login-form">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                 placeholder="you@example.com" data-testid="login-email-input" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-xs text-brand-600 hover:underline" data-testid="login-forgot-link">
              Forgot?
            </Link>
          </div>
          <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                 placeholder="••••••••" data-testid="login-password-input" />
        </div>
        {error && <div className="text-sm text-red-600" data-testid="login-error">{error}</div>}
        <Button type="submit" className="w-full btn-primary h-11" disabled={loading} data-testid="login-submit-button">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sign in"}
        </Button>
        <p className="text-sm text-ink-muted text-center">
          New to REANIMAR?{" "}
          <Link to="/register" className="text-brand-600 font-semibold hover:underline" data-testid="login-register-link">
            Create account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex bg-white">
      <div className="hidden lg:flex lg:w-1/2 bg-ink relative overflow-hidden">
        <div className="absolute inset-0 dot-bg opacity-20" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <Link to="/" className="flex items-center gap-2" data-testid="auth-logo">
            <div className="w-8 h-8 rounded bg-brand-500 grid place-items-center font-heading font-bold">R</div>
            <span className="font-heading text-xl font-bold tracking-tight">REANIMAR</span>
          </Link>
          <div>
            <h2 className="font-heading text-4xl font-semibold tracking-tight max-w-md">
              The unified platform for mobile service operations.
            </h2>
            <p className="mt-4 text-white/70 max-w-md">
              Manage bookings, assign technicians, generate invoices and track revenue — everything in one place.
            </p>
            <div className="mt-10 grid grid-cols-3 gap-4">
              {[{ k: "120+", v: "Centers" }, { k: "900+", v: "Technicians" }, { k: "4.9", v: "Avg rating" }].map((m, i) => (
                <div key={i} className="border border-white/10 rounded-lg p-4 bg-white/[0.03]">
                  <div className="font-heading text-2xl font-bold text-brand-300">{m.k}</div>
                  <div className="text-xs text-white/60">{m.v}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-xs text-white/40">© {new Date().getFullYear()} REANIMAR Systems</div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <Link to="/" className="lg:hidden flex items-center gap-2 mb-8">
              <div className="w-7 h-7 rounded bg-brand-500 grid place-items-center text-white font-heading font-bold">R</div>
              <span className="font-heading text-lg font-bold">REANIMAR</span>
            </Link>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-ink-muted">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
