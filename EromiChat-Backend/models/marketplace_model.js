const { query } = require('../database/db');

class MarketplaceModel {
  static async findAll({ limit = 20, offset = 0 } = {}) {
    const result = await query(
      `SELECT m.*, u.username AS seller_username
       FROM marketplace_items m
       JOIN users u ON m.seller_id = u.id
       WHERE m.is_sold = false
       ORDER BY m.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await query(
      `SELECT m.*, u.username AS seller_username
       FROM marketplace_items m
       JOIN users u ON m.seller_id = u.id
       WHERE m.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({ seller_id, title, description, price, image_url }) {
    const result = await query(
      `INSERT INTO marketplace_items (seller_id, title, description, price, image_url, is_sold, created_at)
       VALUES ($1, $2, $3, $4, $5, false, NOW())
       RETURNING *`,
      [seller_id, title, description, price, image_url]
    );
    return result.rows[0];
  }

  static async markSold(id, sellerId) {
    const result = await query(
      `UPDATE marketplace_items SET is_sold = true
       WHERE id = $1 AND seller_id = $2
       RETURNING *`,
      [id, sellerId]
    );
    return result.rows[0] || null;
  }

  static async delete(id, sellerId) {
    const result = await query(
      'DELETE FROM marketplace_items WHERE id = $1 AND seller_id = $2 RETURNING id',
      [id, sellerId]
    );
    return result.rowCount > 0;
  }
}

module.exports = MarketplaceModel;
