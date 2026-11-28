"use client";
import { useState } from "react";
import { errorAlert, successAlert } from "@/components/others/ToastGroup";
import { formatSol, shortWallet } from "@/utils/copyTrade";
import type { WalletInfo } from "@/utils/copyTrade";

interface AccountBarProps {
  walletAddress: string;
  onWalletChange: (value: string) => void;
  wallet: WalletInfo | null;
  onDeposit: (amountSol: number) => Promise<void>;
}

export default function AccountBar({
  walletAddress,
  onWalletChange,
  wallet,
  onDeposit,
}: AccountBarProps) {
  const [amount, setAmount] = useState("1");
  const [busy, setBusy] = useState(false);

  const deposit = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      errorAlert("Enter a deposit amount greater than 0");
      return;
    }
    setBusy(true);
    try {
      await onDeposit(value);
      successAlert(`Deposited ${value} SOL to your copy wallet`);
    } catch (error: any) {
      errorAlert(error?.message ?? "Deposit failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0D1524] p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex-1">
          <label className="text-xs font-semibold uppercase tracking-widest text-white/40">
            Your wallet
          </label>
          <input
            value={walletAddress}
            onChange={(event) => onWalletChange(event.target.value.trim())}
            placeholder="Paste the Solana wallet address you trade with"
            className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b192f] px-3 py-2 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#64ffda]/60"
          />
          {walletAddress ? (
            <p className="mt-1 text-xs text-white/40">
              Copying as {shortWallet(walletAddress)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-white/40">
              Needed before you can copy a trader or deposit.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/40">
              Copy balance
            </p>
            <p className="text-xl font-bold text-white">
              {formatSol(wallet?.balanceSol ?? 0)}
            </p>
            <p className="text-xs text-[#64ffda]">
              Paper funds · {wallet?.mode ?? "paper"}
            </p>
          </div>

          <div className="flex items-end gap-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-white/40">
                Deposit
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="mt-2 w-24 rounded-lg border border-white/10 bg-[#0b192f] px-3 py-2 text-sm text-white outline-none focus:border-[#64ffda]/60"
              />
            </div>
            <button
              onClick={deposit}
              disabled={busy || !walletAddress}
              className="rounded-lg bg-[#64ffda] px-4 py-2 text-sm font-bold text-[#0b192f] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Adding..." : "Add SOL"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
