import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:3001/api' });

export interface GenerateVideoParams {
  prompt: string;
  image?: File;
  duration?: number;
  aspectRatio?: string;
  motionStrength?: number;
}

export interface GenerateWithFaceParams extends GenerateVideoParams {
  faceModelId: string;
}

export interface Job {
  id: string;
  type: string;
  status: 'pending' | 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  prompt: string;
  imageUrl: string | null;
  predictionId: string;
  outputUrl: string | null;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FaceModel {
  id: string;
  name: string;
  triggerWord: string;
  status: 'training' | 'succeeded' | 'failed' | 'canceled';
  trainingId: string;
  imageUrls: string[];
  modelVersion: string | null;
  photoCount: number;
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export const generateVideo = async (params: GenerateVideoParams): Promise<{ jobId: string; status: string }> => {
  const form = new FormData();
  form.append('prompt', params.prompt);
  if (params.image) form.append('image', params.image);
  if (params.duration) form.append('duration', String(params.duration));
  if (params.aspectRatio) form.append('aspectRatio', params.aspectRatio);
  if (params.motionStrength != null) form.append('motionStrength', String(params.motionStrength));
  const res = await api.post('/generate/video', form);
  return res.data;
};

export const generateVideoWithFace = async (params: GenerateWithFaceParams): Promise<{ jobId: string; status: string }> => {
  const form = new FormData();
  form.append('prompt', params.prompt);
  form.append('faceModelId', params.faceModelId);
  if (params.image) form.append('image', params.image);
  if (params.duration) form.append('duration', String(params.duration));
  if (params.aspectRatio) form.append('aspectRatio', params.aspectRatio);
  const res = await api.post('/generate/video-with-face', form);
  return res.data;
};

export const getJobStatus = async (jobId: string): Promise<Job> => {
  const res = await api.get(`/generate/status/${jobId}`);
  return res.data;
};

export const listJobs = async (): Promise<Job[]> => {
  const res = await api.get('/jobs');
  return res.data;
};

export const uploadFacesAndTrain = async (files: File[], modelName: string, triggerWord: string, steps: number): Promise<{ modelId: string; trainingId: string; status: string }> => {
  const form = new FormData();
  files.forEach(f => form.append('faces', f));
  form.append('modelName', modelName);
  form.append('triggerWord', triggerWord);
  form.append('steps', String(steps));
  const res = await api.post('/face-training/upload', form);
  return res.data;
};

export const listFaceModels = async (): Promise<FaceModel[]> => {
  const res = await api.get('/face-training/models');
  return res.data;
};

export const deleteFaceModel = async (modelId: string): Promise<void> => {
  await api.delete(`/face-training/models/${modelId}`);
};
