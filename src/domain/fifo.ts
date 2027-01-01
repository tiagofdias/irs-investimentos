/** Part of the shares in a trade, in whole units of any fixed size. */
export interface Trade {
  kind: "buy" | "sell";
  date: Date;
  units: bigint;
  /** Value without fees, and the fees, in cents. */
  value: number;
  fees: number;
}

export interface MatchedSale {
  sale: Trade;
  purchase: Trade;
  saleValue: number;
  purchaseValue: number;
  fees: number;
}

interface Position {
  trade: Trade;
  used: bigint;
}

/**
 * The cents that belong to the units from `start` to `end`. Rounding running
 * totals makes the parts of a trade always add up to the whole.
 */
function share(
  cents: number,
  { units }: Trade,
  start: bigint,
  end: bigint,
): number {
  const upTo = (position: bigint) =>
    (2n * BigInt(cents) * position + units) / (2n * units);
  return Number(upTo(end) - upTo(start));
}

/**
 * Matches the sales of one security with its oldest purchases, as article 43
 * of the CIRS requires. Trades must be in time order and from one broker.
 * Returns null when more was sold than bought, as purchases are then missing.
 */
export function matchFifo(trades: readonly Trade[]): MatchedSale[] | null {
  const purchases: Position[] = [];
  const matches: MatchedSale[] = [];

  for (const trade of trades) {
    if (trade.kind === "buy") {
      purchases.push({ trade, used: 0n });
      continue;
    }
    let sold = 0n;
    while (sold < trade.units) {
      const oldest = purchases[0];
      if (!oldest) return null;

      const purchase = oldest.trade;
      const available = purchase.units - oldest.used;
      const missing = trade.units - sold;
      const units = available < missing ? available : missing;
      const saleShare = [trade, sold, sold + units] as const;
      const purchaseShare = [
        purchase,
        oldest.used,
        oldest.used + units,
      ] as const;
      matches.push({
        sale: trade,
        purchase,
        saleValue: share(trade.value, ...saleShare),
        purchaseValue: share(purchase.value, ...purchaseShare),
        fees:
          share(trade.fees, ...saleShare) +
          share(purchase.fees, ...purchaseShare),
      });

      sold += units;
      oldest.used += units;
      if (oldest.used === purchase.units) purchases.shift();
    }
  }
  return matches;
}
