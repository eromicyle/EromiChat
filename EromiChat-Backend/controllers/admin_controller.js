const { query }                          = require('../database/db');
const { AppError }                       = require('../utils/AppError');
const { getCache, setCache }             = require('../config/redis');
const { getRedis }                       = require('../config/redis');
const { invalidateUserCache }            = require('../middleware/auth_middleware');
const os                                 = require('os');

// ─── GET /api/admin/stats ────────────────────────────────────────────────────
const getAdminStats = async (req, res, next) => {
  try {
    const cached = await getCache('admin:stats');
    if (cached) return res.status(200).json({ success: true, data: cached });

    const [users, postsToday, pendingReports, bannedUsers, totalMessages, totalChannels, activity] =
      await Promise.all([
        query('SELECT COUNT(*)::int AS count FROM users'),
        query("SELECT COUNT(*)::int AS count FROM posts WHERE created_at >= CURRENT_DATE"),
        query("SELECT COUNT(*)::int AS count FROM reports WHERE status = 'pending'"),
        query('SELECT COUNT(*)::int AS count FROM users WHERE is_banned = TRUE'),
        query('SELECT COUNT(*)::int AS count FROM messages'),
        query('SELECT COUNT(*)::int AS count FROM channels'),
        query(`
          SELECT
            d::date AS date,
            COALESCE(p.cnt, 0)::int AS posts,
            COALESCE(m.cnt, 0)::int AS messages
          FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') d
          LEFT JOIN (
            SELECT created_at::date AS day, COUNT(*) AS cnt FROM posts
            WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
            GROUP BY day
          ) p ON p.day = d::date
          LEFT JOIN (
            SELECT created_at::date AS day, COUNT(*) AS cnt FROM messages
            WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
            GROUP BY day
          ) m ON m.day = d::date
          ORDER BY d::date ASC
        `),
      ]);

    const data = {
      totalUsers:     users.rows[0].count,
      postsToday:     postsToday.rows[0].count,
      pendingReports: pendingReports.rows[0].count,
      bannedUsers:    bannedUsers.rows[0].count,
      totalMessages:  totalMessages.rows[0].count,
      totalChannels:  totalChannels.rows[0].count,
      activity:       activity.rows,
    };

    await setCache('admin:stats', data, 30);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/admin/users ────────────────────────────────────────────────────
const getAdminUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = '', status = 'all' } = req.query;
    const offset = (page - 1) * limit;

    const conditions = [];
    const params     = [];
    let paramIndex   = 1;

    // Status filter
    if (status === 'active') {
      conditions.push('u.is_banned = FALSE AND u.is_admin = FALSE');
    } else if (status === 'banned') {
      conditions.push('u.is_banned = TRUE');
    } else if (status === 'admin') {
      conditions.push('u.is_admin = TRUE');
    }

    // Search filter
    if (search.trim()) {
      conditions.push(`(u.username ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR u.department ILIKE $${paramIndex})`);
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM users u ${whereClause}`,
      params
    );

    const usersResult = await query(
      `SELECT u.id, u.username, u.email, u.department, u.bio, u.avatar_url,
              u.is_admin, u.is_banned, u.is_verified, u.created_at
       FROM users u
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    res.status(200).json({
      success: true,
      data: {
        users: usersResult.rows,
        pagination: {
          total:      countResult.rows[0].total,
          page:       parseInt(page),
          limit:      parseInt(limit),
          totalPages: Math.ceil(countResult.rows[0].total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/admin/users/:userId ────────────────────────────────────────────
const getAdminUserDetail = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const result = await query(
      `SELECT u.id, u.username, u.email, u.department, u.bio, u.avatar_url, u.courses,
              u.is_admin, u.is_banned, u.is_verified, u.created_at, u.updated_at,
              (SELECT COUNT(*)::int FROM posts WHERE author_id = u.id) AS post_count,
              (SELECT COUNT(*)::int FROM reports WHERE reporter_id = u.id) AS reports_filed,
              (SELECT COUNT(*)::int FROM reports WHERE target_id = u.id::text AND target_type = 'user') AS reports_against
       FROM users u
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/admin/users/:userId/role ─────────────────────────────────────
const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { is_admin } = req.body;

    if (typeof is_admin !== 'boolean') {
      return next(new AppError('is_admin must be a boolean.', 400));
    }

    if (userId === req.user.id) {
      return next(new AppError('You cannot change your own role.', 400));
    }

    // Check target user exists and is not banned (can't promote banned user)
    const target = await query('SELECT id, username, is_banned FROM users WHERE id = $1', [userId]);
    if (target.rows.length === 0) {
      return next(new AppError('User not found.', 404));
    }
    if (is_admin && target.rows[0].is_banned) {
      return next(new AppError('Cannot promote a banned user to admin.', 400));
    }

    const result = await query(
      `UPDATE users SET is_admin = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, username, is_admin`,
      [is_admin, userId]
    );

    await invalidateUserCache(userId);
    res.status(200).json({
      success: true,
      message: is_admin
        ? `${result.rows[0].username} has been promoted to admin.`
        : `${result.rows[0].username} has been demoted from admin.`,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/admin/posts ────────────────────────────────────────────────────
const getAdminPosts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, filter = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let filterClause = '';
    if (filter === 'anonymous') {
      filterClause = 'AND p.is_anonymous = TRUE';
    } else if (filter === 'reported') {
      filterClause = "AND EXISTS (SELECT 1 FROM reports r WHERE r.target_id = p.id::text AND r.target_type = 'post' AND r.status = 'pending')";
    }

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM posts p WHERE 1=1 ${filterClause}`
    );

    const postsResult = await query(
      `SELECT p.id, p.content, p.is_anonymous, p.image_url, p.created_at,
              u.username AS author,
              c.name AS channel_name,
              COALESCE(v.upvotes, 0)::int AS upvotes,
              COALESCE(v.downvotes, 0)::int AS downvotes,
              COALESCE(cm.comment_count, 0)::int AS comment_count,
              EXISTS (
                SELECT 1 FROM reports r
                WHERE r.target_id = p.id::text AND r.target_type = 'post' AND r.status = 'pending'
              ) AS has_pending_report
       FROM posts p
       JOIN users u ON p.author_id = u.id
       JOIN channels c ON p.channel_id = c.id
       LEFT JOIN (
         SELECT post_id,
                COUNT(*) FILTER (WHERE vote_type = 1) AS upvotes,
                COUNT(*) FILTER (WHERE vote_type = -1) AS downvotes
         FROM post_votes GROUP BY post_id
       ) v ON v.post_id = p.id
       LEFT JOIN (
         SELECT post_id, COUNT(*)::int AS comment_count
         FROM comments GROUP BY post_id
       ) cm ON cm.post_id = p.id
       WHERE 1=1 ${filterClause}
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      [parseInt(limit), parseInt(offset)]
    );

    res.status(200).json({
      success: true,
      data: {
        posts: postsResult.rows,
        pagination: {
          total:      countResult.rows[0].total,
          page:       parseInt(page),
          limit:      parseInt(limit),
          totalPages: Math.ceil(countResult.rows[0].total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/admin/system ───────────────────────────────────────────────────
const getSystemInfo = async (req, res, next) => {
  try {
    // Check DB
    let dbConnected = false;
    try {
      await query('SELECT 1');
      dbConnected = true;
    } catch (_) {}

    // Check Redis
    let redisConnected = false;
    try {
      const redis = getRedis();
      if (redis) {
        await redis.ping();
        redisConnected = true;
      }
    } catch (_) {}

    // Socket.IO connected count
    let connectedSockets = 0;
    try {
      const { getIO } = require('../socket/index');
      const io = getIO();
      connectedSockets = io.engine.clientsCount || 0;
    } catch (_) {}

    const mem = process.memoryUsage();

    res.status(200).json({
      success: true,
      data: {
        uptime:           process.uptime(),
        environment:      process.env.NODE_ENV || 'development',
        nodeVersion:      process.version,
        dbConnected,
        redisConnected,
        connectedSockets,
        memory: {
          rss:      Math.round(mem.rss / 1024 / 1024),
          heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        },
        system: {
          platform: os.platform(),
          cpus:     os.cpus().length,
          totalMem: Math.round(os.totalmem() / 1024 / 1024),
          freeMem:  Math.round(os.freemem() / 1024 / 1024),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAdminUsers,
  getAdminUserDetail,
  updateUserRole,
  getAdminPosts,
  getSystemInfo,
};
