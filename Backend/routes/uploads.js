const router = require('express').Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const { protect } = require('../middleware/auth');

// 1. Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Set up Cloudinary Storage for Multer
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // Determine resource type based on file mimetype
    let resourceType = 'auto';
    if (file.mimetype.startsWith('video/')) resourceType = 'video';
    if (file.mimetype.startsWith('image/')) resourceType = 'image';

    // Generate a clean filename
    const uniqueSuffix = Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    return {
      folder: 'fullstack7_uploads',
      resource_type: resourceType,
      public_id: uniqueSuffix,
    };
  },
});

// 3. Initialize Multer (keeping your 300MB limit)
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 300 * 1024 * 1024 } 
});

// 4. Upload Route
router.post('/', protect, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // req.file.path is the secure https:// URL from Cloudinary
    // req.file.originalname and req.file.mimetype are preserved by multer
    res.json({
      url: req.file.path,
      originalName: req.file.originalname || req.file.originalname,
      mimetype: req.file.mimetype || req.file.mimetype,
      size: req.file.size || req.file.bytes,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;