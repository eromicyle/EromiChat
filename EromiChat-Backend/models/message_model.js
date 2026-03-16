const { query } = require('../database/db');

const MESSAGE_EXPIRY_DAYS = 45;

class MessageModel {
  static async getConversation(userA, userB, { limit = 50, offset = 0 } = {}) {
    const result = await query(
      `SELECT m.*, u.username AS sender_username
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE ((m.sender_id = $1 AND m.receiver_id = $2)
          OR  (m.sender_id = $2 AND m.receiver_id = $1))
         AND m.created_at > NOW() - INTERVAL '${MESSAGE_EXPIRY_DAYS} days'
       ORDER BY m.created_at ASC
       LIMIT $3 OFFSET $4`,
      [userA, userB, limit, offset]
    );
    return result.rows;
  }

  static async getInbox(userId) {
    // Returns latest message per conversation partner
    const result = await query(
      `SELECT DISTINCT ON (partner_id)
         CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS partner_id,
         m.content, m.created_at, u.username AS partner_username
       FROM messages m
       JOIN users u ON u.id = CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END
       WHERE (m.sender_id = $1 OR m.receiver_id = $1)
         AND m.created_at > NOW() - INTERVAL '${MESSAGE_EXPIRY_DAYS} days'
       ORDER BY partner_id, m.created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  static async send({ sender_id, receiver_id, content }) {
    const result = await query(
      `INSERT INTO messages (sender_id, receiver_id, content, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [sender_id, receiver_id, content]
    );
    return result.rows[0];
  }

  static async sendVoice({ sender_id, receiver_id, audio_url }) {
    const result = await query(
      `INSERT INTO voice_messages (sender_id, receiver_id, audio_url, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [sender_id, receiver_id, audio_url]
    );
    return result.rows[0];
  }

  static async purgeExpired() {
    const result = await query(
      `DELETE FROM messages
       WHERE created_at < NOW() - INTERVAL '${MESSAGE_EXPIRY_DAYS} days'
       RETURNING id`
    );
    return result.rowCount;
  }
}

module.exports = MessageModel;
