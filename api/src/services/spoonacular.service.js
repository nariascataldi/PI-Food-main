const axios = require('axios');
const { API_KEY, API_RECIPES_INFO, API_INFORMATION } = require('../utils/config');
const { cacheService } = require('./cache.service');

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const RECIPES_CACHE_KEY = 'spoonacular:recipes';

/**
 * Extracts normalized, deduplicated diet objects and boolean diet flags
 * from a Spoonacular recipe payload.
 * @param {object} recipe
 * @returns {{ vegetarian: boolean, vegan: boolean, glutenFree: boolean, diets: Array<{ title: string }> }}
 */
function extractDiets(recipe = {}) {
  const vegetarian = Boolean(recipe.vegetarian);
  const vegan = Boolean(recipe.vegan);
  const glutenFree = Boolean(recipe.glutenFree);

  const dietSet = new Set();

  if (Array.isArray(recipe.diets)) {
    recipe.diets.forEach((d) => {
      if (typeof d === 'string' && d.trim()) {
        dietSet.add(d.trim().toLowerCase());
      } else if (d && typeof d.title === 'string' && d.title.trim()) {
        dietSet.add(d.title.trim().toLowerCase());
      }
    });
  }

  if (vegetarian) dietSet.add('vegetarian');
  if (vegan) dietSet.add('vegan');
  if (glutenFree) dietSet.add('gluten free');

  return {
    vegetarian,
    vegan,
    glutenFree,
    diets: Array.from(dietSet).map((title) => ({ title })),
  };
}

/**
 * Normalizes a raw Spoonacular recipe object into the application's recipe shape.
 * @param {object} elApi
 * @returns {object}
 */
function normalizeSpoonacularRecipe(elApi) {
  const { vegetarian, vegan, glutenFree, diets } = extractDiets(elApi);

  const analyzedInstructions =
    Array.isArray(elApi.analyzedInstructions) &&
    elApi.analyzedInstructions.length > 0 &&
    Array.isArray(elApi.analyzedInstructions[0].steps)
      ? elApi.analyzedInstructions[0].steps.map((s) => s.step)
      : [];

  return {
    id: elApi.id,
    title: elApi.title,
    summary: elApi.summary,
    creditsText: elApi.creditsText || null,
    vegetarian,
    vegan,
    glutenFree,
    diets,
    dishTypes: Array.isArray(elApi.dishTypes) ? elApi.dishTypes : [],
    image: elApi.image,
    healthScore: elApi.healthScore,
    analyzedInstructions,
  };
}

/**
 * Fetches up to 100 recipes from Spoonacular with an in-memory TTL cache.
 * Returns an empty array if API_KEY is missing.
 * @param {{ ttlMs?: number, forceRefresh?: boolean }} [options]
 * @returns {Promise<Array<object>>}
 */
async function fetchSpoonacularRecipes(options = {}) {
  const ttlMs = typeof options.ttlMs === 'number' ? options.ttlMs : DEFAULT_CACHE_TTL_MS;

  if (!options.forceRefresh) {
    const cached = await cacheService.get(RECIPES_CACHE_KEY);
    if (cached) {
      return cached;
    }
  }

  if (!API_KEY && !process.env.API_KEY) {
    return [];
  }

  const url = process.env.API_KEY
    ? `https://api.spoonacular.com/recipes/complexSearch?apiKey=${process.env.API_KEY}&number=100&addRecipeInformation=true`
    : API_RECIPES_INFO;

  const response = await axios.get(url);
  const results = Array.isArray(response?.data?.results) ? response.data.results : [];
  const normalized = results.map(normalizeSpoonacularRecipe);

  await cacheService.set(RECIPES_CACHE_KEY, normalized, ttlMs);

  return normalized;
}

/**
 * Fetches a single recipe by numeric Spoonacular ID.
 * @param {string|number} id
 * @returns {Promise<object|null>}
 */
async function fetchSpoonacularRecipeById(id) {
  const apiKey = process.env.API_KEY || API_KEY;
  if (!apiKey) return null;

  const url = API_INFORMATION.replace('{id}', id).replace(API_KEY, apiKey);
  const response = await axios.get(url);
  if (!response?.data) return null;
  return normalizeSpoonacularRecipe(response.data);
}

/**
 * Clears the Spoonacular recipes cache (in-memory and Redis if configured).
 */
function clearCache() {
  return cacheService.clear();
}

module.exports = {
  DEFAULT_CACHE_TTL_MS,
  RECIPES_CACHE_KEY,
  extractDiets,
  normalizeSpoonacularRecipe,
  fetchSpoonacularRecipes,
  fetchSpoonacularRecipeById,
  clearCache,
};
