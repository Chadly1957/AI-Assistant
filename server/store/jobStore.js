/**
 * In-memory job store. In production replace with Redis or a database.
 */
const jobs = {};

module.exports = {
  create(id, data) {
    jobs[id] = { id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...data };
    return jobs[id];
  },
  get(id) {
    return jobs[id] || null;
  },
  update(id, data) {
    if (!jobs[id]) return null;
    jobs[id] = { ...jobs[id], ...data, updatedAt: new Date().toISOString() };
    return jobs[id];
  },
  delete(id) {
    const job = jobs[id];
    delete jobs[id];
    return job;
  },
  list() {
    return Object.values(jobs).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
};
