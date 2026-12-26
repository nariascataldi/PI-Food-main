/* eslint-disable import/no-extraneous-dependencies */
const { expect } = require('chai');
const session = require('supertest-session');
const app = require('../../src/app.js');
const { Recipe, Diet } = require('../../src/db.js');
const allData = require('../../src/apiInfo/allData.js');

const agent = session(app);

const sampleRecipes = [
  {
    id: 1,
    title: 'Milanesa a la napolitana',
    summary: 'Plato clasico',
    healthScore: 70,
    diets: [{ title: 'gluten free' }],
  },
  {
    id: 2,
    title: 'Ensalada Vegana',
    summary: 'Ensalada fresca',
    healthScore: 95,
    diets: [{ title: 'vegan' }],
  },
];

describe('Recipe routes', () => {
  let origGetAllRecipes;
  let origDietFindAll;
  let origRecipeCreate;

  beforeEach(() => {
    origGetAllRecipes = allData.getAllRecipes;
    origDietFindAll = Diet.findAll;
    origRecipeCreate = Recipe.create;

    allData.getAllRecipes = async () => sampleRecipes;
    Diet.findAll = async () => [{ id: 1, title: 'vegan' }, { id: 2, title: 'vegetarian' }];
    Recipe.create = async (data) => ({
      ...data,
      addDiet: async () => {},
    });
  });

  afterEach(() => {
    allData.getAllRecipes = origGetAllRecipes;
    Diet.findAll = origDietFindAll;
    Recipe.create = origRecipeCreate;
  });

  describe('GET /', () => {
    it('should return 200', () =>
      agent.get('/').expect(200)
    );
  });

  describe('GET /recipes', () => {
    it('should return 200 and all recipes', async () => {
      const res = await agent.get('/recipes').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(2);
    });

    it('should filter recipes by title query', async () => {
      const res = await agent.get('/recipes?title=vegana').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(1);
      expect(res.body[0].title).to.equal('Ensalada Vegana');
    });

    it('should return 404 when no recipe matches title query', () =>
      agent.get('/recipes?title=inexistente').expect(404)
    );
  });

  describe('GET /recipes/:id', () => {
    it('should return 200 and matching recipe by id', async () => {
      const res = await agent.get('/recipes/1').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(1);
      expect(res.body[0].title).to.equal('Milanesa a la napolitana');
    });
  });

  describe('GET /types', () => {
    it('should return 200 and diet list', async () => {
      const res = await agent.get('/types').expect(200);
      expect(res.body).to.be.an('array').with.lengthOf(2);
    });
  });

  describe('POST /recipes', () => {
    it('should create a recipe and return 200', async () => {
      const res = await agent
        .post('/recipes')
        .send({
          title: 'Anchi',
          summary: 'Postre tradicional de semola de maiz',
          healthScore: 90,
          diet: ['vegan'],
        })
        .expect(200);
      expect(res.text).to.equal('Receta creada con éxito');
    });
  });
});
