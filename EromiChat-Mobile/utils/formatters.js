import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';

/**
 * Smart date: "Just now", "2m ago", "Today 3:45 PM", "Yesterday", "Jan 5"
 */
export const formatMessageTime = (dateStr) => {
  const date = new Date(dateStr);
  const now  = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1)   return 'Just now';
  if (diffMin < 60)  return `${diffMin}m ago`;
  if (isToday(date)) return format(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
};

/**
 * "2 hours ago", "3 days ago" etc.
 */
export const timeAgo = (dateStr) =>
  formatDistanceToNow(new Date(dateStr), { addSuffix: true });

/**
 * Format PKR price: 1500 → "PKR 1,500"
 */
export const formatPrice = (price) =>
  `PKR ${parseFloat(price).toLocaleString('en-PK')}`;

/**
 * Truncate long text with ellipsis
 */
export const truncate = (str, maxLen = 100) =>
  str && str.length > maxLen ? `${str.slice(0, maxLen)}...` : str;

/**
 * Get initials from username for avatar
 */
export const getInitial = (username) =>
  username ? username[0].toUpperCase() : '?';

/**
 * Validate COMSATS email
 */
export const isComsatsEmail = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith('@comsats.edu.pk');
