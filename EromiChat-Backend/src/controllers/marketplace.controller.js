const { query } = require('../database/db');
const { AppError } = require('../utils/AppError');

// ─── Get All Items ────────────────────────────────────────────────────────
// GET /api/marketplace?page=1&limit=20&search=book&min_price=100&max_price=500
const getAllItems = async (req, res, next) => {
  try {
    const page     = Math.max(1, parseInt(req.query.page)  || 1);
    const limit    = Math.min(50, parseInt(req.query.limit) || 20);
    const offset   = (page - 1) * limit;
    const search   = req.query.search   || '';
    const minPrice = req.query.min_price || null;
    const maxPrice = req.query.max_price || null;
    const isSold   = req.query.is_sold === 'true';

    const conditions = ['1=1'];
    const params = [];
    let p = 1;

    if (search) {
      conditions.push(`(m.title ILIKE $${p} OR m.description ILIKE $${p})`);
      params.push(`%${search}%`);
      p++;
    }
    if (minPrice !== null) {
      conditions.push(`m.price >= $${p}`);
      params.push(minPrice);
      p++;
    }
    if (maxPrice !== null) {
      conditions.push(`m.price <= $${p}`);
      params.push(maxPrice);
      p++;
    }

    // Always filter unsold unless explicitly asking for sold
    conditions.push(`m.is_sold = $${p}`);
    params.push(isSold);
    p++;

    const whereClause = conditions.join(' AND ');

    const itemsResult = await query(
      `SELECT
         m.id, m.title, m.description, m.price, m.image_url, m.is_sold, m.created_at,
         u.username AS seller_username
       FROM marketplace_items m
       JOIN users u ON u.id = m.seller_id
       WHERE ${whereClause}
       ORDER BY m.created_at DESC
       LIMIT $${p} OFFSET $${p + 1}`,
      [...params, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM marketplace_items m WHERE ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].count);

    res.status(200).json({
      success: true,
      data: {
        items: itemsResult.rows,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Single Item ──────────────────────────────────────────────────────
// GET /api/marketplace/:id
const getItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT
         m.id, m.title, m.description, m.price, m.image_url, m.is_sold, m.created_at, m.updated_at,
         u.username AS seller_username, u.id AS seller_id
       FROM marketplace_items m
       JOIN users u ON u.id = m.seller_id
       WHERE m.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Item not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── Create Item ──────────────────────────────────────────────────────────
// POST /api/marketplace
const createItem = async (req, res, next) => {
  try {
    const { title, description, price, image_url } = req.body;
    const seller_id = req.user.id;

    const result = await query(
      `INSERT INTO marketplace_items (seller_id, title, description, price, image_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, description, price, image_url, is_sold, created_at`,
      [seller_id, title, description, parseFloat(price), image_url || null]
    );

    res.status(201).json({
      success: true,
      message: 'Item listed successfully.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── Update Item ──────────────────────────────────────────────────────────
// PUT /api/marketplace/:id
const updateItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, price, image_url } = req.body;
    const userId = req.user.id;

    // Ownership check
    const existing = await query(
      'SELECT seller_id FROM marketplace_items WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('Item not found.', 404));
    }
    if (existing.rows[0].seller_id !== userId && !req.user.is_admin) {
      return next(new AppError('You are not allowed to edit this item.', 403));
    }

    const result = await query(
      `UPDATE marketplace_items
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           image_url = COALESCE($4, image_url),
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, title, description, price, image_url, is_sold, updated_at`,
      [title || null, description || null, price ? parseFloat(price) : null, image_url || null, id]
    );

    res.status(200).json({
      success: true,
      message: 'Item updated.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── Mark as Sold ─────────────────────────────────────────────────────────
// PATCH /api/marketplace/:id/sold
const markAsSold = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await query(
      'SELECT seller_id, is_sold FROM marketplace_items WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('Item not found.', 404));
    }
    if (existing.rows[0].seller_id !== userId) {
      return next(new AppError('Only the seller can mark this item as sold.', 403));
    }
    if (existing.rows[0].is_sold) {
      return next(new AppError('Item is already marked as sold.', 400));
    }

    await query(
      'UPDATE marketplace_items SET is_sold = TRUE, updated_at = NOW() WHERE id = $1',
      [id]
    );

    res.status(200).json({ success: true, message: 'Item marked as sold.' });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Item ──────────────────────────────────────────────────────────
// DELETE /api/marketplace/:id
const deleteItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await query(
      'SELECT seller_id FROM marketplace_items WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return next(new AppError('Item not found.', 404));
    }
    if (existing.rows[0].seller_id !== userId && !req.user.is_admin) {
      return next(new AppError('You are not allowed to delete this item.', 403));
    }

    await query('DELETE FROM marketplace_items WHERE id = $1', [id]);

    res.status(200).json({ success: true, message: 'Item deleted.' });
  } catch (error) {
    next(error);
  }
};

// ─── Get My Listings ──────────────────────────────────────────────────────
// GET /api/marketplace/my-listings
const getMyListings = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, title, description, price, image_url, is_sold, created_at, updated_at
       FROM marketplace_items
       WHERE seller_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllItems,
  getItem,
  createItem,
  updateItem,
  markAsSold,
  deleteItem,
  getMyListings,
};
