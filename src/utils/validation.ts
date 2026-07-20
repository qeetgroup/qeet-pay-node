import { ValidationError } from "../errors/index.js";

/** Fails fast on a missing required string argument, before a request is ever sent. */
export function required(field: string, value: string | undefined | null): void {
  if (!value) throw new ValidationError(field, `${field} is required`);
}

/** Fails fast on a missing/undefined required value of any type, before a request is ever sent. */
export function requiredValue(field: string, value: unknown): void {
  if (value === undefined || value === null) throw new ValidationError(field, `${field} is required`);
}
