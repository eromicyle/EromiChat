const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');
const { getCache, setCache, deleteCache } = require('../config/redis');

// ─── Get All Channels ─────────────────────────────────────────────────────
const getAllChannels = async (req, res, next) => {
  try {
    const cacheKey = 'channels:all';
    const cached = await getCache(cacheKey);
    if (cached) return res.status(200).json({ success: true, data: cached });

    const result = await query(
      `SELECT id, name, description, type, created_at
       FROM channels ORDER BY name ASC`
    );

    await setCache(cacheKey, result.rows, 600); // 10 min cache
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// ─── Get Single Channel ───────────────────────────────────────────────────
const getChannel = async (req, res, next) => {
  try {
    const { channelId } = req.params;

    const result = await query(
      'SELECT id, name, description, type, created_at FROM channels WHERE id = $1',
      [channelId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Channel not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Create Channel ────────────────────────────────────────────────
const createChannel = async (req, res, next) => {
  try {
    const { name, description, type } = req.body;

    const result = await query(
      `INSERT INTO channels (name, description, type, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, description, type, created_at`,
      [name.toLowerCase().replace(/\s+/g, '-'), description, type, req.user.id]
    );

    await deleteCache('channels:all');
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Update Channel ────────────────────────────────────────────────
const updateChannel = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { name, description, type } = req.body;

    const result = await query(
      `UPDATE channels
       SET name        = COALESCE($1, name),
           description = COALESCE($2, description),
           type        = COALESCE($3, type)
       WHERE id = $4
       RETURNING id, name, description, type, created_at`,
      [name ? name.toLowerCase().replace(/\s+/g, '-') : null, description || null, type || null, channelId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Channel not found.', 404));
    }

    await deleteCache('channels:all');
    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Delete Channel ────────────────────────────────────────────────
const deleteChannel = async (req, res, next) => {
  try {
    const { channelId } = req.params;

    const result = await query(
      'DELETE FROM channels WHERE id = $1 RETURNING id, name',
      [channelId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Channel not found.', 404));
    }

    await deleteCache('channels:all');
    res.status(200).json({ success: true, message: `Channel "${result.rows[0].name}" deleted.` });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllChannels, getChannel, createChannel, updateChannel, deleteChannel };
