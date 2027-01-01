import { readIrsTables } from "./irsTables";
import type { BrokerReader } from "./types";

export const xtb: BrokerReader = {
  name: "XTB",
  matches: (text) => /\bXTB\b/i.test(text),
  findYear: () => undefined,
  read: (pages) => ({ ...readIrsTables(pages), warnings: [] }),
};
