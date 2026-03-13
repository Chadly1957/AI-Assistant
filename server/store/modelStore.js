/**
 * In-memory face model store. In production replace with a database.
 */
const models = {};

module.exports = {
  create(id, data) {
    models[id] = { id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...data };
    return models[id];
  },
  get(id) {
    return models[id] || null;
  },
  update(id, data) {
    if (!models[id]) return null;
    models[id] = { ...models[id], ...data, updatedAt: new Date().toISOString() };
    return models[id];
  },
  delete(id) {
    const model = models[id];
    delete models[id];
    return model;
  },
  list() {
    return Object.values(models).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
};
