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
    dashboard: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" /><path d="M9 21v-7h6v7" /></>,
    assets: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10M8 7h2" /></>,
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
      </aside>

      <div className="app-column">
        <header className="topbar">
          <div>
            <p className="mobile-brand">FieldOps</p>
            {useMockApi && <span className="environment-pill">Demo okolje</span>}
          </div>
          <div className="profile-menu">
            <span className="avatar" aria-hidden="true">
              {session.user.displayName
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <span className="profile-copy">
              <strong>{session.user.displayName}</strong>
              <small>{formatRole(session.user.role)}</small>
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
