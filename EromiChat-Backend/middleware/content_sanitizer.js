/**
 * content_sanitizer.js  (NEW)
 *
 * PROBLEM: AI_Rules.md mandates "Sanitize user-generated content" but
 * nothing in the codebase was actually doing it. Post content, comments,
 * marketplace descriptions, event descriptions — all stored raw.
 * A stored XSS payload in a post would execute in any web client.
 *
 * FIX: Recursive sanitizer using the 'xss' npm package.
 *   - Strips all HTML tags and dangerous attributes from strings
 *   - Walks nested objects and arrays recursively
 *   - Skips non-string fields (numbers, booleans, UUIDs) — safe by default
 *   - Used as Express middleware on all POST/PUT/PATCH routes
 *
 * INSTALL: npm install xss
 *
 * USAGE in app.js (add BEFORE route registration):
 *   const { sanitizeBody } = require('./middleware/content_sanitizer');
 *   app.use(sanitizeBody);
 *
 * SAFE fields that are intentionally NOT sanitized (structured data):
 *   - email addresses
 *   - UUIDs / IDs
 *   - numeric prices
 *   - boolean flags
 *   - Arrays of course names (plain strings, sanitized normally)
 */

const xss = require('xss');

// XSS options: strip ALL tags — we never want HTML in our DB
const XSS_OPTIONS = {
  whiteList:       {},   // no tags allowed at all
  stripIgnoreTag:  true, // strip disallowed tags (don't escape them)
  stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'embed'],
};

/**
 * Recursively sanitize all string values in an object.
 * Safe for nested objects and arrays.
 */
const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return xss(value.trim(), XSS_OPTIONS);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === 'object') {
    const sanitized = {};
    for (const [key, val] of Object.entries(value)) {
      sanitized[key] = sanitizeValue(val);
    }
    return sanitized;
  }
  // Numbers, booleans, null, undefined — pass through untouched
  return value;
};

/**
 * Express middleware — sanitizes req.body in place.
 * Apply globally BEFORE route registration in app.js.
 */
const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  next();
};

/**
 * One-shot sanitizer for a single string value.
 * Use this in controllers when you need to sanitize a specific field
 * that wasn't covered by the body middleware (e.g. query params).
 */
const sanitize = (str) => {
  if (typeof str !== 'string') return str;
  return xss(str.trim(), XSS_OPTIONS);
};

module.exports = { sanitizeBody, sanitize, sanitizeValue };
