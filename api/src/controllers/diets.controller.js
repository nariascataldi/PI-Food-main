const dietsService = require('../services/diets.service');

/**
 * Handles GET /diets and GET /types.
 */
async function getDiets(req, res, next) {
  try {
    const diets = await dietsService.getAllDiets();
    return res.status(200).json(diets);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDiets,
};
