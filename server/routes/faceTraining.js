const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const faceTrainingController = require('../controllers/faceTrainingController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/faces')),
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

// POST /api/face-training/upload — upload face reference photos and start training
router.post('/upload', upload.array('faces', parseInt(process.env.MAX_FACE_PHOTOS) || 20), faceTrainingController.uploadAndTrain);

// GET /api/face-training/status/:trainingId
router.get('/status/:trainingId', faceTrainingController.getTrainingStatus);

// GET /api/face-training/models — list all trained face models
router.get('/models', faceTrainingController.listModels);

// DELETE /api/face-training/models/:modelId
router.delete('/models/:modelId', faceTrainingController.deleteModel);

module.exports = router;
