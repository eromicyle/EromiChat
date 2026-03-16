const { query } = require('../database/db');

class PollModel {
  static async findById(id) {
    const poll = await query('SELECT * FROM polls WHERE id = $1', [id]);
    if (!poll.rows[0]) return null;

    const options = await query(
      `SELECT po.*, COUNT(pv.user_id) AS vote_count
       FROM poll_options po
       LEFT JOIN poll_votes pv ON pv.option_id = po.id
       WHERE po.poll_id = $1
       GROUP BY po.id
       ORDER BY po.id ASC`,
      [id]
    );

    return { ...poll.rows[0], options: options.rows };
  }

  static async findByChannel(channelId) {
    const result = await query(
      `SELECT p.*, u.username AS creator_username
       FROM polls p
       JOIN users u ON p.creator_id = u.id
       WHERE p.channel_id = $1
       ORDER BY p.created_at DESC`,
      [channelId]
    );
    return result.rows;
  }

  static async create({ creator_id, channel_id, question, options }) {
    const pollResult = await query(
      `INSERT INTO polls (creator_id, channel_id, question, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [creator_id, channel_id, question]
    );
    const poll = pollResult.rows[0];

    for (const option of options) {
      await query(
        'INSERT INTO poll_options (poll_id, text) VALUES ($1, $2)',
        [poll.id, option]
      );
    }

    return this.findById(poll.id);
  }

  static async vote(optionId, userId) {
    const option = await query('SELECT poll_id FROM poll_options WHERE id = $1', [optionId]);
    if (!option.rows[0]) throw new Error('Option not found');

    const pollId = option.rows[0].poll_id;

    // Remove existing vote in this poll, then cast new one
    await query(
      `DELETE FROM poll_votes
       WHERE user_id = $1 AND option_id IN (
         SELECT id FROM poll_options WHERE poll_id = $2
       )`,
      [userId, pollId]
    );

    await query(
      'INSERT INTO poll_votes (option_id, user_id) VALUES ($1, $2)',
      [optionId, userId]
    );
  }

  static async hasVoted(pollId, userId) {
    const result = await query(
      `SELECT 1 FROM poll_votes pv
       JOIN poll_options po ON pv.option_id = po.id
       WHERE po.poll_id = $1 AND pv.user_id = $2`,
      [pollId, userId]
    );
    return result.rowCount > 0;
  }
}

module.exports = PollModel;
