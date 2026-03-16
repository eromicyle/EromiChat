const { query } = require('../database/db');

class PostModel {
  static async findById(id) {
    const result = await query(
      `SELECT p.*, u.username,
         COUNT(DISTINCT c.id) AS comment_count,
         COALESCE(SUM(v.value), 0) AS vote_score
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON c.post_id = p.id
       LEFT JOIN votes v ON v.post_id = p.id
       WHERE p.id = $1
       GROUP BY p.id, u.username`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByChannel(channelId, { limit = 20, offset = 0 } = {}) {
    const result = await query(
      `SELECT p.id, p.content, p.is_anonymous, p.created_at, p.channel_id,
         CASE WHEN p.is_anonymous THEN 'Anonymous' ELSE u.username END AS author,
         COUNT(DISTINCT c.id) AS comment_count,
         COALESCE(SUM(v.value), 0) AS vote_score
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON c.post_id = p.id
       LEFT JOIN votes v ON v.post_id = p.id
       WHERE p.channel_id = $1
       GROUP BY p.id, u.username
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [channelId, limit, offset]
    );
    return result.rows;
  }

  static async create({ user_id, channel_id, content, is_anonymous = false }) {
    const result = await query(
      `INSERT INTO posts (user_id, channel_id, content, is_anonymous, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [user_id, channel_id, content, is_anonymous]
    );
    return result.rows[0];
  }

  static async delete(id, userId) {
    const result = await query(
      'DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    return result.rowCount > 0;
  }

  static async vote(postId, userId, value) {
    // value: 1 = upvote, -1 = downvote
    await query(
      `INSERT INTO votes (post_id, user_id, value)
       VALUES ($1, $2, $3)
       ON CONFLICT (post_id, user_id) DO UPDATE SET value = $3`,
      [postId, userId, value]
    );
  }

  static async addComment({ post_id, user_id, content }) {
    const result = await query(
      `INSERT INTO comments (post_id, user_id, content, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [post_id, user_id, content]
    );
    return result.rows[0];
  }

  static async getComments(postId) {
    const result = await query(
      `SELECT c.*, u.username FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC`,
      [postId]
    );
    return result.rows;
  }
}

module.exports = PostModel;
