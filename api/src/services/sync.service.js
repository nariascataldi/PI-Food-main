const { Recipe, Diet } = require('../db');
const spoonacularService = require('./spoonacular.service');
const dummyJsonService = require('./dummyjson.service');

let inFlightSyncPromise = null;

/**
 * Fetches external recipes from Spoonacular (if API_KEY is set and succeeds)
 * or DummyJSON as fallback, returning both the normalized recipes and source name.
 * @returns {Promise<{ source: string|null, recipes: Array<object> }>}
 */
async function fetchSourceRecipes() {
  try {
    const spoonacularRecipes = await spoonacularService.fetchSpoonacularRecipes();
    if (Array.isArray(spoonacularRecipes) && spoonacularRecipes.length > 0) {
      return { source: 'spoonacular', recipes: spoonacularRecipes };
    }
  } catch (error) {
    // Fall back to DummyJSON if Spoonacular fails
  }

  try {
    const dummyRecipes = await dummyJsonService.fetchDummyJsonRecipes();
    if (Array.isArray(dummyRecipes) && dummyRecipes.length > 0) {
      return { source: 'dummyjson', recipes: dummyRecipes };
    }
  } catch (error) {
    // Ignore and return empty
  }

  return { source: null, recipes: [] };
}

/**
 * Ensures all referenced diet titles exist in the Diet table and returns a title->instance map.
 * @param {Array<object>} recipes
 * @returns {Promise<Map<string, object>>}
 */
async function ensureDietsMap(recipes) {
  const dietTitles = new Set();
  recipes.forEach((recipe) => {
    if (Array.isArray(recipe.diets)) {
      recipe.diets.forEach((d) => {
        const title = typeof d === 'string' ? d.trim().toLowerCase() : d?.title?.trim().toLowerCase();
        if (title) dietTitles.add(title);
      });
    }
  });

  const dietMap = new Map();
  for (const title of dietTitles) {
    const [diet] = await Diet.findOrCreate({ where: { title } });
    dietMap.set(title, diet);
  }
  return dietMap;
}

/**
 * Imports external recipes into PostgreSQL with `createInDb: false` and unique `externalId`.
 * Idempotent: skips if external recipes already exist unless `force: true`.
 * @param {{ force?: boolean }} [options]
 * @returns {Promise<{ skipped: boolean, source: string|null, syncedCount: number, existingCount?: number }>}
 */
async function syncExternalRecipes(options = {}) {
  const force = Boolean(options.force);

  if (!force) {
    const existingCount = await Recipe.count({ where: { createInDb: false } });
    if (existingCount > 0) {
      return { skipped: true, source: null, syncedCount: 0, existingCount };
    }
  }

  const { source, recipes } = await fetchSourceRecipes();
  if (!recipes.length) {
    return { skipped: false, source: null, syncedCount: 0 };
  }

  const dietMap = await ensureDietsMap(recipes);
  let syncedCount = 0;

  for (const item of recipes) {
    const externalId = String(item.id);
    const parsedScore = Number(item.healthScore);
    const healthScore = Number.isFinite(parsedScore)
      ? Math.min(100, Math.max(0, Math.round(parsedScore)))
      : null;

    const payload = {
      title: item.title,
      summary: item.summary || item.title,
      creditsText: item.creditsText || null,
      healthScore,
      analyzedInstructions: Array.isArray(item.analyzedInstructions) ? item.analyzedInstructions : [],
      image: item.image || undefined,
      createInDb: false,
      externalId,
      source: source || 'external',
      dishTypes: Array.isArray(item.dishTypes) ? item.dishTypes : [],
    };

    let record = await Recipe.findOne({ where: { externalId } });
    if (record) {
      if (force) {
        await record.update(payload);
      }
    } else {
      record = await Recipe.create(payload);
    }

    const matchingDiets = Array.isArray(item.diets)
      ? item.diets
          .map((d) => {
            const title = typeof d === 'string' ? d.trim().toLowerCase() : d?.title?.trim().toLowerCase();
            return title ? dietMap.get(title) : null;
          })
          .filter(Boolean)
      : [];

    if (matchingDiets.length > 0) {
      if (typeof record.setDiets === 'function') {
        await record.setDiets(matchingDiets);
      } else if (typeof record.addDiet === 'function') {
        await record.addDiet(matchingDiets);
      }
    }

    syncedCount += 1;
  }

  return { skipped: false, source, syncedCount };
}

/**
 * Lazily seeds external recipes once per cold start if PostgreSQL has none yet.
 * Uses an in-flight lock to coalesce concurrent requests.
 */
async function ensureExternalRecipesSeeded() {
  if (inFlightSyncPromise) {
    return inFlightSyncPromise;
  }

  inFlightSyncPromise = syncExternalRecipes({ force: false })
    .catch((error) => {
      console.error('Lazy external recipe sync failed:', error.message);
      return { skipped: true, source: null, syncedCount: 0, error: error.message };
    })
    .finally(() => {
      inFlightSyncPromise = null;
    });

  return inFlightSyncPromise;
}

module.exports = {
  syncExternalRecipes,
  ensureExternalRecipesSeeded,
};
