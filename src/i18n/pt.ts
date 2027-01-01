import type { ReportWarning, UnreadReason } from "../brokers/types";
import type { ErrorCode } from "../domain/errors";
import type { RowNote } from "../domain/rows";
import type { ProblemCode } from "../domain/validateRow";

const errors: Record<ErrorCode, (detail: string) => string> = {
  fileTooLarge: () => "O ficheiro é demasiado grande.",
  pdfUnreadable: () =>
    "Não foi possível abrir o PDF. Confirme que não tem palavra-passe.",
  pdfWithoutText: () =>
    "O PDF só tem imagens. Use o ficheiro original da corretora, não uma digitalização.",
  reportNotRecognised: () =>
    "Não reconhecemos a corretora deste relatório. Confirme que é o relatório fiscal anual.",
  reportEmpty: (broker) =>
    `Não encontrámos linhas de IRS neste relatório da ${broker}. Confirme que é o relatório fiscal anual.`,
  reportWrongYear: (year) =>
    `O relatório é de ${year}, um ano diferente do da declaração.`,
  csvUnreadable: () => "Não foi possível ler o ficheiro CSV.",
  csvNotRecognised: () =>
    "Não reconhecemos este CSV. Por agora só lemos o histórico exportado da Trading 212.",
  historyWithoutSales: (year) =>
    `Não encontrámos vendas de ${year} neste histórico.`,
  xmlUnreadable: () => "Não foi possível ler o ficheiro XML.",
  xmlNotDeclaration: () =>
    "Este XML não é uma declaração Modelo 3 do Portal das Finanças.",
  xmlUnsupportedYear: () =>
    "Ainda não suportamos o ano ou a versão desta declaração, por isso não a alterámos.",
  xmlAnnexMissing: (annex) =>
    `Falta o ${annex.replace("Anexo", "Anexo ")} na declaração. Adicione-o no Portal das Finanças, grave de novo o XML e recomece.`,
  xmlInvalidAmount: (value) =>
    `A declaração tem um valor que não conseguimos somar: ${value}`,
  rowsIncomplete: () => "Ainda há linhas por completar.",
};

const problems: Record<ProblemCode, string> = {
  missing: "falta preencher",
  unknownCode: "código não aceite neste quadro",
  unknownCountry: "código de país desconhecido",
  portugalNotAllowed:
    "rendimentos de fonte portuguesa não entram no Anexo J; exclua a linha",
  invalidAmount: "valor pouco claro; escreva, por exemplo, 1234,56",
  negativeAmount: "não pode ser negativo",
  invalidHolder: "titular inválido; use, por exemplo, A ou B",
  invalidAnswer: "responda Sim ou Não",
  invalidDate: "data inválida",
  saleOutsideYear: "a venda não é do ano da declaração",
  boughtAfterSale: "a compra é posterior à venda",
};

const notes: Record<RowNote, string> = {
  alreadyInDeclaration:
    "Já existe uma linha igual na declaração, por isso ficou excluída.",
  possibleDuplicate: "Há uma linha igual noutro relatório.",
  alreadyInAnnexG:
    "Esta venda também está no quadro 9 do Anexo G. Só fica incluída aqui se a apagar de lá, na lista acima.",
  checkFundIncomeCode:
    "Distribuição de um fundo ou ETF: escolha o código que se aplica.",
  checkLendingIncomeCode:
    "Rendimento do empréstimo de ações: escolha o código que se aplica.",
  checkEntityCountry:
    "O relatório não indica a empresa que pagou: escolha o país.",
  checkCountryName: "Não reconhecemos o nome do país: escolha-o.",
};

const warnings: Record<ReportWarning, string> = {
  yearUnknown:
    "O relatório não indica o ano de forma clara. Confirme que é do ano da declaração.",
  trading212SalesNotRead:
    "Deste relatório só lemos juros, dividendos e distribuições. Se vendeu ações ou ETF, escolha também o histórico da Trading 212 em CSV.",
  trading212HistoryComplete:
    "Do histórico só lemos as vendas; os juros e dividendos vêm do relatório anual em PDF. O histórico tem de incluir todas as compras desde a abertura da conta. Se tiver vários ficheiros, escolha-os todos de uma vez. Um desdobramento de ações (split) pode não aparecer no histórico: confirme as quantidades. O país da fonte vem do início do ISIN.",
};

const unreadReasons: Record<UnreadReason, string> = {
  sharesChanged:
    "As ações mudaram por split, transferência ou operação semelhante, que ainda não sabemos tratar.",
  unclearTrade:
    "Uma compra ou venda deste título tem valores que não batem certo ou não estão em euros.",
  purchasesMissing:
    "Há mais vendas do que compras. Faltam compras antigas no histórico.",
};

export const pt = {
  title: "IRS Investimentos",
  intro:
    "Passe os relatórios das corretoras para os anexos G e J do IRS, sem copiar valores à mão.",
  privacy: "Os ficheiros ficam no seu dispositivo. Nada é enviado.",
  beta: "Versão de teste, ainda por confirmar com relatórios reais. Compare todos os valores com os relatórios antes de entregar.",
  otherLanguage: "English",
  declaration: {
    title: "Declaração",
    help: "No Portal das Finanças, abra a declaração pré-preenchida, adicione os anexos G e J, grave-a e escolha aqui o ficheiro XML.",
    choose: "Escolher XML",
    loaded: (year: number) => `Rendimentos de ${year}`,
    holder: "Anexo J da pessoa com o NIF",
  },
  reports: {
    title: "Relatórios das corretoras",
    help: (brokers: string) =>
      `Escolha os relatórios fiscais anuais em PDF. Para as vendas da Trading 212, escolha também o histórico em CSV. Corretoras suportadas: ${brokers}.`,
    choose: "Escolher ficheiros",
    reading: "A ler…",
    rows: (count: number) => (count === 1 ? "1 linha" : `${count} linhas`),
    remove: "Remover",
    unread: "Não conseguimos ler estas linhas. Preencha-as no Portal:",
    page: (page: number) => `página ${page}`,
  },
  review: {
    title: "Verificar",
    help: "Compare cada linha com o relatório. Desmarque as que não quer incluir.",
    empty: "As linhas aparecem aqui depois de escolher os relatórios.",
    include: "Incluir",
    source: "Origem",
    edit: "Corrigir",
    done: "Concluir",
    choose: "Escolher…",
    yes: "Sim",
    no: "Não",
    fillAnswers: (question: string, count: number) =>
      `${question}: preencher as ${count} linhas em branco`,
  },
  annexG: {
    title: "Anexo G, quadro 9: vendas que já estão na declaração",
    help: "As Finanças podem pré-preencher aqui vendas que pertencem ao Anexo J. Segundo o guia fiscal da AT, a venda de ações de sociedades não residentes e de fundos não residentes entra no Anexo J. Marque as linhas a apagar, para a mesma venda não ficar nos dois anexos.",
    locked:
      "Outros quadros da declaração referem estas linhas pelo número. Apague-as no Portal das Finanças.",
    remove: "Apagar",
    line: "Linha",
    issuer: "NIF da entidade emitente",
    saleDate: "Venda",
    saleValue: "Valor de venda",
    purchaseDate: "Compra",
    purchaseValue: "Valor de compra",
    inReport: "Igual a uma venda do relatório",
  },
  download: {
    removed: (count: number) =>
      count === 1
        ? "Será apagada 1 linha do quadro 9 do Anexo G."
        : `Serão apagadas ${count} linhas do quadro 9 do Anexo G.`,
    title: "Descarregar",
    help: "Carregue o novo ficheiro no Portal das Finanças, valide e confirme tudo antes de entregar.",
    incomplete: (count: number) =>
      count === 1
        ? "Falta corrigir 1 linha."
        : `Falta corrigir ${count} linhas.`,
    acknowledge:
      "Vou preencher no Portal as linhas que a aplicação não conseguiu ler.",
    button: (count: number) =>
      count === 1
        ? "Descarregar com 1 linha"
        : `Descarregar com ${count} linhas`,
  },
  footer: {
    sources: (date: string) => `Regras oficiais verificadas em ${date}:`,
    disclaimer:
      "Projeto livre e gratuito. Não substitui aconselhamento fiscal e não está ligado à Autoridade Tributária.",
  },
  errors,
  problems,
  notes,
  warnings,
  unreadReasons,
  unexpectedError: "Ocorreu um erro inesperado.",
};

export type Messages = typeof pt;
