"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BrandMark } from "./brand-mark";
import { LoadingState } from "./state-panel";
import { useAuth } from "./auth-provider";
import { formatRole } from "@/lib/format";
import { useMockApi } from "@/lib/api";

const navigation = [
  { href: "/dashboard", label: "Pregled", icon: "dashboard" },
  { href: "/assets", label: "Oprema", icon: "assets" },
  { href: "/tickets", label: "Prijave", icon: "tickets" },
];

function NavIcon({ name }: { name: string }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    assets: <><path d="M7 4h10l3 5-3 5H7L4 9l3-5Z"/><path d="M9 14v6m6-6v6M7 20h10"/></>,
    tickets: <><path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name as keyof typeof paths]}</svg>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { session, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!session) {
      router.replace("/login");
    }
  }, [router, session]);

  if (!session) {
    return <LoadingState label="Preverjam prijavo …" />;
  }

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <BrandMark />
        <nav aria-label="Glavna navigacija">
          <span className="nav-label">DELOVNI PROSTOR</span>
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={active ? "nav-link active" : "nav-link"}>
                <span aria-hidden="true"><NavIcon name={item.icon} /></span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-profile">
          <span className="avatar" aria-hidden="true">{session.user.displayName.split(" ").map((part) => part[0]).join("")}</span>
          <span className="sidebar-profile-copy"><strong>{session.user.displayName}</strong><small>{formatRole(session.user.role)}</small></span>
          <button type="button" onClick={handleLogout} aria-label="Odjava" title="Odjava">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H5v16h5M14 8l4 4-4 4m4-4H9"/></svg>
          </button>
        </div>
      </aside>

      <div className="app-column">
        <header className="topbar">
          <div>
            <p className="mobile-brand">FieldOps</p>
            <span className="breadcrumb">{navigation.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ?? "FieldOps"}</span>
          </div>
          <div className="profile-menu">
            {useMockApi && <span className="environment-pill">Demo</span>}
            <span className="avatar" aria-hidden="true">
              {session.user.displayName
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <button className="text-button" type="button" onClick={handleLogout}>
              Odjava
            </button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
