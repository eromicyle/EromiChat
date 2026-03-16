/**
 * post_controller.js  (FIXED — @mentions integrated)
 *
 * FIX: processMentions() is now called after createPost and addComment.
 * Any @username found in post/comment content triggers a mention notification
 * to the mentioned user (if they exist and are not banned).
 *
 * All previous privacy fixes from Batch 001 are preserved.
 * All SOCKET_EVENTS constants preserved from Batch 001.
 */

const { query, getClient }   = require('../database/db');
const { AppError }           = require('../utils/AppError');
const { getIO }              = require('../socket/index');
const { setCache, getCache, deleteCache } = require('../config/redis');
const {
  notifyNewComment,
  notifyPostVote,
  processMentions,           // ✅ NEW
} = require('../services/notification.service');
const { SOCKET_EVENTS }      = require('../../shared/socketEvents');

// ─── Get Posts in a Channel ────────────────────────────────────────────────
const getChannelPosts = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const cacheKey = `posts:channel:${channelId}:page:${page}`;
    const cached   = await getCache(cacheKey);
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
        page:  parseInt(page),
        limit: parseInt(limit),
      },
    };

    await setCache(cacheKey, response, 60);
    res.status(200).json({ success: true, ...response });
  } catch (error) {
    next(error);
  }
};

// ─── Create Post ───────────────────────────────────────────────────────────
const createPost = async (req, res, next) => {
  try {
    const { channelId, content, is_anonymous = false } = req.body;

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
    await deleteCache(`posts:channel:${channelId}:page:1`);

    try {
      const io = getIO();
      io.to(`channel:${channelId}`).emit(SOCKET_EVENTS.NEW_POST, {
        ...post,
        username:      is_anonymous ? null : req.user.username,
        comment_count: 0,
      });
    } catch (_) {}

    // ✅ FIX: process @mentions — only if post is not anonymous
    // Anonymous posts get no mention notifications (would expose author identity)
    if (!is_anonymous) {
      processMentions(content.trim(), req.user.id, req.user.username, post.id)
        .catch((e) => console.error('[Post] mention processing failed:', e.message));
    }

    res.status(201).json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Post ───────────────────────────────────────────────────────────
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

// ─── Vote on Post ──────────────────────────────────────────────────────────
const votePost = async (req, res, next) => {
  const client = await getClient();
  try {
    const { postId }   = req.params;
    const { vote_type } = req.body;

    if (!['up', 'down'].includes(vote_type)) {
      return next(new AppError("vote_type must be 'up' or 'down'.", 400));
    }

    await client.query('BEGIN');

    const existing = await client.query(
      'SELECT id, vote_type FROM post_votes WHERE post_id = $1 AND user_id = $2',
      [postId, req.user.id]
    );

    if (existing.rows.length > 0) {
      const prev = existing.rows[0].vote_type;
      if (prev === vote_type) {
        await client.query('DELETE FROM post_votes WHERE id = $1', [existing.rows[0].id]);
        const col = vote_type === 'up' ? 'upvotes' : 'downvotes';
        await client.query(
          `UPDATE posts SET ${col} = GREATEST(0, ${col} - 1) WHERE id = $1`, [postId]
        );
      } else {
        await client.query(
          'UPDATE post_votes SET vote_type = $1 WHERE id = $2', [vote_type, existing.rows[0].id]
        );
        const addCol = vote_type === 'up' ? 'upvotes' : 'downvotes';
        const subCol = vote_type === 'up' ? 'downvotes' : 'upvotes';
        await client.query(
          `UPDATE posts SET ${addCol} = ${addCol} + 1, ${subCol} = GREATEST(0, ${subCol} - 1) WHERE id = $1`,
          [postId]
        );
      }
    } else {
      await client.query(
        'INSERT INTO post_votes (post_id, user_id, vote_type) VALUES ($1, $2, $3)',
        [postId, req.user.id, vote_type]
      );
      const col = vote_type === 'up' ? 'upvotes' : 'downvotes';
      await client.query(`UPDATE posts SET ${col} = ${col} + 1 WHERE id = $1`, [postId]);
    }

    await client.query('COMMIT');

    const updated = await query(
      `SELECT
         p.upvotes,
         p.downvotes,
         p.user_id      AS internal_owner_id,
         p.is_anonymous AS internal_is_anon
       FROM posts p WHERE p.id = $1`,
      [postId]
    );

    const { upvotes, downvotes, internal_owner_id, internal_is_anon } = updated.rows[0];

    if (!internal_is_anon && internal_owner_id && internal_owner_id !== req.user.id) {
      await notifyPostVote(internal_owner_id, req.user.username, vote_type, postId);
    }

    res.status(200).json({ success: true, data: { upvotes, downvotes } });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ─── Add Comment ───────────────────────────────────────────────────────────
const addComment = async (req, res, next) => {
  try {
    const { postId }                  = req.params;
    const { content, is_anonymous = false } = req.body;

    const post = await query(
      'SELECT id, channel_id, user_id, is_anonymous FROM posts WHERE id = $1',
      [postId]
    );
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

    try {
      const io = getIO();
      io.to(`user:${post.rows[0].user_id}`).emit(SOCKET_EVENTS.NEW_COMMENT, {
        postId,
        comment: {
          ...comment,
          username: is_anonymous ? null : req.user.username,
        },
      });
    } catch (_) {}

    // Notify post author (skip if anonymous or self-comment)
    if (!is_anonymous && post.rows[0].user_id !== req.user.id) {
      await notifyNewComment(post.rows[0].user_id, req.user.username, postId);
    }

    // ✅ FIX: process @mentions in comment — only if not anonymous
    if (!is_anonymous) {
      processMentions(content.trim(), req.user.id, req.user.username, postId)
        .catch((e) => console.error('[Comment] mention processing failed:', e.message));
    }

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

// ─── Get Comments for Post ─────────────────────────────────────────────────
const getPostComments = async (req, res, next) => {
  try {
    const { postId }              = req.params;
    const { page = 1, limit = 30 } = req.query;
    const offset                  = (page - 1) * limit;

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
