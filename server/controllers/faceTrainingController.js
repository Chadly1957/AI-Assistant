const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const modelStore = require('../store/modelStore');
const replicateService = require('../services/replicateService');

function fileUrl(req, filePath) {
  const rel = path.relative(path.join(__dirname, '../../'), filePath).replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}/${rel}`;
}

/**
 * POST /api/face-training/upload
 * Files: faces[] (2–20 images)
 * Body: { modelName, triggerWord, steps }
 */
async function uploadAndTrain(req, res) {
  try {
    const files = req.files;
    if (!files || files.length < 2) {
      return res.status(400).json({ error: 'Upload at least 2 face photos for training' });
    }

    const { modelName = `face-model-${Date.now()}`, triggerWord = 'FACEID', steps = 1000 } = req.body;

    const imageUrls = files.map(f => fileUrl(req, f.path));

    const training = await replicateService.createFaceTraining({
      imageUrls,
      triggerWord,
      steps: parseInt(steps),
    });

    const modelId = uuidv4();
    const model = modelStore.create(modelId, {
      name: modelName,
      triggerWord,
      status: 'training',
      trainingId: training.id,
      imageUrls,
      modelVersion: null,
      photoCount: files.length,
    });

    // Poll training in background
    pollTraining(modelId, training.id);

    res.json({ modelId, trainingId: training.id, status: 'training', triggerWord });
  } catch (err) {
    console.error('uploadAndTrain error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data?.detail || err.message });
  }
}

/**
 * GET /api/face-training/status/:trainingId
 */
async function getTrainingStatus(req, res) {
  // Find model by trainingId
  const models = modelStore.list();
  const model = models.find(m => m.trainingId === req.params.trainingId);
  if (!model) return res.status(404).json({ error: 'Training not found' });
  res.json(model);
}

/**
 * GET /api/face-training/models
 */
async function listModels(req, res) {
  res.json(modelStore.list());
}

/**
 * DELETE /api/face-training/models/:modelId
 */
async function deleteModel(req, res) {
  const model = modelStore.delete(req.params.modelId);
  if (!model) return res.status(404).json({ error: 'Model not found' });
  // Optionally clean up uploaded face images
  if (model.imageUrls) {
    model.imageUrls.forEach(url => {
      const filename = path.basename(url);
      const filePath = path.join(__dirname, '../../uploads/faces', filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
  }
  res.json({ deleted: true, model });
}

async function pollTraining(modelId, trainingId, interval = 10000, maxAttempts = 180) {
  let attempts = 0;
  const timer = setInterval(async () => {
    attempts++;
    if (attempts > maxAttempts) {
      modelStore.update(modelId, { status: 'failed', error: 'Training timeout' });
      clearInterval(timer);
      return;
    }
    try {
      const training = await replicateService.getTraining(trainingId);
      if (training.status === 'succeeded') {
        const modelVersion = training.output?.version;
        modelStore.update(modelId, { status: 'succeeded', modelVersion });
        clearInterval(timer);
      } else if (training.status === 'failed' || training.status === 'canceled') {
        modelStore.update(modelId, { status: training.status, error: training.error });
        clearInterval(timer);
      } else {
        modelStore.update(modelId, { status: training.status });
      }
    } catch (err) {
      console.error('Training poll error:', err.message);
    }
  }, interval);
}

module.exports = { uploadAndTrain, getTrainingStatus, listModels, deleteModel };
