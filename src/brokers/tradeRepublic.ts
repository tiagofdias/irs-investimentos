import { readIrsTables } from "./irsTables";
import type { BrokerReader } from "./types";

export const tradeRepublic: BrokerReader = {
  name: "Trade Republic",
  matches: (text) => /Trade Republic/i.test(text),
  findYear: (text) => {
    const year = /Tax Report (\d{4})/i.exec(text)?.[1];
    return year ? Number(year) : undefined;
  },
  read: (pages) => ({ ...readIrsTables(pages), warnings: [] }),
};
