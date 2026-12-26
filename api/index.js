const server = require('./src/app.js');
const { conn } = require('./src/db.js');
const { BACKEND_PORT } = require('./src/utils/config/index.js');
const { seedDiets } = require('./src/services/diets.service');
require('dotenv').config();

const boolean = false;

// Syncing all the models at once.
conn.sync({ force: boolean }).then(async () => {
  try {
    await seedDiets();
  } catch (error) {
    console.error('Error seeding diets:', error);
  }

  server.listen(process.env.PORT || BACKEND_PORT, () => {
    if (!boolean) {
      console.log(`It's listening at ${BACKEND_PORT}, recuerda setear el force a true`); // eslint-disable-line no-console
    } else {
      console.log(`Running at ${BACKEND_PORT}`);
    }
  });
});
