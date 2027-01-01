import type { Messages } from "./pt";

export const en: Messages = {
  title: "IRS Investimentos",
  intro:
    "Move your broker reports into Anexos G and J of your Portuguese tax return, without copying values by hand.",
  privacy: "Your files stay on your device. Nothing is uploaded.",
  beta: "Test version, not yet confirmed with real reports. Compare every value with your reports before you submit.",
  otherLanguage: "Português",
  declaration: {
    title: "Tax return",
    help: "In Portal das Finanças, open your pre-filled return, add Anexos G and J, save it, and choose the XML file here.",
    choose: "Choose XML",
    loaded: (year) => `Income from ${year}`,
    holder: "Anexo J of the person with tax number",
  },
  reports: {
    title: "Broker reports",
    help: (brokers) =>
      `Choose your yearly tax reports in PDF. For Trading 212 sales, also choose the history in CSV. Supported brokers: ${brokers}.`,
    choose: "Choose files",
    reading: "Reading…",
    rows: (count) => (count === 1 ? "1 row" : `${count} rows`),
    remove: "Remove",
    unread: "We could not read these lines. Fill them in on the portal:",
    page: (page) => `page ${page}`,
  },
  review: {
    title: "Check",
    help: "Compare each row with the report. Untick the ones you do not want.",
    empty: "Rows appear here after you choose your reports.",
    include: "Include",
    source: "Source",
    edit: "Edit",
    done: "Done",
    choose: "Choose…",
    yes: "Yes",
    no: "No",
    fillAnswers: (question, count) =>
      `${question}: fill in the ${count} blank rows`,
  },
  annexG: {
    title: "Anexo G, table 9: sales already in the return",
    help: "The tax authority may pre-fill sales here that belong in Anexo J. Its guide puts sales of shares in non-resident companies and of non-resident funds in Anexo J. Tick the lines to delete, so the same sale is not in both annexes.",
    locked:
      "Other tables in the return point to these lines by number. Delete them on Portal das Finanças.",
    remove: "Delete",
    line: "Line",
    issuer: "Issuer's tax number",
    saleDate: "Sale",
    saleValue: "Sale value",
    purchaseDate: "Purchase",
    purchaseValue: "Purchase value",
    inReport: "Same as a sale in the report",
  },
  download: {
    removed: (count) =>
      count === 1
        ? "1 line will be deleted from Anexo G, table 9."
        : `${count} lines will be deleted from Anexo G, table 9.`,
    title: "Download",
    help: "Load the new file in Portal das Finanças, validate it, and check everything before you submit.",
    incomplete: (count) =>
      count === 1
        ? "1 row still needs fixing."
        : `${count} rows still need fixing.`,
    acknowledge:
      "I will fill in the lines the app could not read on the portal.",
    button: (count) =>
      count === 1 ? "Download with 1 row" : `Download with ${count} rows`,
  },
  footer: {
    sources: (date) => `Official rules checked on ${date}:`,
    disclaimer:
      "Free and open source. Not tax advice, and not linked to the Portuguese tax authority.",
  },
  errors: {
    fileTooLarge: () => "The file is too large.",
    pdfUnreadable: () =>
      "The PDF could not be opened. Check that it has no password.",
    pdfWithoutText: () =>
      "The PDF only has images. Use the broker's original file, not a scan.",
    reportNotRecognised: () =>
      "We do not recognise this report's broker. Check that it is the yearly tax report.",
    reportEmpty: (broker) =>
      `We found no IRS rows in this ${broker} report. Check that it is the yearly tax report.`,
    reportWrongYear: (year) =>
      `The report is from ${year}, which is not the year of the tax return.`,
    csvUnreadable: () => "The CSV file could not be read.",
    csvNotRecognised: () =>
      "We do not recognise this CSV. For now we only read the history exported from Trading 212.",
    historyWithoutSales: (year) =>
      `We found no sales from ${year} in this history.`,
    xmlUnreadable: () => "The XML file could not be read.",
    xmlNotDeclaration: () =>
      "This XML is not a Modelo 3 return from Portal das Finanças.",
    xmlUnsupportedYear: () =>
      "We do not support this return's year or version yet, so we left it unchanged.",
    xmlAnnexMissing: (annex) =>
      `The return has no ${annex.replace("Anexo", "Anexo ")}. Add it on Portal das Finanças, save the XML again and start over.`,
    xmlInvalidAmount: (value) =>
      `The return has a value we could not add up: ${value}`,
    rowsIncomplete: () => "Some rows are still incomplete.",
  },
  problems: {
    missing: "is missing",
    unknownCode: "this table does not accept the code",
    unknownCountry: "unknown country code",
    portugalNotAllowed:
      "income from Portugal does not go in Anexo J; leave the row out",
    invalidAmount: "unclear amount; write it like 1234.56",
    negativeAmount: "cannot be negative",
    invalidHolder: "invalid holder; use A or B, for example",
    invalidAnswer: "answer Yes or No",
    invalidDate: "invalid date",
    saleOutsideYear: "the sale is not from the return's year",
    boughtAfterSale: "the purchase is later than the sale",
  },
  notes: {
    alreadyInDeclaration:
      "The return already has an identical row, so this one was left out.",
    possibleDuplicate: "Another report has an identical row.",
    alreadyInAnnexG:
      "This sale is also in Anexo G, table 9. It is only included here if you delete it there, in the list above.",
    checkFundIncomeCode:
      "Distribution from a fund or ETF: choose the code that applies.",
    checkLendingIncomeCode:
      "Income from share lending: choose the code that applies.",
    checkEntityCountry:
      "The report does not name the company that paid: choose the country.",
    checkCountryName: "We do not recognise the country name: choose it.",
  },
  warnings: {
    yearUnknown:
      "The report does not state its year clearly. Check that it matches the tax return.",
    trading212SalesNotRead:
      "From this report we only read interest, dividends and distributions. If you sold shares or ETFs, also choose your Trading 212 history in CSV.",
    trading212HistoryComplete:
      "From the history we only read sales; interest and dividends come from the yearly PDF statement. The history must include every purchase since the account was opened. If you have several files, choose them all at once. A share split may be absent from the history: check the quantities. The source country comes from the start of the ISIN.",
  },
  unreadReasons: {
    sharesChanged:
      "The shares changed through a split, transfer or similar event, which we cannot handle yet.",
    unclearTrade:
      "A purchase or sale of this security has values that do not add up or are not in euros.",
    purchasesMissing:
      "More was sold than bought. Older purchases are missing from the history.",
  },
  unexpectedError: "Something unexpected went wrong.",
};
