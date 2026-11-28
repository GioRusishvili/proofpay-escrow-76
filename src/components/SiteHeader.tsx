import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import logo from "@/assets/zust-logo.png.asset.json";
import { balancesQuery } from "@/lib/queries";

const nav = [
  { to: "/", label: "Home" },
  { to: "/docs", label: "Docs" },
  { to: "/history", label: "History" },
] as const;

export function SiteHeader() {
  const balances = useQuery({ ...balancesQuery, refetchOnMount: "always" });
  const client = balances.data?.client;

  return (
    <header className="sticky top-0 z-20 border-b border-cyan/30 bg-obsidian/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="shrink-0 rounded-lg bg-alabaster px-3 py-1.5">
          <img src={logo.url} alt="ZustAI" className="h-7 w-auto" />
        </Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full gap-1 font-mono text-sm uppercase tracking-widest sm:order-none sm:w-auto">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="border-b-2 border-transparent px-3 py-2 text-steel transition-colors hover:text-alabaster"
              activeProps={{ className: "!border-cyan !text-cyan" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-xs sm:ml-0">
          <span className="rounded-full border border-mint/40 bg-mint/10 px-2.5 py-1 font-mono uppercase tracking-wide text-mint">
            Solana Devnet
          </span>
          {client ? (
            <a
              href={client.link}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-steel/20 px-2.5 py-1 font-mono text-alabaster hover:border-cyan/50 hover:text-cyan"
              title={client.address}
            >
              Client {client.sol == null ? "Unavailable" : `${client.sol.toFixed(4)} SOL`}
              <ExternalLink className="size-3" />
            </a>
          ) : (
            <span className="px-2 py-1 font-mono text-steel">
              {balances.isLoading ? "Balance…" : balances.isError ? "Backend offline" : "Unavailable"}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
