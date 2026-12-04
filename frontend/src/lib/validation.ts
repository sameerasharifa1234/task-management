export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateRequired(value: string, label: string): string | null {
  if (!value.trim()) {
    return `${label} is required.`;
  }
  return null;
}

export function validateMinLength(
  value: string,
  min: number,
  label: string
): string | null {
  if (value.trim().length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return null;
}

export function validateDateRange(
  startDate: string,
  endDate: string,
  startLabel = "Start date",
  endLabel = "End date"
): string | null {
  if (!startDate || !endDate) return null;
  if (endDate < startDate) {
    return `${endLabel} cannot be earlier than ${startLabel.toLowerCase()}.`;
  }
  return null;
}
