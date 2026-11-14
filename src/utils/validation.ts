/**
 * Form validation utilities
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export const Validators = {
  required: (value: string, fieldName: string): ValidationResult => {
    if (!value || value.trim() === '') {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true };
  },

  minLength: (value: string, minLength: number, fieldName: string): ValidationResult => {
    if (value.length < minLength) {
      return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
    }
    return { isValid: true };
  },

  maxLength: (value: string, maxLength: number, fieldName: string): ValidationResult => {
    if (value.length > maxLength) {
      return { isValid: false, error: `${fieldName} must be no more than ${maxLength} characters` };
    }
    return { isValid: true };
  },

  isNumber: (value: string, fieldName: string): ValidationResult => {
    if (value && isNaN(Number(value))) {
      return { isValid: false, error: `${fieldName} must be a valid number` };
    }
    return { isValid: true };
  },

  isPositiveNumber: (value: string, fieldName: string): ValidationResult => {
    const num = Number(value);
    if (value && (isNaN(num) || num <= 0)) {
      return { isValid: false, error: `${fieldName} must be a positive number` };
    }
    return { isValid: true };
  },

  isNonNegativeNumber: (value: string, fieldName: string): ValidationResult => {
    const num = Number(value);
    if (value && (isNaN(num) || num < 0)) {
      return {
        isValid: false,
        error: `${fieldName} must be zero or a positive number`,
      };
    }
    return { isValid: true };
  },

  isValidVAT: (value: string): ValidationResult => {
    if (value && !/^\d{10}$/.test(value.replace(/\s/g, ''))) {
      return { isValid: false, error: 'VAT number must be 10 digits' };
    }
    return { isValid: true };
  },

  isValidDate: (value: string, fieldName: string): ValidationResult => {
    if (value && isNaN(Date.parse(value))) {
      return { isValid: false, error: `${fieldName} must be a valid date` };
    }
    return { isValid: true };
  },
};

export function validateField(
  value: string,
  validations: ((value: string) => ValidationResult)[]
): ValidationResult {
  for (const validate of validations) {
    const result = validate(value);
    if (!result.isValid) {
      return result;
    }
  }
  return { isValid: true };
}
