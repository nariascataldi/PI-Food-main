const { expect } = require('chai');
const axios = require('axios');
const dummyJsonService = require('../../src/services/dummyjson.service');
const { cacheService } = require('../../src/services/cache.service');

describe('dummyjson.service', () => {
  let origAxiosGet;

  beforeEach(() => {
    origAxiosGet = axios.get;
    cacheService.clear();
  });

  afterEach(() => {
    axios.get = origAxiosGet;
    cacheService.clear();
  });

  describe('normalizeDummyJsonRecipe', () => {
    it('normalizes DummyJSON recipe into the app recipe shape with diets and steps', () => {
      const raw = {
        id: 2,
        name: 'Vegetarian Stir-Fry',
        ingredients: ['Tofu', 'Broccoli'],
        instructions: ['Heat oil.', 'Stir-fry vegetables.'],
        prepTimeMinutes: 15,
        cookTimeMinutes: 20,
        servings: 3,
        difficulty: 'Medium',
        cuisine: 'Asian',
        caloriesPerServing: 250,
        tags: ['Vegetarian', 'Gluten-Free', 'Asian'],
        image: 'https://cdn.dummyjson.com/recipe-images/2.webp',
        rating: 4.7,
        mealType: ['Lunch'],
      };

      const normalized = dummyJsonService.normalizeDummyJsonRecipe(raw);

      expect(normalized.id).to.equal(2);
      expect(normalized.title).to.equal('Vegetarian Stir-Fry');
      expect(normalized.vegetarian).to.equal(true);
      expect(normalized.vegan).to.equal(false);
      expect(normalized.glutenFree).to.equal(true);
      expect(normalized.diets).to.deep.equal([
        { title: 'vegetarian' },
        { title: 'gluten free' },
      ]);
      expect(normalized.dishTypes).to.deep.equal(['lunch']);
      expect(normalized.healthScore).to.equal(94);
      expect(normalized.analyzedInstructions).to.deep.equal([
        'Heat oil.',
        'Stir-fry vegetables.',
      ]);
      expect(normalized.summary).to.include('Asian cuisine');
      expect(normalized.summary).to.include('Ingredients: Tofu, Broccoli.');
    });
  });

  describe('fetchDummyJsonRecipes', () => {
    it('fetches from DummyJSON and caches results for the TTL window', async () => {
      let callCount = 0;
      let requestedUrl = '';

      axios.get = async (url) => {
        callCount += 1;
        requestedUrl = url;
        return {
          data: {
            recipes: [
              {
                id: 1,
                name: 'Classic Margherita Pizza',
                instructions: ['Bake pizza.'],
                tags: ['Pizza'],
                rating: 4.5,
              },
            ],
          },
        };
      };

      const first = await dummyJsonService.fetchDummyJsonRecipes({ ttlMs: 60000 });
      const second = await dummyJsonService.fetchDummyJsonRecipes({ ttlMs: 60000 });

      expect(requestedUrl).to.equal('https://dummyjson.com/recipes?limit=50');
      expect(callCount).to.equal(1);
      expect(first).to.have.lengthOf(1);
      expect(first[0].title).to.equal('Classic Margherita Pizza');
      expect(second).to.deep.equal(first);
    });
  });

  describe('fetchDummyJsonRecipeById', () => {
    it('fetches single recipe by ID and caches it', async () => {
      let callCount = 0;
      axios.get = async (url) => {
        callCount += 1;
        expect(url).to.equal('https://dummyjson.com/recipes/5');
        return {
          data: {
            id: 5,
            name: 'Mango Salsa Chicken',
            instructions: ['Grill chicken.'],
            tags: ['Chicken'],
            rating: 4.8,
          },
        };
      };

      const first = await dummyJsonService.fetchDummyJsonRecipeById(5, { ttlMs: 60000 });
      const second = await dummyJsonService.fetchDummyJsonRecipeById(5, { ttlMs: 60000 });

      expect(callCount).to.equal(1);
      expect(first.title).to.equal('Mango Salsa Chicken');
      expect(second).to.deep.equal(first);
    });
  });
});
