import type { Column, Table, YearRules } from "./types";

const OFFICIAL_SITE = "https://info.portaldasfinancas.gov.pt/pt";

const sourceCountry: Column = {
  element: "CodPais",
  label: { pt: "País da fonte", en: "Source country" },
  kind: "country",
  excludesPortugal: true,
};

const counterpartyCountry: Column = {
  element: "CodPaisContraparte",
  label: { pt: "País da contraparte", en: "Counterparty country" },
  kind: "country",
  excludesPortugal: false,
};

const capitalIncome: Table = {
  id: "J8A",
  title: {
    pt: "Anexo J, quadro 8 A: dividendos e juros",
    en: "Anexo J, table 8 A: dividends and interest",
  },
  annex: "AnexoJ",
  section: "Quadro08",
  element: "AnexoJq08AT01",
  firstLine: 801,
  columns: [
    {
      element: "CodRendimento",
      label: { pt: "Código", en: "Code" },
      kind: "code",
      codes: {
        E01: {
          pt: "Royalties e assistência técnica",
          en: "Royalties and technical assistance",
        },
        E10: {
          pt: "Dividendos com retenção em Portugal",
          en: "Dividends with Portuguese withholding",
        },
        E11: {
          pt: "Dividendos sem retenção em Portugal",
          en: "Dividends without Portuguese withholding",
        },
        E20: {
          pt: "Valores mobiliários com retenção em Portugal",
          en: "Securities income with Portuguese withholding",
        },
        E21: {
          pt: "Juros sem retenção em Portugal",
          en: "Interest without Portuguese withholding",
        },
        E22: {
          pt: "Outros rendimentos de capitais sem retenção",
          en: "Other capital income without withholding",
        },
        E25: {
          pt: "Rendimentos de capitais de criptoativos",
          en: "Capital income from crypto-assets",
        },
        E99: {
          pt: "País com regime fiscal mais favorável",
          en: "Country with a more favourable tax regime",
        },
      },
    },
    sourceCountry,
    {
      element: "RendimentoBruto",
      label: { pt: "Rendimento bruto", en: "Gross income" },
      kind: "amount",
      sumElement: "AnexoJq08AT01SomaC01",
    },
    {
      element: "ImpostoPagoEstrangeiroPaisFonte",
      label: { pt: "Imposto pago na fonte", en: "Tax paid at source" },
      kind: "amount",
      sumElement: "AnexoJq08AT01SomaC02",
    },
  ],
};

const securitySales: Table = {
  id: "J92A",
  title: {
    pt: "Anexo J, quadro 9.2 A: venda de ações e fundos",
    en: "Anexo J, table 9.2 A: sales of shares and funds",
  },
  annex: "AnexoJ",
  section: "Quadro09",
  element: "AnexoJq092AT01",
  firstLine: 951,
  dates: {
    sale: ["AnoRealizacao", "MesRealizacao", "DiaRealizacao"],
    purchase: ["AnoAquisicao", "MesAquisicao", "DiaAquisicao"],
  },
  columns: [
    sourceCountry,
    {
      element: "Codigo",
      label: { pt: "Código", en: "Code" },
      kind: "code",
      codes: {
        G01: { pt: "Ações e partes sociais", en: "Shares" },
        G02: { pt: "Quotas", en: "Private company quotas" },
        G03: {
          pt: "Remição e amortização de partes sociais",
          en: "Redemption of shares",
        },
        G04: {
          pt: "Fusão, cisão ou permuta",
          en: "Merger, demerger or share exchange",
        },
        G05: {
          pt: "Partilha ou liquidação de estruturas fiduciárias",
          en: "Distribution or liquidation of trusts",
        },
        G06: {
          pt: "Partes de capital com base em imóveis",
          en: "Shares backed by real estate",
        },
        G10: {
          pt: "Obrigações e outros títulos de dívida",
          en: "Bonds and other debt securities",
        },
        G20: { pt: "Fundos de investimento", en: "Investment funds" },
        G34: {
          pt: "Criptoativos que são valores mobiliários",
          en: "Crypto-assets that are securities",
        },
        G90: { pt: "Outros valores mobiliários", en: "Other securities" },
      },
    },
    {
      element: "AnoRealizacao",
      label: { pt: "Venda: ano", en: "Sale: year" },
      kind: "datePart",
    },
    {
      element: "MesRealizacao",
      label: { pt: "Venda: mês", en: "Sale: month" },
      kind: "datePart",
    },
    {
      element: "DiaRealizacao",
      label: { pt: "Venda: dia", en: "Sale: day" },
      kind: "datePart",
    },
    {
      element: "ValorRealizacao",
      label: { pt: "Valor de venda", en: "Sale value" },
      kind: "amount",
      sumElement: "AnexoJq092AT01SomaC01",
    },
    {
      element: "AnoAquisicao",
      label: { pt: "Compra: ano", en: "Purchase: year" },
      kind: "datePart",
    },
    {
      element: "MesAquisicao",
      label: { pt: "Compra: mês", en: "Purchase: month" },
      kind: "datePart",
    },
    {
      element: "DiaAquisicao",
      label: { pt: "Compra: dia", en: "Purchase: day" },
      kind: "datePart",
    },
    {
      element: "ValorAquisicao",
      label: { pt: "Valor de compra", en: "Purchase value" },
      kind: "amount",
      sumElement: "AnexoJq092AT01SomaC02",
    },
    {
      element: "DespesasEncargos",
      label: { pt: "Despesas", en: "Expenses" },
      kind: "amount",
      sumElement: "AnexoJq092AT01SomaC03",
    },
    {
      element: "ImpostoPagoNoEstrangeiro",
      label: { pt: "Imposto pago no estrangeiro", en: "Tax paid abroad" },
      kind: "amount",
      sumElement: "AnexoJq092AT01SomaC04",
    },
    counterpartyCountry,
    {
      // The schema accepts any text here. "S" and "N" are the values its other
      // yes/no types use, still to be confirmed with a file from the portal.
      element: "RespeitaValoresMobiliarios",
      label: {
        pt: "Cotado ou fundo aberto?",
        en: "Listed or open-ended fund?",
      },
      kind: "yesNo",
      appliesTo: {
        element: "Codigo",
        values: ["G01", "G04", "G05", "G10", "G20", "G34", "G90"],
      },
    },
  ],
};

const otherGains: Table = {
  id: "J92B",
  title: {
    pt: "Anexo J, quadro 9.2 B: outros incrementos patrimoniais",
    en: "Anexo J, table 9.2 B: other investment gains",
  },
  annex: "AnexoJ",
  section: "Quadro09",
  element: "AnexoJq092BT01",
  firstLine: 991,
  columns: [
    {
      element: "CodRendimento",
      label: { pt: "Código", en: "Code" },
      kind: "code",
      codes: {
        G30: { pt: "Instrumentos financeiros derivados", en: "Derivatives" },
        G31: { pt: "Warrants autónomos", en: "Covered warrants" },
        G32: { pt: "Certificados", en: "Certificates" },
        G33: {
          pt: "Produtos financeiros complexos",
          en: "Complex financial products",
        },
        G97: {
          pt: "Propriedade intelectual ou industrial",
          en: "Intellectual or industrial property",
        },
        G98: {
          pt: "Cessão de créditos e prestações",
          en: "Assignment of credits and contributions",
        },
      },
    },
    sourceCountry,
    {
      element: "RendimentoLiquido",
      label: { pt: "Rendimento líquido", en: "Net income" },
      kind: "signedAmount",
      sumElement: "AnexoJq092BT01SomaC01",
    },
    {
      element: "ImpostoPagoEstrangeiro",
      label: { pt: "Imposto pago no estrangeiro", en: "Tax paid abroad" },
      kind: "amount",
      sumElement: "AnexoJq092BT01SomaC02",
    },
    counterpartyCountry,
  ],
};

const derivatives: Table = {
  id: "G13",
  title: {
    pt: "Anexo G, quadro 13: derivados, warrants e certificados",
    en: "Anexo G, table 13: derivatives, warrants and certificates",
  },
  annex: "AnexoG",
  section: "Quadro13",
  element: "AnexoGq13T01",
  columns: [
    {
      element: "CodigoOperacao",
      label: { pt: "Código", en: "Code" },
      kind: "code",
      codes: {
        G51: { pt: "Instrumentos financeiros derivados", en: "Derivatives" },
        G52: { pt: "Warrants autónomos", en: "Covered warrants" },
        G53: { pt: "Certificados", en: "Certificates" },
        G54: {
          pt: "Outros instrumentos financeiros complexos",
          en: "Other complex financial instruments",
        },
      },
    },
    {
      element: "Titular",
      label: { pt: "Titular", en: "Holder" },
      kind: "holder",
    },
    {
      element: "RendimentoLiquido",
      label: { pt: "Rendimento líquido", en: "Net income" },
      kind: "signedAmount",
      sumElement: "AnexoGq13T01SomaC01",
    },
    {
      ...counterpartyCountry,
      element: "PaisContraparte",
    },
  ],
};

/** Income earned in 2025, declared in 2026. */
export const income2025: YearRules = {
  incomeYear: 2025,
  rootElement: "Modelo3IRSv2026",
  namespace: "http://www.dgci.gov.pt/2009/Modelo3IRSv2026",
  incomeYearPath: ["Rosto", "Quadro02", "Q02C01"],
  checkedOn: "2027-01-01",
  sources: [
    {
      title: "Portaria n.º 104/2026/1, de 5 de março",
      url: `${OFFICIAL_SITE}/informacao_fiscal/legislacao/diplomas_legislativos/Documents/portaria-104-2026-1.pdf`,
    },
    {
      title: "Anexo J e instruções de preenchimento",
      url: `${OFFICIAL_SITE}/apoio_contribuinte/modelos_formularios/irs/Documents/Mod_3_anexo_J.pdf`,
    },
    {
      title: "Anexo G e instruções de preenchimento",
      url: `${OFFICIAL_SITE}/apoio_contribuinte/modelos_formularios/irs/Documents/Mod_3_anexo_G.pdf`,
    },
    {
      title: "Formato do ficheiro Modelo 3 (2026)",
      url: `${OFFICIAL_SITE}/apoio_ao_contribuinte/Outras_entidades/Suporte_tecnologico/Formato_de_ficheiros/Contribuintes_e_contabilistas_certificados/Paginas/default.aspx`,
    },
  ],
  tables: {
    J8A: capitalIncome,
    J92A: securitySales,
    J92B: otherGains,
    G13: derivatives,
  },
  annexGSales: {
    annex: "AnexoG",
    section: "Quadro09",
    element: "AnexoGq09T01",
    firstLine: 9001,
    sums: [
      { element: "ValorRealizacao", sumElement: "AnexoGq09T01SomaC01" },
      { element: "ValorAquisicao", sumElement: "AnexoGq09T01SomaC02" },
      { element: "DespesasEncargos", sumElement: "AnexoGq09T01SomaC03" },
    ],
    lineReference: "CampoQ9",
  },
};
