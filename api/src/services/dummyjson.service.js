const axios = require('axios');
const { cacheService } = require('./cache.service');

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DUMMYJSON_RECIPES_CACHE_KEY = 'dummyjson:recipes';
const DUMMYJSON_RECIPE_BY_ID_CACHE_PREFIX = 'dummyjson:recipe:';
const DUMMYJSON_RECIPES_URL = 'https://dummyjson.com/recipes?limit=50';

function buildDummyJsonRecipeByIdUrl(id) {
  return `https://dummyjson.com/recipes/${encodeURIComponent(id)}`;
}

/**
 * Extracts normalized diet flags and diet objects from DummyJSON tags/name.
 * @param {object} recipe
 * @returns {{ vegetarian: boolean, vegan: boolean, glutenFree: boolean, diets: Array<{ title: string }> }}
 */
function extractDummyJsonDiets(recipe = {}) {
  const tags = Array.isArray(recipe.tags)
    ? recipe.tags.map((t) => String(t).trim().toLowerCase())
    : [];
  const titleLower = String(recipe.name || '').toLowerCase();

  const vegan = tags.includes('vegan') || titleLower.includes('vegan');
  const vegetarian = vegan || tags.includes('vegetarian') || titleLower.includes('vegetarian');
  const glutenFree =
    tags.includes('gluten-free') ||
    tags.includes('gluten free') ||
    titleLower.includes('gluten-free') ||
    titleLower.includes('gluten free');

  const dietSet = new Set();
  if (vegetarian) dietSet.add('vegetarian');
  if (vegan) dietSet.add('vegan');
  if (glutenFree) dietSet.add('gluten free');

  const knownDiets = [
    'dairy free',
    'ketogenic',
    'paleolithic',
    'pescatarian',
    'primal',
    'whole 30',
    'fodmap friendly',
    'lacto ovo vegetarian',
  ];
  knownDiets.forEach((diet) => {
    const hyphenated = diet.replace(/\s+/g, '-');
    if (tags.includes(diet) || tags.includes(hyphenated)) {
      dietSet.add(diet);
    }
  });

  return {
    vegetarian,
    vegan,
    glutenFree,
    diets: Array.from(dietSet).map((title) => ({ title })),
  };
}

/**
 * Builds a concise HTML-free summary string from DummyJSON recipe metadata.
 * @param {object} recipe
 * @returns {string}
 */
function buildSummary(recipe = {}) {
  const metaParts = [];
  if (recipe.cuisine) metaParts.push(`${recipe.cuisine} cuisine`);
  if (recipe.difficulty) metaParts.push(`Difficulty: ${recipe.difficulty}`);
  if (typeof recipe.prepTimeMinutes === 'number') {
    metaParts.push(`Prep: ${recipe.prepTimeMinutes} min`);
  }
  if (typeof recipe.cookTimeMinutes === 'number') {
    metaParts.push(`Cook: ${recipe.cookTimeMinutes} min`);
  }
  if (typeof recipe.servings === 'number') {
    metaParts.push(`Servings: ${recipe.servings}`);
  }
  if (typeof recipe.caloriesPerServing === 'number') {
    metaParts.push(`${recipe.caloriesPerServing} kcal/serving`);
  }

  const ingredients = Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0
    ? `Ingredients: ${recipe.ingredients.join(', ')}.`
    : '';

  return [metaParts.join(' · '), ingredients].filter(Boolean).join(' — ');
}

/**
 * Normalizes a raw DummyJSON recipe into the application's recipe shape.
 * @param {object} raw
 * @returns {object}
 */
function normalizeDummyJsonRecipe(raw = {}) {
  const { vegetarian, vegan, glutenFree, diets } = extractDummyJsonDiets(raw);
  const rating = Number(raw.rating);
  const healthScore = Number.isFinite(rating)
    ? Math.min(100, Math.max(0, Math.round(rating * 20)))
    : 75;

  return {
    id: raw.id,
    title: raw.name,
    summary: buildSummary(raw),
    creditsText: raw.cuisine ? `${raw.cuisine} Kitchen` : 'DummyJSON Recipes',
    vegetarian,
    vegan,
    glutenFree,
    diets,
    dishTypes: Array.isArray(raw.mealType)
      ? raw.mealType.map((m) => String(m).trim().toLowerCase()).filter(Boolean)
      : [],
    image: raw.image,
    healthScore,
    analyzedInstructions: Array.isArray(raw.instructions) ? raw.instructions : [],
  };
}

/**
 * Fetches recipes from DummyJSON and caches the normalized result.
 * @param {{ ttlMs?: number, forceRefresh?: boolean }} [options]
 * @returns {Promise<Array<object>>}
 */
async function fetchDummyJsonRecipes(options = {}) {
  const ttlMs = typeof options.ttlMs === 'number' ? options.ttlMs : DEFAULT_CACHE_TTL_MS;

  if (!options.forceRefresh) {
    const cached = await cacheService.get(DUMMYJSON_RECIPES_CACHE_KEY);
    if (cached) {
      return cached;
    }
  }

  const response = await axios.get(DUMMYJSON_RECIPES_URL);
  const results = Array.isArray(response?.data?.recipes) ? response.data.recipes : [];
  const normalized = results.map(normalizeDummyJsonRecipe);

  await cacheService.set(DUMMYJSON_RECIPES_CACHE_KEY, normalized, ttlMs);

  return normalized;
}

/**
 * Fetches a single recipe by numeric ID from DummyJSON with TTL caching.
 * @param {string|number} id
 * @param {{ ttlMs?: number, forceRefresh?: boolean }} [options]
 * @returns {Promise<object|null>}
 */
async function fetchDummyJsonRecipeById(id, options = {}) {
  const ttlMs = typeof options.ttlMs === 'number' ? options.ttlMs : DEFAULT_CACHE_TTL_MS;
  const cacheKey = `${DUMMYJSON_RECIPE_BY_ID_CACHE_PREFIX}${id}`;

  if (!options.forceRefresh) {
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const response = await axios.get(buildDummyJsonRecipeByIdUrl(id));
  if (!response?.data || !response.data.id) return null;

  const normalized = normalizeDummyJsonRecipe(response.data);
  await cacheService.set(cacheKey, normalized, ttlMs);

  return normalized;
}

module.exports = {
  DEFAULT_CACHE_TTL_MS,
  DUMMYJSON_RECIPES_CACHE_KEY,
  DUMMYJSON_RECIPE_BY_ID_CACHE_PREFIX,
  DUMMYJSON_RECIPES_URL,
  buildDummyJsonRecipeByIdUrl,
  extractDummyJsonDiets,
  normalizeDummyJsonRecipe,
  fetchDummyJsonRecipes,
  fetchDummyJsonRecipeById,
};
