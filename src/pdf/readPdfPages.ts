import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { AppError } from "../domain/errors";

const MAX_PDF_BYTES = 50 * 1024 * 1024;

GlobalWorkerOptions.workerSrc = workerUrl;

/** Returns the text of each page as one line with single spaces. */
export async function readPdfPages(file: File): Promise<string[]> {
  if (file.size > MAX_PDF_BYTES) throw new AppError("fileTooLarge");

  const task = getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      const text = items.map((item) => ("str" in item ? item.str : ""));
      pages.push(text.join(" ").normalize("NFC").replace(/\s+/g, " ").trim());
    }
    if (pages.every((text) => text === ""))
      throw new AppError("pdfWithoutText");
    return pages;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("pdfUnreadable");
  } finally {
    await task.destroy();
  }
}
