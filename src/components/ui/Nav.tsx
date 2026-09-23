"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgress } from "@/lib/progress";
import { totalLessons } from "@/content/curriculum";

const links = [
  { href: "/learn", label: "Curriculum" },
  { href: "/lab/corner", label: "Corner Lab" },
  { href: "/lab/engine", label: "Engine Lab" },
  { href: "/nurburgring", label: "Nürburgring" },
  { href: "/telemetry", label: "Telemetry" },
];

export function Nav() {
  const pathname = usePathname();
  const progress = useProgress();
  const done = Object.keys(progress.completed).length;
  const pct = Math.round((done / totalLessons) * 100);

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-bg/70 border-b border-line">
      <div className="mx-auto max-w-6xl px-5 h-14 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 group">
          <span className="inline-block w-2.5 h-5 bg-accent skew-x-[-18deg] group-hover:skew-x-[-8deg] transition-transform" />
          <span className="display text-lg font-semibold tracking-wider">Late Apex</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                  active
                    ? "text-fg bg-white/8"
                    : "text-fg-muted hover:text-fg hover:bg-white/5"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-fg-muted">
            <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span>
              {done}/{totalLessons} lessons
            </span>
          </div>
        </div>
      </div>
      {/* mobile nav */}
      <nav className="md:hidden flex gap-1 px-3 pb-2 overflow-x-auto">
        {links.map((l) => {
          const active = pathname === l.href || pathname.startsWith(l.href + "/");
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-1 rounded-md text-xs whitespace-nowrap ${
                active ? "text-fg bg-white/8" : "text-fg-muted"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
