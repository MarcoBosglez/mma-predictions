"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageButton } from "@/components/chrome/language-button";
import { Logo } from "@/components/chrome/logo";
import { useLocale } from "@/components/providers/locale-provider";
import { withoutLocale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { t } = useLocale();
  const pathname = withoutLocale(usePathname());

  const items = [
    { href: "/", label: t.nav.nextCard },
    { href: "/past", label: t.nav.past },
    { href: "/search", label: t.nav.search },
    { href: "/about", label: t.nav.about },
  ];

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 pt-[22px]">
      <Link href="/" aria-label={t.logo.home} className="min-w-0 flex-1 rounded-panel wide:flex-none">
        <Logo />
      </Link>

      <nav
        aria-label={t.nav.label}
        className="glass order-last flex w-full justify-between gap-1 rounded-pill p-[5px] wide:order-none wide:w-auto"
      >
        {items.map(({ href, label }) => {
          // An event's page belongs to Past cards.
          const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? (pathname === href ? "page" : "true") : undefined}
              className={cn(
                "ui-label grow rounded-pill px-2.5 py-2 text-center text-[13px] leading-tight transition-colors desk:px-[15px] desk:text-sm wide:grow-0",
                active ? "bg-accent text-accent-ink shadow-[0_6px_18px_rgba(61,220,151,.22)]" : "hover:bg-panel2",
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      <LanguageButton />
    </header>
  );
}
