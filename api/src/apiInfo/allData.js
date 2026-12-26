const spoonacularService = require('../services/spoonacular.service');
const recipesService = require('../services/recipes.service');
const dietsService = require('../services/diets.service');

/**
 * Compatibility re-export for legacy callers.
 */
module.exports = {
  getApiInfo: spoonacularService.fetchSpoonacularRecipes,
  getDbInfo: recipesService.getDbRecipes,
  getAllRecipes: recipesService.getAllRecipes,
  allDiets: dietsService.seedDiets,
};
