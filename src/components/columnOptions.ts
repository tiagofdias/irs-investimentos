import type { Language } from "../i18n";
import type { Messages } from "../i18n/pt";
import { COUNTRIES, PORTUGAL } from "../rules/countries";
import type { Column } from "../rules/types";

/** The values to choose from, or null when the column takes free text. */
export function columnOptions(
  column: Column,
  language: Language,
  messages: Messages,
): [value: string, label: string][] | null {
  switch (column.kind) {
    case "code":
      return Object.entries(column.codes).map(([code, text]) => [
        code,
        `${code}: ${text[language]}`,
      ]);
    case "country":
      return COUNTRIES.filter(
        ({ code }) => !column.excludesPortugal || code !== PORTUGAL,
      )
        .map((country): [string, string] => [country.code, country[language]])
        .sort(([, a], [, b]) => a.localeCompare(b, language));
    case "yesNo":
      return [
        ["S", messages.review.yes],
        ["N", messages.review.no],
      ];
    default:
      return null;
  }
}
