const { v4: uuidv4 } = require('uuid');
const path = require('path');
const jobStore = require('../store/jobStore');
const modelStore = require('../store/modelStore');
const replicateService = require('../services/replicateService');

/**
 * Build a public URL for an uploaded file.
 */
function fileUrl(req, filePath) {
  const rel = path.relative(path.join(__dirname, '../../'), filePath).replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}/${rel}`;
}

/**
 * POST /api/generate/video
 * Body: { prompt, duration, aspectRatio, motionStrength, negativePrompt }
 * File: image (optional)
 */
async function generateVideo(req, res) {
  try {
    const { prompt, duration = 3, aspectRatio = '16:9', motionStrength = 127 } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt is required' });

    const jobId = uuidv4();
    const imageUrl = req.file ? fileUrl(req, req.file.path) : null;

    const prediction = await replicateService.createVideoPrediction({
      prompt,
      imageUrl,
      duration: parseInt(duration),
      aspectRatio,
      motionStrength: parseInt(motionStrength),
    });

    const job = jobStore.create(jobId, {
      type: 'video-generation',
      status: 'pending',
      prompt,
      imageUrl,
      predictionId: prediction.id,
      outputUrl: null,
    });

    // Poll in background
    pollPrediction(jobId, prediction.id);

    res.json({ jobId, predictionId: prediction.id, status: 'pending' });
  } catch (err) {
    console.error('generateVideo error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data?.detail || err.message });
  }
}

/**
 * POST /api/generate/video-with-face
 * Body: { prompt, faceModelId, duration, aspectRatio }
 * File: image (optional starting frame)
 */
async function generateVideoWithFace(req, res) {
  try {
    const { prompt, faceModelId, duration = 3, aspectRatio = '16:9' } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt is required' });
    if (!faceModelId) return res.status(400).json({ error: 'faceModelId is required' });

    const faceModel = modelStore.get(faceModelId);
    if (!faceModel) return res.status(404).json({ error: 'Face model not found' });
    if (faceModel.status !== 'succeeded') {
      return res.status(400).json({ error: `Face model is not ready (status: ${faceModel.status})` });
    }

    const jobId = uuidv4();
    const imageUrl = req.file ? fileUrl(req, req.file.path) : null;

    // Inject trigger word into the prompt
    const enhancedPrompt = `${faceModel.triggerWord} ${prompt}`;

    const prediction = await replicateService.createVideoPrediction({
      prompt: enhancedPrompt,
      imageUrl,
      faceModelVersion: faceModel.modelVersion,
      duration: parseInt(duration),
      aspectRatio,
    });

    const job = jobStore.create(jobId, {
      type: 'video-generation-with-face',
      status: 'pending',
      prompt: enhancedPrompt,
      faceModelId,
      imageUrl,
      predictionId: prediction.id,
      outputUrl: null,
    });

    pollPrediction(jobId, prediction.id);

    res.json({ jobId, predictionId: prediction.id, status: 'pending' });
  } catch (err) {
    console.error('generateVideoWithFace error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data?.detail || err.message });
  }
}

/**
 * GET /api/generate/status/:jobId
 */
async function getStatus(req, res) {
  const job = jobStore.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
}

/**
 * Background polling — updates job store when prediction completes.
 */
async function pollPrediction(jobId, predictionId, interval = 4000, maxAttempts = 150) {
  let attempts = 0;
  const timer = setInterval(async () => {
    attempts++;
    if (attempts > maxAttempts) {
      jobStore.update(jobId, { status: 'failed', error: 'Timeout waiting for prediction' });
      clearInterval(timer);
      return;
    }
    try {
      const prediction = await replicateService.getPrediction(predictionId);
      if (prediction.status === 'succeeded') {
        const outputUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
        jobStore.update(jobId, { status: 'succeeded', outputUrl });
        clearInterval(timer);
      } else if (prediction.status === 'failed' || prediction.status === 'canceled') {
        jobStore.update(jobId, { status: prediction.status, error: prediction.error });
        clearInterval(timer);
      } else {
        jobStore.update(jobId, { status: prediction.status });
      }
    } catch (err) {
      console.error('Poll error:', err.message);
    }
  }, interval);
}

module.exports = { generateVideo, generateVideoWithFace, getStatus };
