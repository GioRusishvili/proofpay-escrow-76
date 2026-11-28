import { getAgents, getBalances, getOnchainHistory } from "@/lib/api";

export const agentsQuery = { queryKey: ["agents"], queryFn: getAgents, retry: false } as const;
export const balancesQuery = { queryKey: ["balances"], queryFn: getBalances, retry: false } as const;
export const historyQuery = { queryKey: ["onchain-history"], queryFn: () => getOnchainHistory(), retry: false } as const;
