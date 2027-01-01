/** Fields of an official schema, as "annex/section/…/field" and their types. */
function listFields(schema: string): Map<string, string> {
  const fields = new Map<string, string>();
  const path: string[] = [];

  // The year is part of the root and type names, so it is not a real change.
  const withoutYear = schema.replace(/(Modelo3IRSv|M3V)\d{4}/g, "$1");
  const tags = withoutYear.matchAll(
    /<xs:element\b([^>]*?)(\/?)>|<\/xs:element>/g,
  );
  for (const [tag, attributes = "", selfClosing] of tags) {
    if (tag.startsWith("</")) {
      path.pop();
      continue;
    }
    path.push(/\bname="([^"]+)"/.exec(attributes)?.[1] ?? "?");
    const type = /\btype="(?:\w+:)?([^"]+)"/.exec(attributes)?.[1] ?? "";
    fields.set(path.slice(1).join("/"), type);
    if (selfClosing) path.pop();
  }
  return fields;
}

/** Describes every field added, removed or changed between two schemas. */
export function findSchemaChanges(before: string, after: string): string[] {
  const oldFields = listFields(before);
  const newFields = listFields(after);
  const added = [...newFields.keys()].filter((path) => !oldFields.has(path));
  const removed = [...oldFields.keys()].filter((path) => !newFields.has(path));
  const changed = [...newFields].filter(
    ([path, type]) => oldFields.has(path) && oldFields.get(path) !== type,
  );
  return [
    ...added.map((path) => `Novo: \`${path}\``),
    ...removed.map((path) => `Removido: \`${path}\``),
    ...changed.map(
      ([path, type]) =>
        `Alterado: \`${path}\`, de \`${oldFields.get(path)}\` para \`${type}\``,
    ),
  ].sort((a, b) => a.localeCompare(b));
}
