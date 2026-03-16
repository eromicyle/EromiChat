const { query } = require('../database/db');

class EventModel {
  static async findAll({ limit = 20, offset = 0 } = {}) {
    const result = await query(
      `SELECT e.*, u.username AS creator_username,
         COUNT(r.user_id) AS rsvp_count
       FROM events e
       JOIN users u ON e.creator_id = u.id
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.date >= NOW()
       GROUP BY e.id, u.username
       ORDER BY e.date ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await query(
      `SELECT e.*, u.username AS creator_username,
         COUNT(r.user_id) AS rsvp_count
       FROM events e
       JOIN users u ON e.creator_id = u.id
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.id = $1
       GROUP BY e.id, u.username`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({ creator_id, title, description, location, date }) {
    const result = await query(
      `INSERT INTO events (creator_id, title, description, location, date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [creator_id, title, description, location, date]
    );
    return result.rows[0];
  }

  static async rsvp(eventId, userId) {
    await query(
      `INSERT INTO event_rsvps (event_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [eventId, userId]
    );
  }

  static async cancelRsvp(eventId, userId) {
    await query(
      'DELETE FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [eventId, userId]
    );
  }

  static async hasRsvp(eventId, userId) {
    const result = await query(
      'SELECT 1 FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [eventId, userId]
    );
    return result.rowCount > 0;
  }
}

module.exports = EventModel;
