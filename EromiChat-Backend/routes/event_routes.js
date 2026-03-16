const express = require('express');
const router = express.Router();
const {
  getAllEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  rsvpEvent,
  cancelRsvp,
  getEventRsvps,
  getMyEvents,
} = require('../controllers/event_controller');
const { createEventValidator, updateEventValidator } = require('../middleware/validators/event_validator');
const { protect } = require('../middleware/auth_middleware');

// GET  /api/events                — all events (upcoming by default)
router.get('/', protect, getAllEvents);

// GET  /api/events/my-events      — events created by current user
router.get('/my-events', protect, getMyEvents);

// GET  /api/events/:id            — single event detail
router.get('/:id', protect, getEvent);

// POST /api/events                — create event
router.post('/', protect, createEventValidator, createEvent);

// PUT  /api/events/:id            — update event
router.put('/:id', protect, updateEventValidator, updateEvent);

// DELETE /api/events/:id          — delete event
router.delete('/:id', protect, deleteEvent);

// POST   /api/events/:id/rsvp     — RSVP to event
router.post('/:id/rsvp', protect, rsvpEvent);

// DELETE /api/events/:id/rsvp     — cancel RSVP
router.delete('/:id/rsvp', protect, cancelRsvp);

// GET    /api/events/:id/rsvps    — list attendees
router.get('/:id/rsvps', protect, getEventRsvps);

module.exports = router;
