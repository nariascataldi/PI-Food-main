const { Router } = require('express');
const recipesController = require('../controllers/recipes.controller');

const router = Router();

router.get('/', recipesController.getRecipes);
router.get('/:id', recipesController.getRecipeById);
router.post('/', recipesController.createRecipe);

module.exports = router;
