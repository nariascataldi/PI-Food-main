const { expect } = require('chai');
const axios = require('axios');
const spoonacularService = require('../../src/services/spoonacular.service');

describe('spoonacular.service', () => {
  let origAxiosGet;
  let origApiKey;

  beforeEach(() => {
    origAxiosGet = axios.get;
    origApiKey = process.env.API_KEY;
    spoonacularService.clearCache();
  });

  afterEach(() => {
    axios.get = origAxiosGet;
    if (origApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = origApiKey;
    }
    spoonacularService.clearCache();
  });

  describe('normalizeSpoonacularRecipe', () => {
    it('extracts boolean diet flags, deduplicated diets, dishTypes, and analyzedInstructions', () => {
      const raw = {
        id: 716426,
        title: 'Cauliflower Fried Rice',
        summary: 'Healthy side dish',
        creditsText: 'Full Belly Sisters',
        vegetarian: true,
        vegan: true,
        glutenFree: true,
        diets: ['gluten free', 'lacto ovo vegetarian', 'vegan'],
        dishTypes: ['side dish'],
        image: 'https://spoonacular.com/recipeImages/716426-312x231.jpg',
        healthScore: 76,
        analyzedInstructions: [
          {
            steps: [{ step: 'Pulse cauliflower.' }, { step: 'Fry with rice.' }],
          },
        ],
      };

      const normalized = spoonacularService.normalizeSpoonacularRecipe(raw);

      expect(normalized.vegetarian).to.equal(true);
      expect(normalized.vegan).to.equal(true);
      expect(normalized.glutenFree).to.equal(true);
      expect(normalized.dishTypes).to.deep.equal(['side dish']);
      expect(normalized.analyzedInstructions).to.deep.equal([
        'Pulse cauliflower.',
        'Fry with rice.',
      ]);
      expect(normalized.diets).to.deep.equal([
        { title: 'gluten free' },
        { title: 'lacto ovo vegetarian' },
        { title: 'vegan' },
        { title: 'vegetarian' },
      ]);
    });
  });

  describe('fetchSpoonacularRecipes', () => {
    it('returns empty array when API_KEY is missing', async () => {
      delete process.env.API_KEY;
      let called = false;
      axios.get = async () => {
        called = true;
        return { data: { results: [] } };
      };

      const res = await spoonacularService.fetchSpoonacularRecipes();
      expect(res).to.deep.equal([]);
      expect(called).to.equal(false);
    });

    it('caches results in memory for the TTL window', async () => {
      process.env.API_KEY = 'test-api-key';
      let callCount = 0;

      axios.get = async () => {
        callCount += 1;
        return {
          data: {
            results: [
              {
                id: 10,
                title: 'Cached Soup',
                summary: 'Warm soup',
                vegetarian: true,
                vegan: false,
                glutenFree: true,
                diets: ['vegetarian'],
                dishTypes: ['soup'],
                analyzedInstructions: [],
              },
            ],
          },
        };
      };

      const first = await spoonacularService.fetchSpoonacularRecipes({ ttlMs: 60000 });
      const second = await spoonacularService.fetchSpoonacularRecipes({ ttlMs: 60000 });

      expect(callCount).to.equal(1);
      expect(first).to.have.lengthOf(1);
      expect(second).to.deep.equal(first);
    });
  });
});
