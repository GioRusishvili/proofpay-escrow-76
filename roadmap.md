# ZustAI backend update

- [x] Replace the old API client and configuration with the new typed endpoints and transaction-safe errors.
- [x] Add live Devnet/client balances and worker balances.
- [x] Rebuild Home for agents, auto-block, single runs, batch runs, telemetry, and proof verification.
- [x] Rebuild History from on-chain rows with reputation cards and proof verification.
- [x] Update Docs and route metadata for the new escrow behavior.
- [x] Add focused rule tests and verify the app in the browser.

Live Devnet settlement could not be exercised from the sandbox because localhost:3001 is not running there; isolated browser API tests covered the full UI flow instead.
