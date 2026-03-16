const { query, getClient } = require('../database/db');
const { AppError } = require('../utils/AppError');
const { deleteCache, getCache, setCache } = require('../config/redis');
const { notifyPollVote } = require('../services/notification_service');

// ─── Create Poll (attached to a channel post) ─────────────────────────────
// POST /api/polls
const createPoll = async (req, res, next) => {
  const client = await getClient();
  try {
    const { channel_id, question, options } = req.body;

    // options must be 2–10 unique strings
    if (!Array.isArray(options) || options.length < 2 || options.length > 10) {
      return next(new AppError('A poll must have between 2 and 10 options.', 400));
    }

    const uniqueOptions = [...new Set(options.map((o) => o.trim()).filter(Boolean))];
    if (uniqueOptions.length !== options.length) {
      return next(new AppError('Poll options must be unique and non-empty.', 400));
    }

    // Verify channel exists
    const channel = await query('SELECT id FROM channels WHERE id = $1', [channel_id]);
    if (channel.rows.length === 0) {
      return next(new AppError('Channel not found.', 404));
    }

    await client.query('BEGIN');

    // 1. Create a companion post for the poll
    const postResult = await client.query(
      `INSERT INTO posts (user_id, channel_id, content, is_anonymous)
       VALUES ($1, $2, $3, FALSE)
       RETURNING id`,
      [req.user.id, channel_id, `📊 Poll: ${question}`]
    );
    const post_id = postResult.rows[0].id;

    // 2. Create the poll
    const pollResult = await client.query(
      `INSERT INTO polls (post_id, question) VALUES ($1, $2) RETURNING id, question, created_at`,
      [post_id, question.trim()]
    );
    const poll = pollResult.rows[0];

    // 3. Insert all options
    const insertedOptions = [];
    for (const optionText of uniqueOptions) {
      const opt = await client.query(
        `INSERT INTO poll_options (poll_id, text) VALUES ($1, $2) RETURNING id, text, votes`,
        [poll.id, optionText]
      );
      insertedOptions.push(opt.rows[0]);
    }

    await client.query('COMMIT');

    // Bust channel post cache
    await deleteCache(`posts:channel:${channel_id}:page:1`);

    res.status(201).json({
      success: true,
      message: 'Poll created successfully.',
      data: {
        poll_id: poll.id,
        post_id,
        question: poll.question,
        options: insertedOptions,
        created_at: poll.created_at,
        created_by: req.user.username,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ─── Get Poll by ID ───────────────────────────────────────────────────────
// GET /api/polls/:pollId
const getPoll = async (req, res, next) => {
  try {
    const { pollId } = req.params;

    const cacheKey = `poll:${pollId}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      // Still need to check if current user voted — not cacheable per-user
      const userVote = await query(
        'SELECT option_id FROM poll_votes WHERE poll_id = $1 AND user_id = $2',
        [pollId, req.user.id]
      );
      return res.status(200).json({
        success: true,
        data: { ...cached, user_voted_option: userVote.rows[0]?.option_id || null },
      });
    }

    // Fetch poll + options
    const pollResult = await query(
      `SELECT p.id, p.question, p.created_at, u.username AS created_by
       FROM polls p
       JOIN posts po ON po.id = p.post_id
       JOIN users u ON u.id = po.user_id
       WHERE p.id = $1`,
      [pollId]
    );

    if (pollResult.rows.length === 0) {
      return next(new AppError('Poll not found.', 404));
    }

    const poll = pollResult.rows[0];

    const optionsResult = await query(
      `SELECT id, text, votes FROM poll_options WHERE poll_id = $1 ORDER BY id ASC`,
      [pollId]
    );

    // Total votes
    const totalVotes = optionsResult.rows.reduce((sum, o) => sum + o.votes, 0);

    // Add percentage to each option
    const options = optionsResult.rows.map((o) => ({
      ...o,
      percentage: totalVotes > 0 ? Math.round((o.votes / totalVotes) * 100) : 0,
    }));

    // Check if current user has voted
    const userVote = await query(
      'SELECT option_id FROM poll_votes WHERE poll_id = $1 AND user_id = $2',
      [pollId, req.user.id]
    );

    const responseData = {
      ...poll,
      options,
      total_votes: totalVotes,
    };

    // Cache for 30 seconds (poll results change frequently)
    await setCache(cacheKey, responseData, 30);

    res.status(200).json({
      success: true,
      data: {
        ...responseData,
        user_voted_option: userVote.rows[0]?.option_id || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Vote on a Poll ───────────────────────────────────────────────────────
// POST /api/polls/:pollId/vote
const votePoll = async (req, res, next) => {
  const client = await getClient();
  try {
    const { pollId } = req.params;
    const { option_id } = req.body;

    // Verify poll exists
    const poll = await query('SELECT id FROM polls WHERE id = $1', [pollId]);
    if (poll.rows.length === 0) {
      return next(new AppError('Poll not found.', 404));
    }

    // Verify option belongs to this poll
    const option = await query(
      'SELECT id FROM poll_options WHERE id = $1 AND poll_id = $2',
      [option_id, pollId]
    );
    if (option.rows.length === 0) {
      return next(new AppError('Invalid poll option.', 400));
    }

    // Check already voted
    const existing = await query(
      'SELECT id, option_id FROM poll_votes WHERE poll_id = $1 AND user_id = $2',
      [pollId, req.user.id]
    );
    if (existing.rows.length > 0) {
      return next(new AppError('You have already voted on this poll.', 409));
    }

    await client.query('BEGIN');

    // Record vote
    await client.query(
      `INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES ($1, $2, $3)`,
      [pollId, option_id, req.user.id]
    );

    // Increment option vote count
    await client.query(
      `UPDATE poll_options SET votes = votes + 1 WHERE id = $1`,
      [option_id]
    );

    await client.query('COMMIT');

    // Bust poll cache so next GET shows fresh results
    await deleteCache(`poll:${pollId}`);

    // Notify poll creator
    try {
      const creatorResult = await query(
        'SELECT po.user_id FROM polls pl JOIN posts po ON po.id = pl.post_id WHERE pl.id = $1',
        [pollId]
      );
      if (creatorResult.rows.length > 0 && creatorResult.rows[0].user_id !== req.user.id) {
        await notifyPollVote(creatorResult.rows[0].user_id, req.user.username, pollId);
      }
    } catch (_) {}

    // Get updated results
    const optionsResult = await query(
      `SELECT id, text, votes FROM poll_options WHERE poll_id = $1 ORDER BY id ASC`,
      [pollId]
    );
    const totalVotes = optionsResult.rows.reduce((sum, o) => sum + o.votes, 0);
    const options = optionsResult.rows.map((o) => ({
      ...o,
      percentage: Math.round((o.votes / totalVotes) * 100),
    }));

    res.status(200).json({
      success: true,
      message: 'Vote recorded.',
      data: { options, total_votes: totalVotes, user_voted_option: option_id },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ─── Get Polls in a Channel ───────────────────────────────────────────────
// GET /api/polls/channel/:channelId
const getChannelPolls = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT
         pl.id AS poll_id,
         pl.question,
         pl.created_at,
         po.id AS post_id,
         u.username AS created_by,
         (SELECT COUNT(*) FROM poll_votes pv WHERE pv.poll_id = pl.id)::INT AS total_votes,
         EXISTS (
           SELECT 1 FROM poll_votes pv2
           WHERE pv2.poll_id = pl.id AND pv2.user_id = $2
         ) AS user_has_voted
       FROM polls pl
       JOIN posts po ON po.id = pl.post_id
       JOIN users u ON u.id = po.user_id
       WHERE po.channel_id = $1
       ORDER BY pl.created_at DESC
       LIMIT $3 OFFSET $4`,
      [channelId, req.user.id, limit, offset]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Poll ──────────────────────────────────────────────────────────
// DELETE /api/polls/:pollId
const deletePoll = async (req, res, next) => {
  try {
    const { pollId } = req.params;

    // Find the poll and its post
    const result = await query(
      `SELECT pl.id, po.user_id, po.channel_id
       FROM polls pl
       JOIN posts po ON po.id = pl.post_id
       WHERE pl.id = $1`,
      [pollId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Poll not found.', 404));
    }

    const { user_id, channel_id } = result.rows[0];

    if (user_id !== req.user.id && !req.user.is_admin) {
      return next(new AppError('Not authorized to delete this poll.', 403));
    }

    // Deleting the post cascades to poll, poll_options, poll_votes
    await query('DELETE FROM posts WHERE id = (SELECT post_id FROM polls WHERE id = $1)', [pollId]);

    await deleteCache(`poll:${pollId}`);
    await deleteCache(`posts:channel:${channel_id}:page:1`);

    res.status(200).json({ success: true, message: 'Poll deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createPoll, getPoll, votePoll, getChannelPolls, deletePoll };
