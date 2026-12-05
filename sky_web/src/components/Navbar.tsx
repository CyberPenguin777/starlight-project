"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Inicio" },
  { href: "/mapa", label: "Mapa estelar" },
  { href: "/luna", label: "Carta lunar" },
  { href: "/espacio-3d", label: "Espacio 3D" },
  { href: "/acerca", label: "Acerca de" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 px-4 pt-4 pointer-events-none"
      style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
    >
      <nav
        aria-label="Navegación principal"
        className="liquid-glass pointer-events-auto mx-auto flex max-w-4xl items-center justify-between rounded-full px-4 py-2"
      >
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 rounded-full px-2 text-[var(--text-primary)] transition-opacity duration-150 hover:opacity-90"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-gold)] text-[var(--accent-gold-ink)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.5L14.4 9.6L21.5 12L14.4 14.4L12 21.5L9.6 14.4L2.5 12L9.6 9.6L12 2.5Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="font-display text-base font-semibold tracking-tight">
            Starlight
          </span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ href, label }) => {
            const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[rgba(232,193,103,0.16)] text-[var(--accent-gold)]"
                      : "text-[var(--text-secondary)] hover:bg-[rgba(244,246,251,0.06)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/mapa"
            className="btn-gold inline-flex text-sm"
            style={{ minHeight: "36px", padding: "0.4rem 0.95rem" }}
          >
            Crear mapa
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)] transition-colors duration-150 hover:bg-[rgba(244,246,251,0.08)]"
          >
            {mobileOpen ? (
              <X size={20} strokeWidth={1.85} />
            ) : (
              <Menu size={20} strokeWidth={1.85} />
            )}
          </button>
        </div>
      </nav>

      {mobileOpen ? (
        <div
          className="pointer-events-auto mx-auto mt-2 max-w-4xl rounded-3xl border border-[rgba(244,246,251,0.16)] p-3 shadow-2xl backdrop-blur-2xl md:hidden"
          style={{ backgroundColor: "rgba(9, 13, 27, 0.94)" }}
        >
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label }) => {
              const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center justify-center rounded-2xl px-4 py-2.5 text-center text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-[rgba(232,193,103,0.16)] text-[var(--accent-gold)]"
                        : "text-[var(--text-primary)] hover:bg-[rgba(244,246,251,0.08)]"
                    }`}
                  >
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </header>
  );
}
