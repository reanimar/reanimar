import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Calendar, Users, Building2, Map, Wrench,
  Package, Receipt, Star, BarChart3, LogOut, Menu, X, UserCog, ListChecks, FileText, Home
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";

const NAV = {
  admin: [
    { to: "/admin", icon: LayoutDashboard, label: "Overview", end: true },
    { to: "/admin/bookings", icon: Calendar, label: "Bookings" },
    { to: "/admin/service-centers", icon: Building2, label: "Service Centers" },
    { to: "/admin/pincodes", icon: Map, label: "Pincodes" },
    { to: "/admin/services", icon: Wrench, label: "Services" },
    { to: "/admin/products", icon: Package, label: "Products" },
    { to: "/admin/staff", icon: UserCog, label: "Staff" },
    { to: "/admin/customers", icon: Users, label: "Customers" },
    { to: "/admin/invoices", icon: Receipt, label: "Invoices" },
    { to: "/admin/feedback", icon: Star, label: "Feedback" },
    { to: "/admin/analytics", icon: BarChart3, label: "Analytics" },
  ],
  staff: [
    { to: "/staff", icon: ListChecks, label: "My Jobs", end: true },
    { to: "/staff/invoices", icon: Receipt, label: "Invoices" },
  ],
  customer: [
    { to: "/customer", icon: Home, label: "Dashboard", end: true },
    { to: "/customer/services", icon: Wrench, label: "Services" },
    { to: "/customer/book", icon: Calendar, label: "Book Service" },
    { to: "/customer/bookings", icon: ListChecks, label: "My Bookings" },
    { to: "/customer/invoices", icon: FileText, label: "Invoices" },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;
  const items = NAV[user.role] || [];

  const doLogout = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-border transform transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-border">
          <Link to="/" className="flex items-center gap-2" data-testid="sidebar-logo">
            <div className="w-7 h-7 rounded bg-brand-500 grid place-items-center text-white font-heading font-bold text-sm">R</div>
            <span className="font-heading font-bold text-lg tracking-tight">REANIMAR</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="p-3 space-y-1">
          <div className="px-3 py-2 text-[11px] uppercase tracking-[0.18em] font-semibold text-ink-muted">
            {user.role} panel
          </div>
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                data-testid={`nav-${it.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-muted hover:bg-secondary hover:text-ink"
                  }`
                }
                onClick={() => setOpen(false)}
              >
                <Icon className="w-4 h-4" strokeWidth={1.7} />
                {it.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="lg:pl-64">
        <header className="glass-header sticky top-0 z-20 h-16 flex items-center px-4 lg:px-8">
          <button className="lg:hidden mr-3" onClick={() => setOpen(true)} data-testid="sidebar-open-btn">
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <div className="text-xs text-ink-muted capitalize">{user.role} dashboard</div>
            <div className="font-heading font-semibold text-ink -mt-0.5">Welcome, {user.name}</div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-secondary transition" data-testid="user-menu-trigger">
                <div className="w-8 h-8 rounded-full bg-brand-500 text-white grid place-items-center text-sm font-semibold">
                  {user.name?.[0]?.toUpperCase()}
                </div>
                <span className="text-sm font-medium hidden sm:inline">{user.email}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="font-semibold">{user.name}</div>
                <div className="text-xs font-normal text-ink-muted">{user.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/")} data-testid="menu-home">
                <Home className="w-4 h-4 mr-2" /> Home
              </DropdownMenuItem>
              <DropdownMenuItem onClick={doLogout} data-testid="menu-logout" className="text-red-600 focus:text-red-600">
                <LogOut className="w-4 h-4 mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-8 gap-4">
      <div>
        <h1 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-muted">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
