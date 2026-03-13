const axios = require('axios');

const BASE_URL = 'https://api.replicate.com/v1';

function headers() {
  return {
    Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Start an image-to-video or text-to-video prediction on Replicate.
 * Uses stable-video-diffusion or wan-2.1 depending on inputs.
 */
async function createVideoPrediction({ prompt, imageUrl, faceModelVersion, duration = 3, aspectRatio = '16:9', motionStrength = 127 }) {
  let model, version, input;

  if (faceModelVersion) {
    // Use the fine-tuned face model with Wan 2.1 I2V
    model = faceModelVersion;
    input = {
      prompt,
      num_frames: duration * 8,
      guidance_scale: 7.5,
      num_inference_steps: 50,
    };
    if (imageUrl) input.image = imageUrl;
  } else if (imageUrl) {
    // Stable Video Diffusion — image to video
    version = 'stability-ai/stable-video-diffusion:3f0457e4619daac51203dedb472816fd4af51f3149fa7a9e0b5ffcf1b8172438';
    input = {
      input_image: imageUrl,
      motion_bucket_id: motionStrength,
      cond_aug: 0.02,
      decoding_chunks: 8,
      video_length: duration <= 3 ? '14_frames_with_svd' : '25_frames_with_svd_xt',
    };
  } else {
    // Text-to-video via Wan 2.1
    version = 'wavespeedai/wan-2.1-t2v-480p:d9a0c00f89b7b3f6d65eba5cc31bea5f4aa7e94dda4b14fcf18d5dc9ef47c28b';
    input = {
      prompt,
      num_frames: duration * 8,
      guidance_scale: 7.5,
      num_inference_steps: 50,
      aspect_ratio: aspectRatio,
    };
  }

  const body = faceModelVersion
    ? { version: faceModelVersion, input }
    : { version, input };

  const resp = await axios.post(`${BASE_URL}/predictions`, body, { headers: headers() });
  return resp.data;
}

/**
 * Poll a prediction until it's done.
 */
async function getPrediction(predictionId) {
  const resp = await axios.get(`${BASE_URL}/predictions/${predictionId}`, { headers: headers() });
  return resp.data;
}

/**
 * Start a LoRA fine-tune training for a face model.
 * Uses ostris/flux-dev-lora-trainer on Replicate.
 */
async function createFaceTraining({ imageUrls, triggerWord, steps = 1000 }) {
  const body = {
    destination: `private-face-model-${Date.now()}`,
    input: {
      input_images: imageUrls,
      trigger_word: triggerWord,
      steps,
      lora_rank: 16,
      optimizer: 'adamw8bit',
      batch_size: 1,
      resolution: '512,768,1024',
      autocaption: true,
      caption_dropout_rate: 0.05,
    },
  };

  const resp = await axios.post(
    `${BASE_URL}/models/ostris/flux-dev-lora-trainer/versions/e440909d3512c31646ee2e0c7d6f6f4923224863a6a10c494606e79fb5844497/trainings`,
    body,
    { headers: headers() }
  );
  return resp.data;
}

/**
 * Get training status.
 */
async function getTraining(trainingId) {
  const resp = await axios.get(`${BASE_URL}/trainings/${trainingId}`, { headers: headers() });
  return resp.data;
}

module.exports = { createVideoPrediction, getPrediction, createFaceTraining, getTraining };
