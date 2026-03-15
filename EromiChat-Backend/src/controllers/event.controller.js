const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');

// ─── Get All Events ───────────────────────────────────────────────────────
// GET /api/events?page=1&limit=20&upcoming=true
const getAllEvents = async (req, res, next) => {
  try {
    const page     = Math.max(1, parseInt(req.query.page)  || 1);
    const limit    = Math.min(50, parseInt(req.query.limit) || 20);
    const offset   = (page - 1) * limit;
    const upcoming = req.query.upcoming !== 'false'; // default: only upcoming

    const result = await query(
      `SELECT
         e.id, e.title, e.description, e.location, e.event_date, e.created_at,
         u.username AS creator_username,
         COUNT(r.id)::INT AS rsvp_count,
         EXISTS (
           SELECT 1 FROM event_rsvps r2
           WHERE r2.event_id = e.id AND r2.user_id = $1
         ) AS user_has_rsvped
       FROM events e
       JOIN users u ON u.id = e.creator_id
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE ($2::boolean = FALSE OR e.event_date >= NOW())
       GROUP BY e.id, u.username
       ORDER BY e.event_date ASC
       LIMIT $3 OFFSET $4`,
      [req.user.id, upcoming, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM events WHERE ($1::boolean = FALSE OR event_date >= NOW())`,
      [upcoming]
    );

    const total = parseInt(countResult.rows[0].count);

    res.status(200).json({
      success: true,
      data: {
        events: result.rows,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Single Event ─────────────────────────────────────────────────────
// GET /api/events/:id
const getEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT
         e.id, e.title, e.description, e.location, e.event_date, e.created_at,
         u.username AS creator_username, u.id AS creator_id,
         COUNT(r.id)::INT AS rsvp_count,
         EXISTS (
           SELECT 1 FROM event_rsvps r2
           WHERE r2.event_id = e.id AND r2.user_id = $2
         ) AS user_has_rsvped
       FROM events e
       JOIN users u ON u.id = e.creator_id
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.id = $1
       GROUP BY e.id, u.username, u.id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Event not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Create Event ─────────────────────────────────────────────────────────
// POST /api/events
const createEvent = async (req, res, next) => {
  try {
    const { title, description, location, event_date } = req.body;
    const creator_id = req.user.id;

    // Ensure event date is in the future
    if (new Date(event_date) <= new Date()) {
      return next(new AppError('Event date must be in the future.', 400));
    }

    const result = await query(
      `INSERT INTO events (creator_id, title, description, location, event_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, description, location, event_date, created_at`,
      [creator_id, title, description || null, location || null, event_date]
    );

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── Update Event ─────────────────────────────────────────────────────────
// PUT /api/events/:id
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, location, event_date } = req.body;
    const userId = req.user.id;

    const existing = await query(
      'SELECT creator_id, event_date FROM events WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('Event not found.', 404));
    }
    if (existing.rows[0].creator_id !== userId && !req.user.is_admin) {
      return next(new AppError('You are not allowed to edit this event.', 403));
    }

    if (event_date && new Date(event_date) <= new Date()) {
      return next(new AppError('Event date must be in the future.', 400));
    }

    const result = await query(
      `UPDATE events
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           location    = COALESCE($3, location),
           event_date  = COALESCE($4, event_date)
       WHERE id = $5
       RETURNING id, title, description, location, event_date`,
      [title || null, description || null, location || null, event_date || null, id]
    );

    res.status(200).json({
      success: true,
      message: 'Event updated.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Event ─────────────────────────────────────────────────────────
// DELETE /api/events/:id
const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await query(
      'SELECT creator_id FROM events WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('Event not found.', 404));
    }
    if (existing.rows[0].creator_id !== userId && !req.user.is_admin) {
      return next(new AppError('You are not allowed to delete this event.', 403));
    }

    await query('DELETE FROM events WHERE id = $1', [id]);

    res.status(200).json({ success: true, message: 'Event deleted.' });
  } catch (error) {
    next(error);
  }
};

// ─── RSVP to Event ────────────────────────────────────────────────────────
// POST /api/events/:id/rsvp
const rsvpEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check event exists and is upcoming
    const event = await query(
      'SELECT id, event_date FROM events WHERE id = $1',
      [id]
    );

    if (event.rows.length === 0) {
      return next(new AppError('Event not found.', 404));
    }
    if (new Date(event.rows[0].event_date) <= new Date()) {
      return next(new AppError('Cannot RSVP to a past event.', 400));
    }

    // Check already RSVP'd
    const existing = await query(
      'SELECT id FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existing.rows.length > 0) {
      return next(new AppError('You have already RSVP\'d to this event.', 409));
    }

    await query(
      'INSERT INTO event_rsvps (event_id, user_id) VALUES ($1, $2)',
      [id, userId]
    );

    // Get updated RSVP count
    const countResult = await query(
      'SELECT COUNT(*)::INT AS rsvp_count FROM event_rsvps WHERE event_id = $1',
      [id]
    );

    res.status(201).json({
      success: true,
      message: 'RSVP confirmed.',
      data: { rsvp_count: countResult.rows[0].rsvp_count },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Cancel RSVP ─────────────────────────────────────────────────────────
// DELETE /api/events/:id/rsvp
const cancelRsvp = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await query(
      'SELECT id FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('You have not RSVP\'d to this event.', 404));
    }

    await query(
      'DELETE FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [id, userId]
    );

    const countResult = await query(
      'SELECT COUNT(*)::INT AS rsvp_count FROM event_rsvps WHERE event_id = $1',
      [id]
    );

    res.status(200).json({
      success: true,
      message: 'RSVP cancelled.',
      data: { rsvp_count: countResult.rows[0].rsvp_count },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get RSVPs for an Event ───────────────────────────────────────────────
// GET /api/events/:id/rsvps
const getEventRsvps = async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await query('SELECT id FROM events WHERE id = $1', [id]);
    if (event.rows.length === 0) {
      return next(new AppError('Event not found.', 404));
    }

    const result = await query(
      `SELECT u.username, r.created_at AS rsvped_at
       FROM event_rsvps r
       JOIN users u ON u.id = r.user_id
       WHERE r.event_id = $1
       ORDER BY r.created_at ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      data: {
        rsvp_count: result.rows.length,
        attendees: result.rows,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get My Events ────────────────────────────────────────────────────────
// GET /api/events/my-events
const getMyEvents = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT
         e.id, e.title, e.description, e.location, e.event_date, e.created_at,
         COUNT(r.id)::INT AS rsvp_count
       FROM events e
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.creator_id = $1
       GROUP BY e.id
       ORDER BY e.event_date ASC`,
      [req.user.id]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  rsvpEvent,
  cancelRsvp,
  getEventRsvps,
  getMyEvents,
};
