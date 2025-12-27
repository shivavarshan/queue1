/**
 * Input sanitization utilities to prevent XSS attacks
 */

/**
 * Sanitize string input by escaping HTML characters
 * This prevents XSS when displaying user input
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };
  
  return str.replace(/[&<>"'/]/g, (char) => map[char]);
};

/**
 * Sanitize object recursively
 */
const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  if (typeof obj === 'object') {
    const sanitized = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }
  
  return obj;
};

/**
 * Sanitize request body (for display purposes)
 * Note: This is for display sanitization. For database storage,
 * we rely on validation and proper encoding when rendering.
 */
const sanitizeRequestBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    // Only sanitize string fields that will be displayed
    // We don't sanitize before saving to DB, but sanitize when rendering
    // This allows storing original data while preventing XSS on display
    req.body = sanitizeObject(req.body);
  }
  next();
};

module.exports = {
  sanitizeString,
  sanitizeObject,
  sanitizeRequestBody
};

