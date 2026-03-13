import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { generateVideo, generateVideoWithFace, listFaceModels, FaceModel } from '../api';
import { useJobPoller } from '../hooks/useJobPoller';
import StatusBadge from './StatusBadge';
import VideoPlayer from './VideoPlayer';

const ASPECT_RATIOS = ['16:9', '9:16', '1:1', '4:3'];

export default function VideoGenerator() {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [duration, setDuration] = useState(3);
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [motionStrength, setMotionStrength] = useState(127);
  const [useFaceModel, setUseFaceModel] = useState(false);
  const [selectedFaceModelId, setSelectedFaceModelId] = useState('');
  const [faceModels, setFaceModels] = useState<FaceModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  const job = useJobPoller(jobId);

  useEffect(() => {
    if (useFaceModel) {
      listFaceModels()
        .then(models => {
          const ready = models.filter(m => m.status === 'succeeded');
          setFaceModels(ready);
          if (ready.length > 0 && !selectedFaceModelId) setSelectedFaceModelId(ready[0].id);
        })
        .catch(() => toast.error('Failed to load face models'));
    }
  }, [useFaceModel]);

  const onDrop = useCallback((accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) { toast.error('Please enter a prompt'); return; }
    if (useFaceModel && !selectedFaceModelId) { toast.error('Please select a face model'); return; }

    setLoading(true);
    setJobId(null);
    try {
      let result;
      if (useFaceModel) {
        result = await generateVideoWithFace({ prompt, image: image ?? undefined, faceModelId: selectedFaceModelId, duration, aspectRatio });
      } else {
        result = await generateVideo({ prompt, image: image ?? undefined, duration, aspectRatio, motionStrength });
      }
      setJobId(result.jobId);
      toast.success('Video generation started!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const clearImage = () => {
    setImage(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  return (
    <div className="generator-layout">
      <div className="panel form-panel">
        <h2>Generate Video</h2>
        <form onSubmit={handleSubmit} className="generator-form">

          {/* Prompt */}
          <div className="form-group">
            <label>Prompt *</label>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="A woman walking on a beach at sunset, cinematic slow motion, golden hour lighting..."
              rows={4}
              required
            />
          </div>

          {/* Image Upload */}
          <div className="form-group">
            <label>Starting Image (optional)</label>
            {imagePreview ? (
              <div className="image-preview-wrapper">
                <img src={imagePreview} alt="preview" className="image-preview" />
                <button type="button" className="btn-clear" onClick={clearImage}>✕ Remove</button>
              </div>
            ) : (
              <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
                <input {...getInputProps()} />
                <p>📷 Drag & drop an image or click to browse</p>
                <small>JPG, PNG, WEBP — used as the first frame of the video</small>
              </div>
            )}
          </div>

          {/* Face Model Toggle */}
          <div className="form-group toggle-group">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={useFaceModel}
                onChange={e => setUseFaceModel(e.target.checked)}
              />
              <span className="toggle-text">Use trained face model</span>
            </label>
            {useFaceModel && (
              <div className="face-model-select">
                {faceModels.length === 0 ? (
                  <p className="hint">No trained face models available. Go to the Face Training tab to create one.</p>
                ) : (
                  <select value={selectedFaceModelId} onChange={e => setSelectedFaceModelId(e.target.value)}>
                    {faceModels.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.triggerWord})</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Advanced Settings */}
          <details className="advanced-settings">
            <summary>Advanced Settings</summary>
            <div className="advanced-inner">
              <div className="form-row">
                <div className="form-group">
                  <label>Duration (seconds)</label>
                  <input
                    type="range" min={2} max={8} step={1}
                    value={duration} onChange={e => setDuration(Number(e.target.value))}
                  />
                  <span className="range-value">{duration}s</span>
                </div>
                <div className="form-group">
                  <label>Aspect Ratio</label>
                  <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}>
                    {ASPECT_RATIOS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              {!useFaceModel && (
                <div className="form-group">
                  <label>Motion Strength <span className="hint-inline">(image-to-video only)</span></label>
                  <input
                    type="range" min={1} max={255} step={1}
                    value={motionStrength} onChange={e => setMotionStrength(Number(e.target.value))}
                  />
                  <span className="range-value">{motionStrength}</span>
                </div>
              )}
            </div>
          </details>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Submitting...' : '🎬 Generate Video'}
          </button>
        </form>
      </div>

      {/* Output Panel */}
      <div className="panel output-panel">
        <h2>Output</h2>
        {!job && !jobId && (
          <div className="empty-state">
            <p>Your generated video will appear here.</p>
          </div>
        )}
        {job && (
          <div className="job-result">
            <div className="job-meta">
              <StatusBadge status={job.status} />
              <span className="job-prompt">"{job.prompt}"</span>
            </div>

            {(job.status === 'pending' || job.status === 'starting' || job.status === 'processing') && (
              <div className="progress-indicator">
                <div className="spinner" />
                <p>Generating your video… this can take 1–5 minutes.</p>
              </div>
            )}

            {job.status === 'succeeded' && job.outputUrl && (
              <VideoPlayer url={job.outputUrl} />
            )}

            {(job.status === 'failed' || job.status === 'canceled') && (
              <div className="error-box">
                <p>Generation {job.status}: {job.error || 'Unknown error'}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
