import { Link } from "@tanstack/react-router";
import logo from "@/assets/zust-logo.png.asset.json";

const nav = [
  { to: "/", label: "Home" },
  { to: "/docs", label: "Docs" },
  { to: "/history", label: "History" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-cyan/30 bg-obsidian/90 backdrop-blur-sm sticky top-0 z-10">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="shrink-0 rounded-lg bg-alabaster px-3 py-1.5">
          <img src={logo.url} alt="ZustAI" className="h-7 w-auto" />
        </Link>
        <nav className="flex gap-1 font-mono text-sm uppercase tracking-widest">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
              className="border-b-2 border-transparent px-3 py-2 text-steel transition-colors hover:text-alabaster"
              activeProps={{ className: "!border-cyan !text-cyan" }}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
