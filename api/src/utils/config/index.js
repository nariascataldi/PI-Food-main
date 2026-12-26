require('dotenv').config();

const API_KEY = process.env.API_KEY;
const BACKEND_PORT = 3001;
const DEFAULT_RECIPES_COUNT = 100;

function buildComplexSearchUrl(apiKey = process.env.API_KEY || API_KEY, number = DEFAULT_RECIPES_COUNT) {
  return `https://api.spoonacular.com/recipes/complexSearch?apiKey=${apiKey}&number=${number}&addRecipeInformation=true`;
}

function buildRecipeInformationUrl(id, apiKey = process.env.API_KEY || API_KEY) {
  return `https://api.spoonacular.com/recipes/${encodeURIComponent(id)}/information?apiKey=${apiKey}`;
}

const API_RECIPES = `https://api.spoonacular.com/recipes/complexSearch?apiKey=${API_KEY}`;
const API_RECIPES_INFO = buildComplexSearchUrl(API_KEY, DEFAULT_RECIPES_COUNT);
const API_INFORMATION = 'https://api.spoonacular.com/recipes/{id}/information?apiKey=' + API_KEY;

module.exports = {
  API_KEY,
  API_RECIPES,
  API_RECIPES_INFO,
  API_INFORMATION,
  BACKEND_PORT,
  DEFAULT_RECIPES_COUNT,
  buildComplexSearchUrl,
  buildRecipeInformationUrl,
};
