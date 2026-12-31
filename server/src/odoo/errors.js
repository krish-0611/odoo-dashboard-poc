import { AppError } from '../utils/AppError.js';

// Fixed, browser-safe messages. Upstream text is never included.
const ERRORS = {
  ODOO_AUTH_FAILED: [401, 'Odoo rejected the server credentials. Check the API key and API plan.'],
  ODOO_FORBIDDEN: [403, 'The Odoo user does not have permission to read these records.'],
  ODOO_NOT_FOUND: [503, 'This data is not available on the configured Odoo instance.'],
  ODOO_REDIRECT: [502, 'Odoo redirected the request. Check the server configuration.'],
  ODOO_REJECTED: [502, 'Odoo rejected the request.'],
  ODOO_UNAVAILABLE: [503, 'Unable to retrieve records from Odoo. Try again later.'],
  ODOO_NETWORK: [503, 'Unable to reach Odoo. Try again later.'],
  ODOO_TIMEOUT: [504, 'Odoo did not respond in time. Try again later.'],
  ODOO_INVALID_RESPONSE: [502, 'Odoo returned an unexpected response.'],
  ODOO_FIELD_UNSUPPORTED: [503, 'A field needed for this request is not available in Odoo.'],
};

export function odooError(code) {
  const [status, message] = ERRORS[code];
  return new AppError(status, code, message);
}
