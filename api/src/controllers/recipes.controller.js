const recipesService = require('../services/recipes.service');

/**
 * Handles GET /recipes (supports both ?name= and ?title= query parameters).
 */
async function getRecipes(req, res, next) {
  try {
    const search = req.query.name || req.query.title;
    if (search) {
      const matching = await recipesService.getRecipesByName(search);
      if (matching.length === 0) {
        return res.status(404).send(`No está la Receta ${search}`);
      }
      return res.status(200).json(matching);
    }

    const recipes = await recipesService.getAllRecipes();
    return res.status(200).json(recipes);
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles GET /recipes/:id.
 */
async function getRecipeById(req, res, next) {
  try {
    const { id } = req.params;
    const recipe = await recipesService.getRecipeById(id);
    if (!recipe) {
      return res.status(404).send('No se encontró la receta');
    }
    return res.status(200).json([recipe]);
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles POST /recipes.
 */
async function createRecipe(req, res, next) {
  try {
    const { title, summary } = req.body || {};
    if (!title || !String(title).trim() || !summary || !String(summary).trim()) {
      return res.status(400).json({ error: 'title and summary are required' });
    }

    const recipeCreated = await recipesService.createRecipe(req.body);
    return res.status(201).json(recipeCreated);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getRecipes,
  getRecipeById,
  createRecipe,
};
