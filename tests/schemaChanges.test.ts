import { describe, expect, it } from "vitest";
import { findSchemaChanges } from "../scripts/schemaChanges";

const schema = (year: number, fields: string) => `
  <xs:element name="Modelo3IRSv${year}">
    <xs:element name="AnexoJ">${fields}</xs:element>
  </xs:element>`;

describe("findSchemaChanges", () => {
  it("ignores the year in names and types", () => {
    const field = (year: number) =>
      `<xs:element name="CodPais" type="ns1:Cat_M3V${year}_Paises" minOccurs="0" />`;
    expect(
      findSchemaChanges(schema(2026, field(2026)), schema(2027, field(2027))),
    ).toEqual([]);
  });

  it("lists added, removed and changed fields", () => {
    const before =
      '<xs:element name="A" type="xs:long" /><xs:element name="B" />';
    const after =
      '<xs:element name="A" type="xs:string" /><xs:element name="C" />';
    expect(
      findSchemaChanges(schema(2026, before), schema(2027, after)),
    ).toEqual([
      "Alterado: `AnexoJ/A`, de `long` para `string`",
      "Novo: `AnexoJ/C`",
      "Removido: `AnexoJ/B`",
    ]);
  });
});
