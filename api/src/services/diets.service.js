const { Diet } = require('../db');
const spoonacularService = require('./spoonacular.service');

const FALLBACK_DIETS = [
  'gluten free',
  'ketogenic',
  'vegetarian',
  'lacto-vegetarian',
  'ovo-vegetarian',
  'lacto ovo vegetarian',
  'vegan',
  'pescetarian',
  'paleolithic',
  'primal',
  'low fodmap',
  'whole 30',
  'dairy free',
];

/**
 * Seeds the Diet table using Spoonacular recipes if available,
 * falling back to the standard Spoonacular diet list when API_KEY is missing or fails.
 * @returns {Promise<Array<string>>}
 */
async function seedDiets() {
  let dietTitles = [];

  try {
    const recipes = await spoonacularService.fetchSpoonacularRecipes();
    if (Array.isArray(recipes) && recipes.length > 0) {
      const unique = new Set(
        recipes.flatMap((r) => (Array.isArray(r.diets) ? r.diets.map((d) => d.title) : []))
      );
      dietTitles = Array.from(unique);
    }
  } catch (error) {
    dietTitles = [];
  }

  if (dietTitles.length === 0) {
    dietTitles = [...FALLBACK_DIETS];
  }

  await Promise.all(
    dietTitles.map((title) =>
      Diet.findOrCreate({
        where: { title },
      })
    )
  );

  return dietTitles;
}

/**
 * Returns all diets stored in the database.
 * @returns {Promise<Array<object>>}
 */
async function getAllDiets() {
  return Diet.findAll();
}

module.exports = {
  FALLBACK_DIETS,
  seedDiets,
  getAllDiets,
};
