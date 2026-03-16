const { query } = require('../database/db');

class ChannelModel {
  static async findAll() {
    const result = await query(
      'SELECT * FROM channels ORDER BY name ASC'
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await query(
      'SELECT * FROM channels WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByName(name) {
    const result = await query(
      'SELECT * FROM channels WHERE LOWER(name) = LOWER($1)',
      [name]
    );
    return result.rows[0] || null;
  }

  static async create({ name, type = 'public', description = '' }) {
    const result = await query(
      `INSERT INTO channels (name, type, description, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [name, type, description]
    );
    return result.rows[0];
  }
}

module.exports = ChannelModel;
