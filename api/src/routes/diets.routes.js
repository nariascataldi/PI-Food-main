const { Router } = require('express');
const dietsController = require('../controllers/diets.controller');

const router = Router();

router.get('/', dietsController.getDiets);

module.exports = router;
