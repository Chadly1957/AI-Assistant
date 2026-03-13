const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const generateController = require('../controllers/generateController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 50) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
  },
});

// POST /api/generate/video — text prompt or image + prompt to video
router.post('/video', upload.single('image'), generateController.generateVideo);

// POST /api/generate/video-with-face — generate video using a trained face model
router.post('/video-with-face', upload.single('image'), generateController.generateVideoWithFace);

// GET /api/generate/status/:jobId
router.get('/status/:jobId', generateController.getStatus);

module.exports = router;
