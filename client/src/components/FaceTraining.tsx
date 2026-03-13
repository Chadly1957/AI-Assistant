import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { uploadFacesAndTrain, listFaceModels, deleteFaceModel, FaceModel } from '../api';
import StatusBadge from './StatusBadge';

export default function FaceTraining() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [modelName, setModelName] = useState('');
  const [triggerWord, setTriggerWord] = useState('FACEID');
  const [steps, setSteps] = useState(1000);
  const [loading, setLoading] = useState(false);
  const [models, setModels] = useState<FaceModel[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadModels = async () => {
    setRefreshing(true);
    try {
      const data = await listFaceModels();
      setModels(data);
    } catch {
      toast.error('Failed to load models');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { loadModels(); }, []);

  // Auto-refresh training models
  useEffect(() => {
    const trainingModels = models.filter(m => m.status === 'training');
    if (trainingModels.length === 0) return;
    const timer = setInterval(loadModels, 15000);
    return () => clearInterval(timer);
  }, [models]);

  const onDrop = useCallback((accepted: File[]) => {
    const newFiles = [...files, ...accepted].slice(0, 20);
    setFiles(newFiles);
    const newPreviews = newFiles.map(f => URL.createObjectURL(f));
    setPreviews(prev => { prev.forEach(p => URL.revokeObjectURL(p)); return newPreviews; });
  }, [files]);

  const removeFile = (idx: number) => {
    const newFiles = files.filter((_, i) => i !== idx);
    URL.revokeObjectURL(previews[idx]);
    const newPreviews = previews.filter((_, i) => i !== idx);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 20,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length < 2) { toast.error('Upload at least 2 face photos'); return; }
    if (!modelName.trim()) { toast.error('Enter a model name'); return; }
    if (!triggerWord.trim()) { toast.error('Enter a trigger word'); return; }

    setLoading(true);
    try {
      await uploadFacesAndTrain(files, modelName, triggerWord, steps);
      toast.success('Face training started! This takes 20–60 minutes.');
      setFiles([]);
      setPreviews([]);
      setModelName('');
      loadModels();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Training failed to start');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (modelId: string) => {
    if (!window.confirm('Delete this face model?')) return;
    try {
      await deleteFaceModel(modelId);
      toast.success('Model deleted');
      loadModels();
    } catch {
      toast.error('Failed to delete model');
    }
  };

  return (
    <div className="face-training-layout">
      <div className="panel form-panel">
        <h2>Train Face Model</h2>
        <p className="section-desc">
          Upload 5–20 clear, high-quality photos of a person's face. The model will learn the face and allow you to generate videos featuring that person.
        </p>

        <form onSubmit={handleSubmit} className="generator-form">
          <div className="form-group">
            <label>Model Name *</label>
            <input
              type="text"
              value={modelName}
              onChange={e => setModelName(e.target.value)}
              placeholder="e.g. Emma's Face Model"
              required
            />
          </div>

          <div className="form-group">
            <label>Trigger Word *</label>
            <input
              type="text"
              value={triggerWord}
              onChange={e => setTriggerWord(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
              placeholder="e.g. FACEID"
            />
            <small className="hint">This word is inserted into prompts to activate the face. Keep it unique (e.g. EMMA01).</small>
          </div>

          <div className="form-group">
            <label>Training Steps</label>
            <input
              type="range" min={500} max={3000} step={100}
              value={steps} onChange={e => setSteps(Number(e.target.value))}
            />
            <span className="range-value">{steps} steps</span>
            <small className="hint">More steps = better accuracy but longer training time. 1000 is a good default.</small>
          </div>

          <div className="form-group">
            <label>Face Photos * <span className="hint-inline">({files.length}/20 selected, min 2)</span></label>
            <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
              <input {...getInputProps()} />
              <p>📸 Drag & drop face photos or click to browse</p>
              <small>Use clear, front-facing photos with good lighting</small>
            </div>
          </div>

          {previews.length > 0 && (
            <div className="face-grid">
              {previews.map((src, idx) => (
                <div key={idx} className="face-thumb">
                  <img src={src} alt={`face-${idx}`} />
                  <button type="button" className="btn-remove-thumb" onClick={() => removeFile(idx)}>✕</button>
                </div>
              ))}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading || files.length < 2}>
            {loading ? 'Starting Training...' : '🧠 Start Face Training'}
          </button>
        </form>
      </div>

      <div className="panel models-panel">
        <div className="panel-header">
          <h2>Trained Models</h2>
          <button className="btn-refresh" onClick={loadModels} disabled={refreshing}>
            {refreshing ? '↻' : '↺'} Refresh
          </button>
        </div>

        {models.length === 0 ? (
          <div className="empty-state"><p>No face models yet. Train your first model!</p></div>
        ) : (
          <div className="model-list">
            {models.map(model => (
              <div key={model.id} className="model-card">
                <div className="model-info">
                  <div className="model-title">
                    <strong>{model.name}</strong>
                    <StatusBadge status={model.status} />
                  </div>
                  <div className="model-meta">
                    <span>Trigger: <code>{model.triggerWord}</code></span>
                    <span>{model.photoCount} photos</span>
                    <span>{new Date(model.createdAt).toLocaleDateString()}</span>
                  </div>
                  {model.status === 'training' && (
                    <p className="hint">Training in progress… check back in 20–60 minutes.</p>
                  )}
                  {model.status === 'failed' && model.error && (
                    <p className="error-text">{model.error}</p>
                  )}
                </div>
                <div className="model-actions">
                  <button className="btn-danger-sm" onClick={() => handleDelete(model.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
