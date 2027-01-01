import { income2025 } from "./income2025";
import type { TableId, YearRules } from "./types";

/** Add a year here only after checking its official form and instructions. */
export const SUPPORTED_YEARS: readonly YearRules[] = [income2025];

export const TABLE_IDS: readonly TableId[] = ["J8A", "J92A", "J92B", "G13"];
