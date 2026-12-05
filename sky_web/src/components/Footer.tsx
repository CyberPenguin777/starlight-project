import Link from "next/link";
import { Github, Instagram } from "lucide-react";
import { TikTokIcon } from "./TikTokIcon";

const SOCIALS = [
  {
    href: "https://github.com/CyberPenguin777/",
    label: "GitHub",
    handle: "@CyberPenguin777",
    icon: Github,
  },
  {
    href: "https://www.instagram.com/cyberpenguin777/",
    label: "Instagram",
    handle: "@cyberpenguin777",
    icon: Instagram,
  },
  {
    href: "https://www.tiktok.com/@cyber_penguin777",
    label: "TikTok",
    handle: "@cyber_penguin777",
    icon: TikTokIcon,
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-void)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <p className="text-xs text-[var(--text-muted)]">
          &copy; 2026 Starlight by CyberPenguin
        </p>

        <div className="flex items-center gap-2">
          {SOCIALS.map(({ href, label, handle, icon: Icon }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label} de CyberPenguin (${handle})`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
            >
              <Icon size={16} strokeWidth={1.85} aria-hidden="true" />
            </a>
          ))}

          <Link
            href="/acerca"
            className="ml-2 text-xs text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--accent-gold)]"
          >
            Acerca de
          </Link>
        </div>
      </div>
    </footer>
  );
}
