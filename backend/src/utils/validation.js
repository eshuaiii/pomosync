// Shared auth input validation. Rules are intentionally mirrored on the frontend
// (frontend/src/shared/utils/validation.ts) so client and server agree.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

// Returns { valid, errors } where errors is a list of unmet requirement phrases.
function validatePassword(password) {
  const value = typeof password === 'string' ? password : '';
  const errors = [];

  if (value.length < PASSWORD_MIN_LENGTH) {
    errors.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  if (!/[A-Z]/.test(value)) errors.push('an uppercase letter');
  if (!/[a-z]/.test(value)) errors.push('a lowercase letter');
  if (!/[0-9]/.test(value)) errors.push('a number');
  if (!/[^A-Za-z0-9]/.test(value)) errors.push('a special character');

  return { valid: errors.length === 0, errors };
}

function passwordErrorMessage(errors) {
  return `Password must contain ${errors.join(', ')}.`;
}

module.exports = {
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  isValidEmail,
  validatePassword,
  passwordErrorMessage,
};
