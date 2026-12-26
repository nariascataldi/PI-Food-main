const { Router } = require('express');
const recipesRoutes = require('./recipes.routes');
const dietsRoutes = require('./diets.routes');

const router = Router();

router.get('/', (req, res) => {
  res.status(200).send('Prueba de que todo irá bien');
});

router.use('/recipes', recipesRoutes);
router.use('/diets', dietsRoutes);
router.use('/types', dietsRoutes);

module.exports = router;
