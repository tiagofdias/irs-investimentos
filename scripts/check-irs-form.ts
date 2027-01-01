/**
 * Compares the tax authority's published form with the version this project was
 * checked against. Writes a report to the path given as argument when they
 * differ. Run with --accept to record the published version as checked.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { findSchemaChanges } from "./schemaChanges.ts";

const SITE = "https://info.portaldasfinancas.gov.pt";
const FORMAT_FOLDER = `${SITE}/pt/apoio_ao_contribuinte/Outras_entidades/Suporte_tecnologico/Formato_de_ficheiros/Contribuintes_e_contabilistas_certificados`;
const FORMAT_PAGE = `${FORMAT_FOLDER}/Paginas/default.aspx`;
const FORMS_FOLDER = `${SITE}/pt/apoio_contribuinte/modelos_formularios/irs/Documents`;
const FORMS = ["Mod_3_anexo_G.pdf", "Mod_3_anexo_G1.pdf", "Mod_3_anexo_J.pdf"];

const BASELINE = new URL("official-form.json", import.meta.url);
const SCHEMA_FOLDER = new URL("../tests/schema/", import.meta.url);
const MAX_LISTED_CHANGES = 150;

interface Baseline {
  schemaFile: string;
  documents: Record<string, string>;
}

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

function findNewestSchemaFile(page: string): string {
  const files = page.match(/Suporte_Informatico_IRS_\d{4}[^"<>/]*?\.zip/gi);
  const newest = files?.sort((a, b) => yearOf(a) - yearOf(b)).at(-1);
  if (!newest) throw new Error("The format page no longer lists the IRS file");
  return newest;
}

function yearOf(fileName: string): number {
  return Number(/_(\d{4})/.exec(fileName)?.[1]);
}

function unzipSchemas(zip: Uint8Array): Record<string, string> {
  const schemas = Object.entries(unzipSync(zip))
    .filter(([path]) => path.endsWith(".xsd"))
    .map(([path, data]) => [path.split("/").at(-1) ?? path, strFromU8(data)]);
  if (schemas.length === 0) throw new Error("The IRS file has no schemas");
  return Object.fromEntries(schemas);
}

function findMainSchema(names: string[]): string {
  const name = names.find((file) => /^Modelo3IRSv\d{4}\.xsd$/.test(file));
  if (!name) throw new Error("The IRS file has no Modelo 3 schema");
  return name;
}

function hash(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function describeSchemaChanges(
  baseline: Baseline,
  schemas: Record<string, string>,
): string[] {
  const oldName = `Modelo3IRSv${yearOf(baseline.schemaFile)}.xsd`;
  const oldSchema = readFileSync(new URL(oldName, SCHEMA_FOLDER), "utf8");
  const newSchema = schemas[findMainSchema(Object.keys(schemas))] ?? "";
  const changes = findSchemaChanges(oldSchema, newSchema);
  const hidden = changes.length - MAX_LISTED_CHANGES;
  return [
    `## Campos alterados: ${changes.length}`,
    "",
    ...changes.slice(0, MAX_LISTED_CHANGES).map((change) => `- ${change}`),
    ...(hidden > 0 ? [`- E mais ${hidden}.`] : []),
  ];
}

const baseline = JSON.parse(readFileSync(BASELINE, "utf8")) as Baseline;
const page = strFromU8(await download(FORMAT_PAGE));
const schemaFile = findNewestSchemaFile(page);
const schemas = unzipSchemas(
  await download(`${FORMAT_FOLDER}/Documents/${schemaFile}`),
);

const documents: Record<string, string> = {};
for (const [name, schema] of Object.entries(schemas)) {
  documents[name] = hash(schema);
}
for (const form of FORMS) {
  documents[form] = hash(await download(`${FORMS_FOLDER}/${form}`));
}

const changedNames = Object.keys(documents).filter(
  (name) => documents[name] !== baseline.documents[name],
);

if (process.argv.includes("--accept")) {
  for (const [name, schema] of Object.entries(schemas)) {
    writeFileSync(new URL(name, SCHEMA_FOLDER), schema);
  }
  const accepted: Baseline = { schemaFile, documents };
  writeFileSync(BASELINE, `${JSON.stringify(accepted, null, 2)}\n`);
  console.log(`Recorded ${schemaFile} as checked`);
} else if (changedNames.length === 0) {
  console.log(`No changes since ${baseline.schemaFile}`);
} else {
  const hasSchemaChanges = changedNames.some((name) => name.endsWith(".xsd"));
  const report = [
    "A Autoridade Tributária publicou alterações ao formulário do IRS.",
    "",
    ...changedNames.map((name) =>
      name.endsWith(".pdf")
        ? `- [${name}](${FORMS_FOLDER}/${name})`
        : `- \`${name}\`, em [${schemaFile}](${FORMAT_PAGE}#M3)`,
    ),
    "",
    ...(hasSchemaChanges ? describeSchemaChanges(baseline, schemas) : []),
    "",
    "Depois de rever as regras do ano, corra `npm run check:form -- --accept`.",
  ].join("\n");

  const reportPath = process.argv[2];
  if (reportPath) writeFileSync(reportPath, `${report}\n`);
  console.log(report);
}
