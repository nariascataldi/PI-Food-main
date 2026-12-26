const { expect } = require('chai');
const { Recipe, Diet } = require('../../src/db.js');

describe('Recipe model', () => {
  describe('Validators', () => {
    it('should throw a validation error if title and summary are missing', async () => {
      const recipe = Recipe.build({});
      let err;
      try {
        await recipe.validate();
      } catch (error) {
        err = error;
      }
      expect(err).to.be.an('error');
      const fields = err.errors.map((e) => e.path);
      expect(fields).to.include('title');
      expect(fields).to.include('summary');
    });

    it('should pass validation with valid title and summary and set defaults', async () => {
      const recipe = Recipe.build({
        title: 'Milanesa a la napolitana',
        summary: 'Clasico plato argentino con salsa de tomate y queso.',
        healthScore: 75,
      });
      await recipe.validate();
      expect(recipe.title).to.equal('Milanesa a la napolitana');
      expect(recipe.createInDb).to.equal(true);
      expect(recipe.image).to.be.a('string').and.not.be.empty;
    });

    it('should throw a validation error if healthScore is out of 0..100 range', async () => {
      const recipe = Recipe.build({
        title: 'Receta invalida',
        summary: 'Resumen de prueba',
        healthScore: 150,
      });
      let err;
      try {
        await recipe.validate();
      } catch (error) {
        err = error;
      }
      expect(err).to.be.an('error');
      const fields = err.errors.map((e) => e.path);
      expect(fields).to.include('healthScore');
    });
  });
});

describe('Diet model', () => {
  it('should require a title', async () => {
    const diet = Diet.build({});
    let err;
    try {
      await diet.validate();
    } catch (error) {
      err = error;
    }
    expect(err).to.be.an('error');
    expect(err.errors[0].path).to.equal('title');
  });
});
