import React, { useState, useEffect } from 'react';
import { listJobs, Job } from '../api';
import StatusBadge from './StatusBadge';
import VideoPlayer from './VideoPlayer';

export default function JobHistory() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  useEffect(() => {
    listJobs()
      .then(setJobs)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state">Loading jobs…</div>;
  if (jobs.length === 0) return <div className="empty-state"><p>No generation jobs yet.</p></div>;

  return (
    <div className="history-layout">
      <div className="panel jobs-list-panel">
        <h2>Generation History</h2>
        <div className="job-list">
          {jobs.map(job => (
            <div
              key={job.id}
              className={`job-item ${selectedJob?.id === job.id ? 'selected' : ''}`}
              onClick={() => setSelectedJob(job)}
            >
              <div className="job-item-header">
                <StatusBadge status={job.status} />
                <span className="job-type">{job.type === 'video-generation-with-face' ? '👤 Face' : '🎬 Video'}</span>
              </div>
              <p className="job-item-prompt">{job.prompt.slice(0, 80)}{job.prompt.length > 80 ? '…' : ''}</p>
              <span className="job-item-date">{new Date(job.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel job-detail-panel">
        {selectedJob ? (
          <div>
            <h2>Job Details</h2>
            <div className="detail-meta">
              <StatusBadge status={selectedJob.status} />
              <span className="detail-id">ID: {selectedJob.id.slice(0, 8)}…</span>
            </div>
            <p className="detail-prompt">{selectedJob.prompt}</p>

            {selectedJob.imageUrl && (
              <div className="detail-section">
                <label>Input Image</label>
                <img src={selectedJob.imageUrl} alt="input" className="detail-input-img" />
              </div>
            )}

            {selectedJob.status === 'succeeded' && selectedJob.outputUrl && (
              <div className="detail-section">
                <label>Output Video</label>
                <VideoPlayer url={selectedJob.outputUrl} />
              </div>
            )}

            {selectedJob.error && (
              <div className="error-box"><p>{selectedJob.error}</p></div>
            )}
          </div>
        ) : (
          <div className="empty-state"><p>Select a job to view details.</p></div>
        )}
      </div>
    </div>
  );
}
