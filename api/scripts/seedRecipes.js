require('dotenv').config();
const { conn } = require('../src/db');
const { seedDiets } = require('../src/services/diets.service');
const { syncExternalRecipes } = require('../src/services/sync.service');

async function main() {
  const force = process.argv.includes('--force');

  try {
    await conn.authenticate();
    await conn.sync({ alter: true });
    await seedDiets();

    const result = await syncExternalRecipes({ force });
    console.log('Seed recipes result:', JSON.stringify(result));
    process.exit(0);
  } catch (error) {
    console.error('Failed to seed recipes:', error);
    process.exit(1);
  }
}

main();
