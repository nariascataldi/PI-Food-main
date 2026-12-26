const { Recipe, Diet } = require('../db');
const spoonacularService = require('./spoonacular.service');
const dummyJsonService = require('./dummyjson.service');
const syncService = require('./sync.service');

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
 * Fetches external recipes from Spoonacular first, automatically falling back
 * to DummyJSON when API_KEY is missing, Spoonacular returns empty, or errors.
 * @returns {Promise<Array<object>>}
 */
async function fetchExternalRecipes() {
  try {
    const spoonacularRecipes = await spoonacularService.fetchSpoonacularRecipes();
    if (Array.isArray(spoonacularRecipes) && spoonacularRecipes.length > 0) {
      return spoonacularRecipes;
    }
  } catch (error) {
    // Fall back to DummyJSON if Spoonacular fails (e.g., quota/auth/network)
  }

  try {
    return await dummyJsonService.fetchDummyJsonRecipes();
  } catch (error) {
    return [];
  }
}

/**
 * Returns combined recipes using DB-first strategy:
 * ensures external recipes are lazily seeded in PostgreSQL once, then serves
 * from DB when imported recipes exist, falling back to live external fetch
 * only if no imported recipes are present in DB.
 * @returns {Promise<Array<object>>}
 */
async function getAllRecipes() {
  await syncService.ensureExternalRecipesSeeded();
  const dbRecipes = await getDbRecipes();
  const hasImportedRecipes = dbRecipes.some((r) => r.createInDb === false);

  if (hasImportedRecipes) {
    return dbRecipes;
  }

  const apiRecipes = await fetchExternalRecipes();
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
 * For numeric IDs, queries /recipes/{id}/information (cached) first to avoid
 * triggering a full 100-recipe complexSearch when unnecessary, falling back to
 * getAllRecipes() if no API key / remote result is available.
 * For non-numeric IDs (UUIDs), queries the local database directly.
 * @param {string|number} id
 * @returns {Promise<object|null>}
 */
async function getRecipeById(id) {
  const target = String(id);

  if (/^\d+$/.test(target)) {
    if (typeof Recipe.findOne === 'function') {
      try {
        const dbExternalMatch = await Recipe.findOne({
          where: { externalId: target },
          include: {
            model: Diet,
            attributes: ['title'],
            through: { attributes: [] },
          },
        });
        if (dbExternalMatch) return dbExternalMatch;
      } catch (error) {
        // Fall back to external API lookup if DB lookup fails or is unmocked
      }
    }

    try {
      const directMatch = await spoonacularService.fetchSpoonacularRecipeById(target);
      if (directMatch) return directMatch;
    } catch (error) {
      // Fall back to DummyJSON or cached/stubbed collection below
    }

    try {
      const dummyMatch = await dummyJsonService.fetchDummyJsonRecipeById(target);
      if (dummyMatch) return dummyMatch;
    } catch (error) {
      // Fall back to collection lookup below
    }

    const allRecipes = await getAllRecipes();
    return allRecipes.find((r) => String(r.id) === target || String(r.externalId) === target) || null;
  }

  const dbRecipes = await getDbRecipes();
  return dbRecipes.find((r) => String(r.id) === target) || null;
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
