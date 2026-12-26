/* eslint-disable import/no-extraneous-dependencies */
const { expect } = require('chai');
const session = require('supertest-session');
const app = require('../../src/app.js');
const { Recipe, Diet } = require('../../src/db.js');
const spoonacularService = require('../../src/services/spoonacular.service.js');
const dummyJsonService = require('../../src/services/dummyjson.service.js');
const syncService = require('../../src/services/sync.service.js');

const agent = session(app);

const sampleApiRecipes = [
  {
    id: 1,
    title: 'Milanesa a la napolitana',
    summary: 'Plato clasico',
    healthScore: 70,
    vegetarian: false,
    vegan: false,
    glutenFree: true,
    diets: [{ title: 'gluten free' }],
    dishTypes: ['lunch', 'dinner'],
    analyzedInstructions: ['Preparar la milanesa'],
  },
  {
    id: 2,
    title: 'Ensalada Vegana',
    summary: 'Ensalada fresca',
    healthScore: 95,
    vegetarian: true,
    vegan: true,
    glutenFree: true,
    diets: [{ title: 'vegan' }, { title: 'vegetarian' }, { title: 'gluten free' }],
    dishTypes: ['salad'],
    analyzedInstructions: ['Mezclar los ingredientes'],
  },
];

describe('Recipe and Diet routes', () => {
  let origFetchSpoonacular;
  let origFetchDummy;
  let origFetchDummyById;
  let origEnsureSeeded;
  let origRecipeFindAll;
  let origRecipeFindOne;
  let origDietFindAll;
  let origRecipeCreate;
  let addDietCalls;

  beforeEach(() => {
    origFetchSpoonacular = spoonacularService.fetchSpoonacularRecipes;
    origFetchDummy = dummyJsonService.fetchDummyJsonRecipes;
    origFetchDummyById = dummyJsonService.fetchDummyJsonRecipeById;
    origEnsureSeeded = syncService.ensureExternalRecipesSeeded;
    origRecipeFindAll = Recipe.findAll;
    origRecipeFindOne = Recipe.findOne;
    origDietFindAll = Diet.findAll;
    origRecipeCreate = Recipe.create;
    addDietCalls = [];

    spoonacularService.fetchSpoonacularRecipes = async () => sampleApiRecipes;
    dummyJsonService.fetchDummyJsonRecipes = async () => [];
    dummyJsonService.fetchDummyJsonRecipeById = async () => null;
    syncService.ensureExternalRecipesSeeded = async () => ({ skipped: true });
    Recipe.findOne = async () => null;
    Recipe.findAll = async () => [];
    Diet.findAll = async () => [
      { id: 1, title: 'vegan' },
      { id: 2, title: 'vegetarian' },
    ];
    Recipe.create = async (data) => ({
      id: '11111111-1111-1111-1111-111111111111',
      ...data,
      addDiet: async (diets) => {
        addDietCalls.push(diets);
      },
    });
  });

  afterEach(() => {
    spoonacularService.fetchSpoonacularRecipes = origFetchSpoonacular;
    dummyJsonService.fetchDummyJsonRecipes = origFetchDummy;
    dummyJsonService.fetchDummyJsonRecipeById = origFetchDummyById;
    syncService.ensureExternalRecipesSeeded = origEnsureSeeded;
    Recipe.findAll = origRecipeFindAll;
    Recipe.findOne = origRecipeFindOne;
    Diet.findAll = origDietFindAll;
    Recipe.create = origRecipeCreate;
  });

  describe('GET /', () => {
    it('should return 200', () => agent.get('/').expect(200));
  });

  describe('GET /recipes', () => {
    it('should return 200 and all recipes', async () => {
      const res = await agent.get('/recipes').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(2);
    });

    it('should filter recipes by ?name= query (README.md)', async () => {
      const res = await agent.get('/recipes?name=vegana').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(1);
      expect(res.body[0].title).to.equal('Ensalada Vegana');
    });

    it('should filter recipes by ?title= query (backward compatibility)', async () => {
      const res = await agent.get('/recipes?title=milanesa').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(1);
      expect(res.body[0].title).to.equal('Milanesa a la napolitana');
    });

    it('should return 404 when no recipe matches query', () =>
      agent.get('/recipes?name=inexistente').expect(404));
  });

  describe('GET /recipes/:id', () => {
    it('should return 200 and matching recipe by id', async () => {
      const res = await agent.get('/recipes/1').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(1);
      expect(res.body[0].title).to.equal('Milanesa a la napolitana');
    });

    it('should return 404 when recipe id is not found', () =>
      agent.get('/recipes/non-existent-uuid').expect(404));
  });

  describe('GET /diets and GET /types', () => {
    it('GET /diets should return 200 and diet list', async () => {
      const res = await agent.get('/diets').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(2);
    });

    it('GET /types should return 200 and diet list', async () => {
      const res = await agent.get('/types').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(2);
    });
  });

  describe('POST /recipes', () => {
    it('should return 400 if title or summary is missing', async () => {
      await agent.post('/recipes').send({ title: 'Sin resumen' }).expect(400);
      await agent.post('/recipes').send({ summary: 'Sin titulo' }).expect(400);
    });

    it('should create a recipe, associate diets, and return 201', async () => {
      const res = await agent
        .post('/recipes')
        .send({
          title: 'Anchi',
          summary: 'Postre tradicional de semola de maiz',
          healthScore: 90,
          diet: ['vegan'],
        })
        .expect(201);

      expect(res.body).to.be.an('object');
      expect(res.body.title).to.equal('Anchi');
      expect(addDietCalls).to.have.lengthOf(1);
    });
  });
});
