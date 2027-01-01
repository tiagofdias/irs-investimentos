import { describe, expect, it } from "vitest";
import { readTrading212History } from "../src/brokers/trading212History";

const HEADER =
  "Action,Time (UTC),ISIN,Ticker,Name,ID,No. of shares,Price / share," +
  "Currency (Price / share),Exchange rate,Total,Currency (Total)," +
  "Currency conversion fee,Currency (Currency conversion fee)";

const fund = 'IE0000000001,FUND,"Made-up Fund, Acc"';
const share = "US0000000002,MADE,Made-up Inc";

const history = (...lines: string[]) => [HEADER, ...lines].join("\n");
const read = (...lines: string[]) =>
  readTrading212History([history(...lines)], 2025);

const fundBuy2023 = `Market buy,2023-05-02 09:00:00+00:00,${fund},b1,10,100,EUR,1,1000,EUR,,`;
const fundBuy2024 = `Limit buy,2024-05-02 09:00:00+00:00,${fund},b2,10,150,EUR,1,1500,EUR,,`;
const fundSale = `Market sell,2025-07-01 10:00:00+00:00,${fund},s1,15,160,EUR,1,2400,EUR,,`;

describe("readTrading212History", () => {
  it("matches a sale with the oldest purchases", () => {
    const { rows, unreadLines } = read(
      `Deposit,2023-05-01 09:00:00+00:00,,,,d1,,,,,5000,EUR,,`,
      fundBuy2024,
      fundBuy2023,
      fundSale,
    );

    expect(unreadLines).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      tableId: "J92A",
      security: "FUND IE0000000001",
      notes: [],
      cells: {
        CodPais: "372",
        AnoRealizacao: "2025",
        MesRealizacao: "7",
        DiaRealizacao: "1",
        ValorRealizacao: "1600.00",
        AnoAquisicao: "2023",
        MesAquisicao: "5",
        DiaAquisicao: "2",
        ValorAquisicao: "1000.00",
        DespesasEncargos: "0.00",
        ImpostoPagoNoEstrangeiro: "0.00",
      },
    });
    expect(rows[1]?.cells).toMatchObject({
      ValorRealizacao: "800.00",
      AnoAquisicao: "2024",
      ValorAquisicao: "750.00",
    });
  });

  it("separates the fees from values in another currency", () => {
    const { rows } = read(
      `Market buy,2024-01-02 15:00:00,${share},b1,10,150,USD,1.25,1201.80,EUR,1.80,EUR`,
      `Limit sell,2025-02-03 15:00:00,${share},s1,10,160,USD,1.28,1248.12,EUR,1.88,EUR`,
    );
    expect(rows[0]?.cells).toMatchObject({
      CodPais: "840",
      ValorRealizacao: "1250.00",
      ValorAquisicao: "1200.00",
      DespesasEncargos: "3.68",
    });
  });

  it("splits cents between rows without losing any", () => {
    const buy = (day: number) =>
      `Market buy,2024-01-0${day} 09:00:00,${fund},b${day},1,10,EUR,1,10,EUR,,`;
    const { rows } = read(
      buy(1),
      buy(2),
      buy(3),
      `Market sell,2025-01-06 09:00:00,${fund},s1,3,33.3333,EUR,1,100,EUR,,`,
    );
    expect(rows.map(({ cells }) => cells.ValorRealizacao)).toEqual([
      "33.33",
      "33.34",
      "33.33",
    ]);
  });

  it("joins exports that overlap", () => {
    const { rows } = readTrading212History(
      [history(fundBuy2023, fundBuy2024), history(fundBuy2024, fundSale)],
      2025,
    );
    expect(rows).toHaveLength(2);
  });

  it("uses up purchases with sales from earlier years", () => {
    const { rows } = read(
      fundBuy2023,
      fundBuy2024,
      `Market sell,2024-06-03 09:00:00,${fund},s0,10,120,EUR,1,1200,EUR,,`,
      `Market sell,2025-06-03 09:00:00,${fund},s1,10,160,EUR,1,1600,EUR,,`,
    );
    expect(rows.map(({ cells }) => cells.AnoAquisicao)).toEqual(["2024"]);
  });

  it.each([
    ["purchasesMissing", [fundBuy2023]],
    [
      "sharesChanged",
      [
        fundBuy2023,
        fundBuy2024,
        `Stock split open,2024-09-02 07:00:00,${fund},x1,40,50,EUR,1,2000,EUR,,`,
      ],
    ],
    ["unclearTrade", [fundBuy2023, fundBuy2024.replace("1500", "1600")]],
    [
      "unclearTrade",
      [fundBuy2023, fundBuy2024.replace("1500,EUR", "1500,GBP")],
    ],
  ])("lists sales it cannot match: %s", (reason, lines) => {
    expect(read(...lines, fundSale)).toMatchObject({
      rows: [],
      unreadLines: [
        { text: "2025-07-01 Market sell 15 FUND IE0000000001", reason },
      ],
    });
  });

  it("does not count dividends as shares", () => {
    const dividend = `Dividend (Dividend),2024-06-03 09:00:00,${fund},,10,0.5,EUR,Not available,5,EUR,,`;
    expect(
      read(fundBuy2023, dividend, fundBuy2024, fundSale).rows,
    ).toHaveLength(2);
  });

  it.each([
    ["csvNotRecognised", "Date,Amount\n2025-01-01,3"],
    ["historyWithoutSales", history(fundBuy2023)],
    ["csvUnreadable", `${HEADER}\n"Market`],
  ])("refuses with %s", (code, text) => {
    expect(() => readTrading212History([text], 2025)).toThrow(
      expect.objectContaining({ code }),
    );
  });
});
