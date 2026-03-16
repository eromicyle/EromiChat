/**
 * upload_route.js  (NEW)
 *
 * POST /api/upload
 * Accepts a single image or audio file, uploads it to S3,
 * and returns the public URL.
 *
 * Add to app.js:
 *   const uploadRoute = require('./routes/upload.route');
 *   app.use('/api/upload', uploadRoute);
 */

const express          = require('express');
const router           = express.Router();
const { protect }      = require('../middleware/auth.middleware');
const { upload, uploadToS3 } = require('../utils/upload');

// POST /api/upload
// field name: 'file'
// body field: 'folder' (optional) — e.g. 'avatar', 'post', 'marketplace'
router.post(
  '/',
  protect,
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file provided.' });
      }

      const folder = req.body.folder || 'uploads';
      const allowedFolders = ['avatar', 'post', 'marketplace', 'uploads'];
      const safeFolder = allowedFolders.includes(folder) ? folder : 'uploads';

      const url = await uploadToS3(req.file, safeFolder);

      res.status(200).json({ success: true, url });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
