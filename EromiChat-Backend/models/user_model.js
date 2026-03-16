const { query } = require('../database/db');

class UserModel {
  static async findById(id) {
    const result = await query(
      'SELECT id, username, bio, courses, department, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByEmail(email) {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  static async findByUsername(username) {
    const result = await query(
      'SELECT id, username, bio, courses, department, created_at FROM users WHERE username = $1',
      [username]
    );
    return result.rows[0] || null;
  }

  static async create({ email, username, password_hash }) {
    const result = await query(
      `INSERT INTO users (email, username, password_hash, is_verified, created_at)
       VALUES ($1, $2, $3, false, NOW())
       RETURNING id, email, username, created_at`,
      [email, username, password_hash]
    );
    return result.rows[0];
  }

  static async updateProfile(id, { bio, courses, department }) {
    const result = await query(
      `UPDATE users SET bio = $1, courses = $2, department = $3
       WHERE id = $4
       RETURNING id, username, bio, courses, department`,
      [bio, courses, department, id]
    );
    return result.rows[0] || null;
  }

  static async verifyEmail(id) {
    await query('UPDATE users SET is_verified = true WHERE id = $1', [id]);
  }

  static async ban(id) {
    await query('UPDATE users SET is_banned = true WHERE id = $1', [id]);
  }

  static async isBanned(id) {
    const result = await query('SELECT is_banned FROM users WHERE id = $1', [id]);
    return result.rows[0]?.is_banned || false;
  }
}

module.exports = UserModel;
