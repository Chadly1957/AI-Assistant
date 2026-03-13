const jobStore = require('../store/jobStore');

async function listJobs(req, res) {
  res.json(jobStore.list());
}

async function getJob(req, res) {
  const job = jobStore.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
}

async function deleteJob(req, res) {
  const job = jobStore.delete(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json({ deleted: true });
}

module.exports = { listJobs, getJob, deleteJob };
