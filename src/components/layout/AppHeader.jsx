"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "../../context/AppContext";
import { fmtInt, num } from "../../lib/program-utils";
import {
  BookmarkIcon,
  CompassIcon,
  MenuIcon,
  RefreshIcon,
  SearchIcon,
  UserIcon,
  XIcon,
} from "../ui/Icons";

const navItems = [
  { href: "/programlar", label: "Programlar", Icon: SearchIcon },
  { href: "/tercihler", label: "Tercihlerim", Icon: BookmarkIcon },
  { href: "/ai-danisman", label: "AI Danışman", Icon: CompassIcon },
];

export default function AppHeader() {
  const pathname = usePathname();
  const { preferences, profile } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const refresh = () => window.dispatchEvent(new Event("yok:refresh"));
  const closeMobile = () => setMobileOpen(false);
  const isActive = (path) => pathname === path;
  const userRank = num(profile.rank);

  return (
    <nav className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]">
      <div className="brand-topline" aria-hidden="true" />
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] sm:hidden"
            aria-controls="mobile-menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((current) => !current)}
          >
            <span className="sr-only">Ana menüyü aç</span>
            {mobileOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
          </button>

          <Link
            href="/programlar"
            onClick={closeMobile}
            className="flex shrink-0 items-center gap-2.5 text-[var(--text-primary)] no-underline"
          >
            <Image
              src="/logo.svg"
              alt="YÖK Tercih Asistanı"
              width={30}
              height={30}
              className="h-7.5 w-7.5 rounded-[var(--radius-sm)]"
            />
            <span className="font-display text-base font-bold tracking-[-0.02em]">
              YÖK Tercih Asistanı
            </span>
          </Link>

          <div className="ml-4 hidden items-center gap-1 sm:flex">
            {navItems.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] px-3 text-sm font-medium no-underline transition-colors duration-150 ${
                    active
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    className={active ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"}
                  />
                  <span>{label}</span>
                  {href === "/tercihler" && (
                    <span
                      className={`font-mono-num rounded-[var(--radius-xs)] px-1.5 py-0.5 text-xs font-semibold ${
                        preferences.length > 0
                          ? "border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-muted)]"
                      }`}
                    >
                      {preferences.length}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2.5 bottom-0 left-2.5 h-[2px] rounded-full bg-[var(--accent-text)]"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pathname === "/programlar" && (
            <button
              type="button"
              onClick={refresh}
              title="Verileri yenile"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]"
            >
              <span className="sr-only">Verileri yenile</span>
              <RefreshIcon />
            </button>
          )}

          <Link
            href="/profil"
            aria-current={isActive("/profil") ? "page" : undefined}
            aria-label="Aday profilim"
            className={`inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border px-3 text-sm font-medium no-underline transition-colors duration-150 ${
              isActive("/profil")
                ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            }`}
          >
            <UserIcon
              className={isActive("/profil") ? "text-[var(--accent-text)]" : "text-[var(--amber-text)]"}
            />
            {userRank ? (
              <span className="font-mono-num text-xs font-medium text-[var(--text-primary)]">
                <span className="text-[var(--amber-text)]">{profile.scoreType}</span> ·{" "}
                {fmtInt(userRank)}
              </span>
            ) : (
              <span className="hidden md:inline">Profilim</span>
            )}
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-menu"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-3 sm:hidden"
        >
          <div className="flex flex-col gap-1">
            {[
              ...navItems,
              { href: "/profil", label: "Aday profilim", Icon: UserIcon },
            ].map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={closeMobile}
                  className={`flex h-10 items-center justify-between rounded-[var(--radius-md)] px-3 text-sm font-medium no-underline transition-colors duration-150 ${
                    active
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={active ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"}
                    />
                    {label}
                  </span>
                  {href === "/tercihler" && (
                    <span className="font-mono-num text-xs font-semibold text-[var(--accent-text)]">
                      {preferences.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
