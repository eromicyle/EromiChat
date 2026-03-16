/**
 * Form validation helpers used across auth and create screens.
 */

export const validate = {
  email: (email) => {
    if (!email) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email format.';
    if (!email.toLowerCase().endsWith('@comsats.edu.pk'))
      return 'Only @comsats.edu.pk emails are allowed.';
    return null;
  },

  username: (username) => {
    if (!username) return 'Username is required.';
    if (username.length < 3) return 'Username must be at least 3 characters.';
    if (username.length > 30) return 'Username cannot exceed 30 characters.';
    if (!/^[a-zA-Z0-9_]+$/.test(username))
      return 'Only letters, numbers, and underscores allowed.';
    return null;
  },

  password: (password) => {
    if (!password) return 'Password is required.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(password)) return 'Must contain at least one uppercase letter.';
    if (!/[0-9]/.test(password)) return 'Must contain at least one number.';
    return null;
  },

  required: (value, fieldName = 'This field') => {
    if (!value || !String(value).trim()) return `${fieldName} is required.`;
    return null;
  },

  price: (value) => {
    if (!value) return 'Price is required.';
    if (isNaN(parseFloat(value)) || parseFloat(value) < 0)
      return 'Price must be a positive number.';
    return null;
  },

  futureDate: (dateStr) => {
    if (!dateStr) return 'Date is required.';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Invalid date format.';
    if (date <= new Date()) return 'Date must be in the future.';
    return null;
  },

  // Run multiple validators and return first error found
  run: (rules) => {
    for (const [field, error] of Object.entries(rules)) {
      if (error) return { field, error };
    }
    return null;
  },
};
