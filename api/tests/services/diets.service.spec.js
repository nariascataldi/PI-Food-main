const { expect } = require('chai');
const { Diet } = require('../../src/db');
const spoonacularService = require('../../src/services/spoonacular.service');
const dietsService = require('../../src/services/diets.service');

describe('diets.service', () => {
  let origFetchSpoonacular;
  let origFindOrCreate;
  let origFindAll;

  beforeEach(() => {
    origFetchSpoonacular = spoonacularService.fetchSpoonacularRecipes;
    origFindOrCreate = Diet.findOrCreate;
    origFindAll = Diet.findAll;
  });

  afterEach(() => {
    spoonacularService.fetchSpoonacularRecipes = origFetchSpoonacular;
    Diet.findOrCreate = origFindOrCreate;
    Diet.findAll = origFindAll;
  });

  describe('seedDiets', () => {
    it('uses FALLBACK_DIETS when Spoonacular returns empty or fails', async () => {
      spoonacularService.fetchSpoonacularRecipes = async () => [];
      const created = [];
      Diet.findOrCreate = async ({ where }) => {
        created.push(where.title);
        return [{ title: where.title }, true];
      };

      const result = await dietsService.seedDiets();
      expect(result).to.deep.equal(dietsService.FALLBACK_DIETS);
      expect(created).to.deep.equal(dietsService.FALLBACK_DIETS);
    });

    it('seeds unique diets extracted from Spoonacular recipes when available', async () => {
      spoonacularService.fetchSpoonacularRecipes = async () => [
        { diets: [{ title: 'vegan' }, { title: 'gluten free' }] },
        { diets: [{ title: 'vegan' }, { title: 'ketogenic' }] },
      ];
      const created = [];
      Diet.findOrCreate = async ({ where }) => {
        created.push(where.title);
        return [{ title: where.title }, true];
      };

      const result = await dietsService.seedDiets();
      expect(result).to.deep.equal(['vegan', 'gluten free', 'ketogenic']);
      expect(created).to.deep.equal(['vegan', 'gluten free', 'ketogenic']);
    });
  });

  describe('getAllDiets', () => {
    it('returns diets from Diet.findAll()', async () => {
      Diet.findAll = async () => [{ id: 1, title: 'vegan' }];
      const diets = await dietsService.getAllDiets();
      expect(diets).to.deep.equal([{ id: 1, title: 'vegan' }]);
    });
  });
});
