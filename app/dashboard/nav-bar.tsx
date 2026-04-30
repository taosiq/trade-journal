"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "DASHBOARD" },
  { href: "/dashboard/charts", label: "CHARTS" },
  { href: "/dashboard/new-trade", label: "NEW TRADE" },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-border/50 bg-black/40">
      <div className="max-w-7xl mx-auto px-6 flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-5 py-3 ticker-tape relative transition ${
                isActive
                  ? "text-gold"
                  : "text-foreground/40 hover:text-foreground/70"
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-px bg-gold" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
