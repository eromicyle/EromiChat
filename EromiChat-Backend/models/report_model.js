const { query } = require('../database/db');

class ReportModel {
  static async create({ reporter_id, target_id, target_type, reason }) {
    const result = await query(
      `INSERT INTO reports (reporter_id, target_id, target_type, reason, status, created_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW())
       RETURNING *`,
      [reporter_id, target_id, target_type, reason]
    );
    return result.rows[0];
  }

  static async findAll({ status = 'pending', limit = 50, offset = 0 } = {}) {
    const result = await query(
      `SELECT r.*, u.username AS reporter_username
       FROM reports r
       JOIN users u ON r.reporter_id = u.id
       WHERE r.status = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [status, limit, offset]
    );
    return result.rows;
  }

  static async resolve(id, resolution) {
    const result = await query(
      `UPDATE reports SET status = $1, resolved_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [resolution, id]
    );
    return result.rows[0] || null;
  }
}

module.exports = ReportModel;
