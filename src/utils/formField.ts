/**
 * Shared shape for wizard inputs.
 * Each field tracks the current value, the latest validation message, and
 * whether the user has edited it yet.
 */

export interface FormField {
  value: string;
  error: string;
  touched: boolean;
}

export function createInitialField(value = ""): FormField {
  return {
    value,
    error: "",
    touched: false,
  };
}
