// Auth input validation. Rules are intentionally mirrored on the backend
// (backend/src/utils/validation.js) so client and server agree.

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_REQUIREMENTS =
  "Must be 8+ characters with an uppercase letter, a lowercase letter, a number, and a special character.";

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

// Returns a list of unmet requirement phrases (empty when the password is valid).
export function validatePassword(password: string): string[] {
  const errors: string[] = [];

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  if (!/[A-Z]/.test(password)) errors.push("an uppercase letter");
  if (!/[a-z]/.test(password)) errors.push("a lowercase letter");
  if (!/[0-9]/.test(password)) errors.push("a number");
  if (!/[^A-Za-z0-9]/.test(password)) errors.push("a special character");

  return errors;
}

export function passwordErrorMessage(errors: string[]): string {
  return `Password must contain ${errors.join(", ")}.`;
}
