import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell } from "./Login";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await register(form);
    setLoading(false);
    if (!res.ok) { setError(res.error); toast.error(res.error); return; }
    toast.success("Account created!");
    navigate(`/${res.user.role}`, { replace: true });
  };

  const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <AuthShell title="Create your account" subtitle="Book services, track repairs, and more">
      <form onSubmit={onSubmit} className="space-y-5" data-testid="register-form">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" required value={form.name} onChange={upd("name")} placeholder="Your name" data-testid="register-name-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={form.email} onChange={upd("email")} placeholder="you@example.com" data-testid="register-email-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input id="phone" value={form.phone} onChange={upd("phone")} placeholder="+91 98xxxxxxxx" data-testid="register-phone-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" required minLength={6} value={form.password} onChange={upd("password")} placeholder="At least 6 characters" data-testid="register-password-input" />
        </div>
        {error && <div className="text-sm text-red-600" data-testid="register-error">{error}</div>}
        <Button type="submit" className="w-full btn-primary h-11" disabled={loading} data-testid="register-submit-button">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create account"}
        </Button>
        <p className="text-sm text-ink-muted text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline" data-testid="register-login-link">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
