const { query, getClient } = require('../database/db');
const { AppError } = require('../utils/AppError');
const { getIO } = require('../socket');
const { setCache, getCache, deleteCache } = require('../config/redis');

// ─── Get Posts in a Channel ───────────────────────────────────────────────
const getChannelPosts = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const cacheKey = `posts:channel:${channelId}:page:${page}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.status(200).json({ success: true, ...cached });

    const result = await query(
      `SELECT
         p.id,
         p.content,
         p.is_anonymous,
         p.upvotes,
         p.downvotes,
         p.created_at,
         CASE WHEN p.is_anonymous THEN NULL ELSE u.username END AS username,
         COUNT(c.id) AS comment_count
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.channel_id = $1
       GROUP BY p.id, u.username
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [channelId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM posts WHERE channel_id = $1',
      [channelId]
    );

    const response = {
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
      },
    };

    await setCache(cacheKey, response, 60); // 1 min cache
    res.status(200).json({ success: true, ...response });
  } catch (error) {
    next(error);
  }
};

// ─── Create Post ──────────────────────────────────────────────────────────
const createPost = async (req, res, next) => {
  try {
    const { channelId, content, is_anonymous = false } = req.body;

    // Verify channel exists
    const channel = await query('SELECT id, type FROM channels WHERE id = $1', [channelId]);
    if (channel.rows.length === 0) {
      return next(new AppError('Channel not found.', 404));
    }

    const result = await query(
      `INSERT INTO posts (user_id, channel_id, content, is_anonymous)
       VALUES ($1, $2, $3, $4)
       RETURNING id, content, is_anonymous, upvotes, downvotes, created_at`,
      [req.user.id, channelId, content.trim(), is_anonymous]
    );

    const post = result.rows[0];

    // Bust channel posts cache
    await deleteCache(`posts:channel:${channelId}:page:1`);

    // Broadcast to channel room via Socket.IO
    try {
      const io = getIO();
      io.to(`channel:${channelId}`).emit('new_post', {
        ...post,
        username: is_anonymous ? null : req.user.username,
        comment_count: 0,
      });
    } catch (_) { /* socket not critical */ }

    res.status(201).json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Post ──────────────────────────────────────────────────────────
const deletePost = async (req, res, next) => {
  try {
    const { postId } = req.params;

    const post = await query('SELECT user_id, channel_id FROM posts WHERE id = $1', [postId]);
    if (post.rows.length === 0) {
      return next(new AppError('Post not found.', 404));
    }

    const isOwner = post.rows[0].user_id === req.user.id;
    if (!isOwner && !req.user.is_admin) {
      return next(new AppError('Not authorized to delete this post.', 403));
    }

    await query('DELETE FROM posts WHERE id = $1', [postId]);
    await deleteCache(`posts:channel:${post.rows[0].channel_id}:page:1`);

    res.status(200).json({ success: true, message: 'Post deleted.' });
  } catch (error) {
    next(error);
  }
};

// ─── Vote on Post ─────────────────────────────────────────────────────────
const votePost = async (req, res, next) => {
  const client = await getClient();
  try {
    const { postId } = req.params;
    const { vote_type } = req.body; // 'up' or 'down'

    if (!['up', 'down'].includes(vote_type)) {
      return next(new AppError("vote_type must be 'up' or 'down'.", 400));
    }

    await client.query('BEGIN');

    // Check existing vote
    const existing = await client.query(
      'SELECT id, vote_type FROM post_votes WHERE post_id = $1 AND user_id = $2',
      [postId, req.user.id]
    );

    if (existing.rows.length > 0) {
      const prev = existing.rows[0].vote_type;

      if (prev === vote_type) {
        // Remove vote (toggle off)
        await client.query('DELETE FROM post_votes WHERE id = $1', [existing.rows[0].id]);
        const col = vote_type === 'up' ? 'upvotes' : 'downvotes';
        await client.query(`UPDATE posts SET ${col} = GREATEST(0, ${col} - 1) WHERE id = $1`, [postId]);
      } else {
        // Switch vote
        await client.query(
          'UPDATE post_votes SET vote_type = $1 WHERE id = $2',
          [vote_type, existing.rows[0].id]
        );
        const addCol = vote_type === 'up' ? 'upvotes' : 'downvotes';
        const subCol = vote_type === 'up' ? 'downvotes' : 'upvotes';
        await client.query(
          `UPDATE posts SET ${addCol} = ${addCol} + 1, ${subCol} = GREATEST(0, ${subCol} - 1) WHERE id = $1`,
          [postId]
        );
      }
    } else {
      // New vote
      await client.query(
        'INSERT INTO post_votes (post_id, user_id, vote_type) VALUES ($1, $2, $3)',
        [postId, req.user.id, vote_type]
      );
      const col = vote_type === 'up' ? 'upvotes' : 'downvotes';
      await client.query(`UPDATE posts SET ${col} = ${col} + 1 WHERE id = $1`, [postId]);
    }

    await client.query('COMMIT');

    const updated = await query('SELECT upvotes, downvotes FROM posts WHERE id = $1', [postId]);
    res.status(200).json({ success: true, data: updated.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ─── Add Comment ──────────────────────────────────────────────────────────
const addComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, is_anonymous = false } = req.body;

    const post = await query('SELECT id, channel_id, user_id FROM posts WHERE id = $1', [postId]);
    if (post.rows.length === 0) {
      return next(new AppError('Post not found.', 404));
    }

    const result = await query(
      `INSERT INTO comments (post_id, user_id, content, is_anonymous)
       VALUES ($1, $2, $3, $4)
       RETURNING id, content, is_anonymous, created_at`,
      [postId, req.user.id, content.trim(), is_anonymous]
    );

    const comment = result.rows[0];

    // Notify post author if not anonymous
    try {
      const io = getIO();
      io.to(`user:${post.rows[0].user_id}`).emit('new_comment', {
        postId,
        comment: {
          ...comment,
          username: is_anonymous ? null : req.user.username,
        },
      });
    } catch (_) { /* socket not critical */ }

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

// ─── Get Comments for Post ────────────────────────────────────────────────
const getPostComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT
         c.id,
         c.content,
         c.is_anonymous,
         c.created_at,
         CASE WHEN c.is_anonymous THEN NULL ELSE u.username END AS username
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { getChannelPosts, createPost, deletePost, votePost, addComment, getPostComments };
