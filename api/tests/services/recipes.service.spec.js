const { expect } = require('chai');
const { Recipe, Diet } = require('../../src/db');
const spoonacularService = require('../../src/services/spoonacular.service');
const dummyJsonService = require('../../src/services/dummyjson.service');
const syncService = require('../../src/services/sync.service');
const recipesService = require('../../src/services/recipes.service');

describe('recipes.service', () => {
  let origFetchSpoonacular;
  let origFetchById;
  let origFetchDummy;
  let origFetchDummyById;
  let origEnsureSeeded;
  let origRecipeFindAll;
  let origRecipeFindOne;
  let origRecipeCreate;
  let origDietFindAll;

  beforeEach(() => {
    origFetchSpoonacular = spoonacularService.fetchSpoonacularRecipes;
    origFetchById = spoonacularService.fetchSpoonacularRecipeById;
    origFetchDummy = dummyJsonService.fetchDummyJsonRecipes;
    origFetchDummyById = dummyJsonService.fetchDummyJsonRecipeById;
    origEnsureSeeded = syncService.ensureExternalRecipesSeeded;
    origRecipeFindAll = Recipe.findAll;
    origRecipeFindOne = Recipe.findOne;
    origRecipeCreate = Recipe.create;
    origDietFindAll = Diet.findAll;

    dummyJsonService.fetchDummyJsonRecipes = async () => [];
    dummyJsonService.fetchDummyJsonRecipeById = async () => null;
    syncService.ensureExternalRecipesSeeded = async () => ({ skipped: true });
    Recipe.findOne = async () => null;
  });

  afterEach(() => {
    spoonacularService.fetchSpoonacularRecipes = origFetchSpoonacular;
    spoonacularService.fetchSpoonacularRecipeById = origFetchById;
    dummyJsonService.fetchDummyJsonRecipes = origFetchDummy;
    dummyJsonService.fetchDummyJsonRecipeById = origFetchDummyById;
    syncService.ensureExternalRecipesSeeded = origEnsureSeeded;
    Recipe.findAll = origRecipeFindAll;
    Recipe.findOne = origRecipeFindOne;
    Recipe.create = origRecipeCreate;
    Diet.findAll = origDietFindAll;
  });

  it('getAllRecipes merges Spoonacular and DB recipes', async () => {
    spoonacularService.fetchSpoonacularRecipes = async () => [{ id: 1, title: 'API Recipe' }];
    Recipe.findAll = async () => [{ id: 'uuid-1', title: 'DB Recipe' }];

    const all = await recipesService.getAllRecipes();
    expect(all).to.have.lengthOf(2);
    expect(all.map((r) => r.title)).to.deep.equal(['API Recipe', 'DB Recipe']);
  });

  it('getRecipesByName filters case-insensitively', async () => {
    spoonacularService.fetchSpoonacularRecipes = async () => [
      { id: 1, title: 'Empanada Saltena' },
      { id: 2, title: 'Pizza Margarita' },
    ];
    Recipe.findAll = async () => [];

    const found = await recipesService.getRecipesByName('empanada');
    expect(found).to.have.lengthOf(1);
    expect(found[0].id).to.equal(1);
  });

  it('getRecipeById prefers fetchSpoonacularRecipeById for numeric IDs without calling complexSearch', async () => {
    let complexSearchCalled = false;
    spoonacularService.fetchSpoonacularRecipes = async () => {
      complexSearchCalled = true;
      return [];
    };
    spoonacularService.fetchSpoonacularRecipeById = async (id) => ({
      id: Number(id),
      title: 'Direct Info Recipe',
    });
    Recipe.findAll = async () => [];

    const match = await recipesService.getRecipeById('716426');
    expect(match).to.deep.equal({ id: 716426, title: 'Direct Info Recipe' });
    expect(complexSearchCalled).to.equal(false);
  });

  it('getRecipeById finds by UUID or numeric ID fallback and returns null if missing', async () => {
    spoonacularService.fetchSpoonacularRecipes = async () => [{ id: 42, title: 'Tacos' }];
    spoonacularService.fetchSpoonacularRecipeById = async () => null;
    Recipe.findAll = async () => [{ id: 'abc-uuid', title: 'Locro' }];

    const apiMatch = await recipesService.getRecipeById('42');
    const dbMatch = await recipesService.getRecipeById('abc-uuid');
    const missing = await recipesService.getRecipeById('missing-id');

    expect(apiMatch.title).to.equal('Tacos');
    expect(dbMatch.title).to.equal('Locro');
    expect(missing).to.equal(null);
  });

  it('createRecipe creates recipe and attaches matching diets', async () => {
    const attached = [];
    Recipe.create = async (data) => ({
      id: 'new-uuid',
      ...data,
      addDiet: async (diets) => {
        attached.push(...diets);
      },
    });
    Diet.findAll = async ({ where }) => where.title.map((t, idx) => ({ id: idx + 1, title: t }));

    const created = await recipesService.createRecipe({
      title: 'Humita',
      summary: 'Plato norteño',
      diet: 'vegetarian, gluten free',
    });

    expect(created.title).to.equal('Humita');
    expect(attached.map((d) => d.title)).to.deep.equal(['vegetarian', 'gluten free']);
  });

  it('getAllRecipes falls back to DummyJSON when Spoonacular returns empty or throws', async () => {
    spoonacularService.fetchSpoonacularRecipes = async () => [];
    dummyJsonService.fetchDummyJsonRecipes = async () => [{ id: 1, title: 'Dummy Pizza' }];
    Recipe.findAll = async () => [{ id: 'uuid-1', title: 'DB Recipe' }];

    const fromEmpty = await recipesService.getAllRecipes();
    expect(fromEmpty.map((r) => r.title)).to.deep.equal(['Dummy Pizza', 'DB Recipe']);

    spoonacularService.fetchSpoonacularRecipes = async () => {
      throw new Error('Quota exceeded');
    };
    const fromError = await recipesService.getAllRecipes();
    expect(fromError.map((r) => r.title)).to.deep.equal(['Dummy Pizza', 'DB Recipe']);
  });

  it('getRecipeById falls back to DummyJSON when Spoonacular returns null or throws', async () => {
    spoonacularService.fetchSpoonacularRecipeById = async () => {
      throw new Error('Unauthorized');
    };
    dummyJsonService.fetchDummyJsonRecipeById = async (id) => ({
      id: Number(id),
      title: 'Dummy Stir-Fry',
    });

    const match = await recipesService.getRecipeById('2');
    expect(match).to.deep.equal({ id: 2, title: 'Dummy Stir-Fry' });
  });

  it('getAllRecipes serves directly from DB when imported recipes (createInDb: false) exist', async () => {
    let externalCalled = false;
    spoonacularService.fetchSpoonacularRecipes = async () => {
      externalCalled = true;
      return [];
    };
    dummyJsonService.fetchDummyJsonRecipes = async () => {
      externalCalled = true;
      return [];
    };
    Recipe.findAll = async () => [
      { id: 'uuid-ext', externalId: '1', title: 'Stored Pizza', createInDb: false },
      { id: 'uuid-user', title: 'User Recipe', createInDb: true },
    ];

    const all = await recipesService.getAllRecipes();
    expect(externalCalled).to.equal(false);
    expect(all.map((r) => r.title)).to.deep.equal(['Stored Pizza', 'User Recipe']);
  });
});
