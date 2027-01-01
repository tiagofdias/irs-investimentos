/**
 * Converts a printed amount into whole cents, or null when it is not clearly
 * an amount. "1.234" is refused because it could be 1,234 or 1.234.
 */
export function parseAmount(text: string): number | null {
  const compact = text.replace(/[\s€]/g, "");
  const match = /^(-?)(\d[\d.,]*?)(?:([.,])(\d{1,2}|\d{4,}))?$/.exec(compact);
  if (!match) return null;

  const [, sign, whole = "", decimalSeparator, decimals = ""] = match;
  const thousands = decimalSeparator === "," ? "." : ",";
  const isPlain = /^\d+$/.test(whole);
  const isGrouped =
    decimalSeparator !== undefined &&
    whole.split(thousands).every((group, index) => {
      return index === 0 ? /^\d{1,3}$/.test(group) : /^\d{3}$/.test(group);
    });
  if (!isPlain && !isGrouped) return null;

  const units = Number(whole.replaceAll(thousands, ""));
  const cents = Math.round(Number(`${decimals}000`.slice(0, 3)) / 10);
  const total = units * 100 + cents;
  return sign && total !== 0 ? -total : total;
}

export function formatCents(cents: number): string {
  return (cents / 100).toFixed(2);
}
