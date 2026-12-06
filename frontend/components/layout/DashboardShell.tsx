"use client";

import {
  ClipboardList,
  BarChart3,
  Factory,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  PackageOpen,
  PlusCircle,
  Recycle,
  Route as RouteIcon,
  ScrollText,
  Search,
  Settings,
  Store,
  Truck,
  UserCog,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { NotificationBell } from "@/components/layout/NotificationBell";
import { ROLE_LABEL } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import type { UserRole } from "@/types";

const ICONS = {
  dashboard: LayoutDashboard,
  requests: ClipboardList,
  vehicles: Truck,
  drivers: Users,
  facilities: Factory,
  users: UserCog,
  routes: RouteIcon,
  reports: FileText,
  analytics: BarChart3,
  audit: ScrollText,
  distributors: Store,
  new: PlusCircle,
  route: Map,
  history: History,
  incoming: PackageOpen,
  processing: Recycle,
  profile: UserCircle,
  settings: Settings,
};

type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

const NAV: Record<UserRole, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", icon: "dashboard" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/requests", label: "Requests", icon: "requests" },
    { href: "/admin/drivers", label: "Drivers", icon: "drivers" },
    { href: "/admin/vehicles", label: "Vehicles", icon: "vehicles" },
    { href: "/admin/facilities", label: "Facilities", icon: "facilities" },
    { href: "/admin/routes", label: "Routes", icon: "routes" },
    { href: "/admin/analytics", label: "Analytics", icon: "analytics" },
    { href: "/admin/reports", label: "Reports", icon: "reports" },
    { href: "/admin/audit", label: "Audit", icon: "audit" },
    { href: "/admin/distributors", label: "Distributors", icon: "distributors" },
  ],
  distributor: [
    { href: "/distributor", label: "Dashboard", icon: "dashboard" },
    { href: "/distributor/new", label: "New Request", icon: "new" },
    { href: "/distributor/requests", label: "Track Waste", icon: "requests" },
    { href: "/distributor/profile", label: "Settings", icon: "settings" },
  ],
  driver: [
    { href: "/driver", label: "Dashboard", icon: "dashboard" },
    { href: "/driver/assigned", label: "Assigned", icon: "requests" },
    { href: "/driver/route", label: "My Route", icon: "route" },
    { href: "/driver/history", label: "History", icon: "history" },
    { href: "/driver/profile", label: "Settings", icon: "settings" },
  ],
  facility_operator: [
    { href: "/operator", label: "Dashboard", icon: "dashboard" },
    { href: "/operator/incoming", label: "Incoming", icon: "incoming" },
    { href: "/operator/processing", label: "Processing", icon: "processing" },
    { href: "/operator/profile", label: "Settings", icon: "settings" },
  ],
};

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
        </svg>
      </span>
      <span className={cn("text-lg font-bold", light ? "text-white" : "text-ink")}>
        Smart<span className="text-primary">Veg</span>
      </span>
    </Link>
  );
}

function NavLinks({ role, onNavigate }: { role: UserRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV[role].map((item) => {
        const Icon = ICONS[item.icon];
        const active =
          pathname === item.href || (item.href !== `/${role}` && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn("sidebar-link", active && "sidebar-link-active")}
          >
            <Icon className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const profileLink =
    user.role === "admin"
      ? "/admin/profile"
      : user.role === "distributor"
        ? "/distributor/profile"
        : user.role === "driver"
          ? "/driver/profile"
          : "/operator/profile";

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Desktop sidebar */}
      <aside className="sidebar hidden w-60 flex-col px-3 py-5 lg:flex">
        <div className="mb-8 px-2">
          <Logo light />
        </div>
        <NavLinks role={user.role} />
        <div className="mt-4 rounded-2xl bg-white/10 p-3">
          <Link href={profileLink} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary-dark">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-green-200">{ROLE_LABEL[user.role]}</p>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-green-200 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="sidebar relative flex h-full w-64 flex-col px-3 py-5">
            <div className="mb-8 flex items-center justify-between px-2">
              <Logo light />
              <button onClick={() => setMobileOpen(false)} className="text-green-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks role={user.role} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-4 rounded-2xl bg-white/10 p-3">
              <Link href={profileLink} className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary-dark">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-green-200">{ROLE_LABEL[user.role]}</p>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-green-200 hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-muted hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 sm:flex sm:w-72">
              <Search className="h-4 w-4 text-muted" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link href={profileLink} className="flex items-center gap-2 rounded-xl p-1 hover:bg-slate-100">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary-dark">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
