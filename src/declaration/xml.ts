import { AppError } from "../domain/errors";

const MAX_XML_BYTES = 20 * 1024 * 1024;

/** Decodes the file with the encoding its XML declaration names. */
function decodeXml(bytes: Uint8Array): string {
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 200));
  const encoding = /encoding=["']([\w-]+)["']/.exec(start)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    throw new AppError("xmlUnreadable");
  }
}

export function parseXml(bytes: Uint8Array): Document {
  if (bytes.length > MAX_XML_BYTES) throw new AppError("fileTooLarge");
  const document = new DOMParser().parseFromString(
    decodeXml(bytes),
    "application/xml",
  );
  if (document.getElementsByTagName("parsererror").length > 0) {
    throw new AppError("xmlUnreadable");
  }
  return document;
}

export function serializeXml(document: Document): string {
  const body = new XMLSerializer().serializeToString(document.documentElement);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`;
}

export function childrenNamed(parent: Element, name: string): Element[] {
  return [...parent.children].filter(({ localName }) => localName === name);
}

export function childNamed(parent: Element, name: string): Element | undefined {
  return childrenNamed(parent, name)[0];
}

/** Creates an element with the same namespace and prefix as its parent. */
export function createChild(parent: Element, name: string, text = ""): Element {
  const qualifiedName = parent.prefix ? `${parent.prefix}:${name}` : name;
  const child = parent.ownerDocument.createElementNS(
    parent.namespaceURI,
    qualifiedName,
  );
  child.textContent = text;
  return child;
}
