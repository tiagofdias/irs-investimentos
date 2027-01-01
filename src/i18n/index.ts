import { createContext, useContext } from "react";
import { AppError } from "../domain/errors";
import { en } from "./en";
import { type Messages, pt } from "./pt";

export type Language = "pt" | "en";

const MESSAGES: Record<Language, Messages> = { pt, en };

export const LanguageContext = createContext<Language>("pt");

export function useMessages(): { language: Language; messages: Messages } {
  const language = useContext(LanguageContext);
  return { language, messages: MESSAGES[language] };
}

export function describeError(error: unknown, messages: Messages): string {
  return error instanceof AppError
    ? messages.errors[error.code](error.detail)
    : messages.unexpectedError;
}
