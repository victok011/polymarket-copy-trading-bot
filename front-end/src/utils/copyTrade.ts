// Client for the copy-trading API, proxied to the backend by next.config.mjs.
const BASE = "/api/copy-trade";

export interface TraderRow {
  wallet: string;
  score: number;
  winRate: number;
  roi: number;
  trades: number;
  buys: number;
  sells: number;
  volumeSol: number;
  pnlSol: number;
  activeDays: number;
  firstTradeAt: string | null;
  lastTradeAt: string | null;
}

export interface SignalRow {
  _id: string;
  traderWallet: string;
  coin: string;
  side: "buy" | "sell";
  quality: number;
  reason: string;
  amountSol: number;
  price: number;
  createdAt: string;
}

export interface OrderRow {
  _id: string;
  coin: string;
  traderWallet: string;
  side: "buy" | "sell";
  status: "filled" | "skipped" | "rejected";
  amountSol: number;
  price: number;
  quality: number;
  reason: string;
  mode: string;
  createdAt: string;
}

export interface SubscriptionRow {
  _id: string;
  traderWallet: string;
  trader: TraderRow | null;
  allocationSol: number;
  maxPerTradeSol: number;
  minQuality: number;
  copySells: boolean;
  realizedPnlSol: number;
  copiedBuys: number;
  copiedSells: number;
  skipped: number;
  createdAt: string;
}

export interface WalletInfo {
  userWallet: string;
  balanceSol: number;
  depositedSol: number;
  mode: string;
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((data as any)?.error || `Request failed (${response.status})`);
  }
  return data as T;
};

export const copyTradeApi = {
  traders: (limit = 25) => request<TraderRow[]>(`/traders?limit=${limit}`),
  signals: (limit = 15) => request<SignalRow[]>(`/signals?limit=${limit}`),
  wallet: (userWallet: string) =>
    request<WalletInfo>(`/wallet/${encodeURIComponent(userWallet)}`),
  deposit: (userWallet: string, amountSol: number) =>
    request<WalletInfo>("/wallet/deposit", {
      method: "POST",
      body: JSON.stringify({ userWallet, amountSol }),
    }),
  subscriptions: (userWallet: string) =>
    request<SubscriptionRow[]>(`/subscriptions/${encodeURIComponent(userWallet)}`),
  subscribe: (payload: {
    userWallet: string;
    traderWallet: string;
    allocationSol: number;
    maxPerTradeSol: number;
    minQuality: number;
    copySells: boolean;
  }) =>
    request<{ _id: string }>("/subscribe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  stop: (id: string) => request<{ stopped: boolean }>(`/subscribe/${id}`, { method: "DELETE" }),
  orders: (userWallet: string, limit = 25) =>
    request<OrderRow[]>(`/orders/${encodeURIComponent(userWallet)}?limit=${limit}`),
  scan: () =>
    request<{ scanned: number; ingested: number }>("/scan", { method: "POST" }),
};

export const formatSol = (value: number) =>
  `${(value ?? 0).toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`;

export const shortWallet = (wallet?: string) =>
  wallet && wallet.length > 10 ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}` : wallet ?? "";

export const timeAgo = (value?: string | null) => {
  if (!value) return "never";
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

export const scoreColor = (score: number) => {
  if (score >= 70) return "text-[#64ffda] border-[#64ffda]/40 bg-[#64ffda]/10";
  if (score >= 55) return "text-[#2b7ee2] border-[#2b7ee2]/40 bg-[#2b7ee2]/10";
  return "text-white/60 border-white/15 bg-white/5";
};
