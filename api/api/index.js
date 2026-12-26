const server = require('../src/app');
const { conn } = require('../src/db');
const { seedDiets } = require('../src/services/diets.service');

let initPromise = null;

function ensureInitialized() {
  if (!initPromise) {
    initPromise = conn
      .sync({ force: false })
      .then(() => seedDiets())
      .catch((error) => {
        initPromise = null;
        throw error;
      });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  await ensureInitialized();
  return server(req, res);
};
