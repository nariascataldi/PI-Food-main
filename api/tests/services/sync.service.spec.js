const { expect } = require('chai');
const { Recipe, Diet } = require('../../src/db');
const spoonacularService = require('../../src/services/spoonacular.service');
const dummyJsonService = require('../../src/services/dummyjson.service');
const syncService = require('../../src/services/sync.service');

describe('sync.service', () => {
  let origRecipeCount;
  let origRecipeFindOne;
  let origRecipeCreate;
  let origDietFindOrCreate;
  let origFetchSpoonacular;
  let origFetchDummy;

  beforeEach(() => {
    origRecipeCount = Recipe.count;
    origRecipeFindOne = Recipe.findOne;
    origRecipeCreate = Recipe.create;
    origDietFindOrCreate = Diet.findOrCreate;
    origFetchSpoonacular = spoonacularService.fetchSpoonacularRecipes;
    origFetchDummy = dummyJsonService.fetchDummyJsonRecipes;
  });

  afterEach(() => {
    Recipe.count = origRecipeCount;
    Recipe.findOne = origRecipeFindOne;
    Recipe.create = origRecipeCreate;
    Diet.findOrCreate = origDietFindOrCreate;
    spoonacularService.fetchSpoonacularRecipes = origFetchSpoonacular;
    dummyJsonService.fetchDummyJsonRecipes = origFetchDummy;
  });

  it('skips syncing when imported recipes (createInDb: false) already exist and force is false', async () => {
    let externalCalled = false;
    Recipe.count = async () => 50;
    spoonacularService.fetchSpoonacularRecipes = async () => {
      externalCalled = true;
      return [];
    };
    dummyJsonService.fetchDummyJsonRecipes = async () => {
      externalCalled = true;
      return [];
    };

    const result = await syncService.syncExternalRecipes({ force: false });

    expect(result.skipped).to.equal(true);
    expect(result.existingCount).to.equal(50);
    expect(externalCalled).to.equal(false);
  });

  it('imports DummyJSON recipes with createInDb: false, externalId, source, and diets', async () => {
    const createdRecords = [];
    const setDietsCalls = [];

    Recipe.count = async () => 0;
    Recipe.findOne = async () => null;
    Recipe.create = async (data) => {
      const rec = {
        id: `uuid-${createdRecords.length + 1}`,
        ...data,
        setDiets: async (diets) => {
          setDietsCalls.push(diets.map((d) => d.title));
        },
      };
      createdRecords.push(rec);
      return rec;
    };
    Diet.findOrCreate = async ({ where }) => [{ id: 1, title: where.title }, true];
    spoonacularService.fetchSpoonacularRecipes = async () => [];
    dummyJsonService.fetchDummyJsonRecipes = async () => [
      {
        id: 1,
        title: 'Classic Margherita Pizza',
        summary: 'Italian cuisine',
        creditsText: 'Italian Kitchen',
        healthScore: 92,
        diets: [{ title: 'vegetarian' }],
        dishTypes: ['dinner'],
        image: 'https://cdn.dummyjson.com/recipe-images/1.webp',
        analyzedInstructions: ['Bake pizza.'],
      },
    ];

    const result = await syncService.syncExternalRecipes({ force: false });

    expect(result.skipped).to.equal(false);
    expect(result.source).to.equal('dummyjson');
    expect(result.syncedCount).to.equal(1);
    expect(createdRecords[0].createInDb).to.equal(false);
    expect(createdRecords[0].externalId).to.equal('1');
    expect(createdRecords[0].source).to.equal('dummyjson');
    expect(createdRecords[0].dishTypes).to.deep.equal(['dinner']);
    expect(setDietsCalls).to.deep.equal([['vegetarian']]);
  });
});
