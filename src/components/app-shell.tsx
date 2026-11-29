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
  { href: "/dashboard", label: "Pregled", icon: "⌂" },
  { href: "/assets", label: "Oprema", icon: "◇" },
  { href: "/tickets", label: "Prijave", icon: "≡" },
];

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
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        {useMockApi && <div className="sidebar-note">
          <span className="dot dot-live" />
          <div>
            <strong>Demo okolje</strong>
            <small>Mock podatki po OpenAPI</small>
          </div>
        </div>}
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
