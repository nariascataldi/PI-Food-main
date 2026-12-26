const { Recipe, Diet } = require('../db');
const spoonacularService = require('./spoonacular.service');

/**
 * Fetches all recipes stored in PostgreSQL along with their associated diets.
 * @returns {Promise<Array<object>>}
 */
async function getDbRecipes() {
  return Recipe.findAll({
    include: {
      model: Diet,
      attributes: ['title'],
      through: {
        attributes: [],
      },
    },
  });
}

/**
 * Returns combined recipes from Spoonacular and the local database.
 * @returns {Promise<Array<object>>}
 */
async function getAllRecipes() {
  const [apiRecipes, dbRecipes] = await Promise.all([
    spoonacularService.fetchSpoonacularRecipes(),
    getDbRecipes(),
  ]);
  return apiRecipes.concat(dbRecipes);
}

/**
 * Filters all recipes by a case-insensitive title substring match.
 * @param {string} name
 * @returns {Promise<Array<object>>}
 */
async function getRecipesByName(name) {
  const allRecipes = await getAllRecipes();
  const needle = String(name).trim().toLowerCase();
  return allRecipes.filter((r) => r.title && r.title.toLowerCase().includes(needle));
}

/**
 * Finds a single recipe by its Spoonacular numeric ID or database UUID.
 * @param {string|number} id
 * @returns {Promise<object|null>}
 */
async function getRecipeById(id) {
  const allRecipes = await getAllRecipes();
  const target = String(id);
  const found = allRecipes.find((r) => String(r.id) === target);
  if (found) return found;

  if (/^\d+$/.test(target)) {
    try {
      return await spoonacularService.fetchSpoonacularRecipeById(target);
    } catch (error) {
      return null;
    }
  }

  return null;
}

/**
 * Parses diet names from an array or comma-separated string.
 * @param {Array<string>|string|undefined} dietInput
 * @returns {Array<string>}
 */
function parseDietNames(dietInput) {
  if (Array.isArray(dietInput)) {
    return dietInput
      .map((d) => String(d).trim().toLowerCase())
      .filter(Boolean);
  }
  if (typeof dietInput === 'string') {
    return dietInput
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

/**
 * Creates a new recipe in the database and associates matching diets.
 * @param {object} payload
 * @returns {Promise<object>}
 */
async function createRecipe(payload) {
  const {
    title,
    summary,
    healthScore,
    analyzedInstructions,
    image,
    createInDb,
    diet,
    diets,
    creditsText,
  } = payload;

  const recipeCreated = await Recipe.create({
    title,
    summary,
    healthScore,
    analyzedInstructions,
    image,
    createInDb,
    creditsText,
  });

  const dietNames = parseDietNames(diet !== undefined ? diet : diets);
  if (dietNames.length > 0) {
    const dietDb = await Diet.findAll({ where: { title: dietNames } });
    if (dietDb.length > 0) {
      await recipeCreated.addDiet(dietDb);
    }
  }

  return recipeCreated;
}

module.exports = {
  getDbRecipes,
  getAllRecipes,
  getRecipesByName,
  getRecipeById,
  createRecipe,
  parseDietNames,
};
