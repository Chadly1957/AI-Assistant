# AI Photo-to-Video Generator

An AI-powered application that generates videos from text prompts or images, with optional face-reference training to make videos feature a specific person's likeness.

## Features

- **Text-to-Video** — Generate videos from descriptive text prompts using Wan 2.1
- **Image-to-Video** — Upload a photo as the starting frame and animate it with Stable Video Diffusion
- **Face Training** — Upload 2–20 face photos to fine-tune a LoRA model (via Replicate). Once trained, use that model to generate videos featuring that person
- **Job History** — Track all generation jobs with status polling and video download
- **Dark UI** — Clean, responsive interface

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript |
| Backend | Node.js + Express |
| Video Generation | Replicate API (Wan 2.1 / Stable Video Diffusion) |
| Face Training | Replicate LoRA training (ostris/flux-dev-lora-trainer) |
| File Handling | Multer |

## Getting Started

### 1. Clone and install

```bash
git clone <repo>
cd ai-photo-video-generator
npm run install:all
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env and add your REPLICATE_API_TOKEN
```

Get a Replicate API token at [replicate.com](https://replicate.com).

### 3. Run development servers

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/generate/video` | Start text/image-to-video generation |
| POST | `/api/generate/video-with-face` | Generate video using a trained face model |
| GET  | `/api/generate/status/:jobId` | Poll generation job status |
| POST | `/api/face-training/upload` | Upload faces and start LoRA training |
| GET  | `/api/face-training/status/:trainingId` | Poll training status |
| GET  | `/api/face-training/models` | List all trained face models |
| DELETE | `/api/face-training/models/:modelId` | Delete a face model |
| GET  | `/api/jobs` | List all generation jobs |

## Face Training Tips

- Use **5–20 high-quality, clear photos** for best results
- Vary angles: front, slight left/right profiles
- Good lighting, no heavy shadows
- Avoid sunglasses or face coverings
- Training takes **20–60 minutes** on Replicate

## Generate Video Tips

- Be descriptive: lighting, camera movement, mood, style
- Example: `"A woman walking on a cobblestone street in Paris at golden hour, shallow depth of field, cinematic"`
- Adjust **Motion Strength** (image-to-video): lower = subtle movement, higher = lots of motion
- Use **Duration** 2–4s for best quality; longer clips take more processing time

## Environment Variables

| Variable | Description |
|----------|-------------|
| `REPLICATE_API_TOKEN` | Your Replicate API key (required) |
| `PORT` | Server port (default: 3001) |
| `MAX_FILE_SIZE_MB` | Max upload size in MB (default: 50) |
| `MAX_FACE_PHOTOS` | Max face photos per training (default: 20) |
