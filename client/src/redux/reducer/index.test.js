import rootReducer from './index';
import {
  GET_RECIPES,
  FILTER_BY_TYPES,
  GET_DIETS,
  GET_RECIPES_TITLE,
  RECIPE_DETAIL,
  CLEAN_DETAIL,
} from '../actions';

describe('rootReducer', () => {
  const sampleRecipes = [
    {
      id: 1,
      title: 'Ensalada Verde',
      healthScore: 95,
      diets: [{ title: 'vegan' }, { title: 'gluten free' }],
    },
    {
      id: 2,
      title: 'Pasta Alfredo',
      healthScore: 40,
      diets: [{ title: 'vegetarian' }],
    },
  ];

  it('should return the initial state', () => {
    expect(rootReducer(undefined, { type: 'UNKNOWN' })).toEqual({
      recipes: [],
      allRecipes: [],
      diets: [],
      detail: [],
    });
  });

  it('should handle GET_RECIPES', () => {
    const state = rootReducer(undefined, {
      type: GET_RECIPES,
      payload: sampleRecipes,
    });
    expect(state.recipes).toHaveLength(2);
    expect(state.allRecipes).toHaveLength(2);
  });

  it('should handle FILTER_BY_TYPES for specific diet and All', () => {
    const populatedState = {
      recipes: sampleRecipes,
      allRecipes: sampleRecipes,
      diets: [],
      detail: [],
    };
    const filtered = rootReducer(populatedState, {
      type: FILTER_BY_TYPES,
      payload: 'vegan',
    });
    expect(filtered.recipes).toHaveLength(1);
    expect(filtered.recipes[0].title).toBe('Ensalada Verde');

    const reset = rootReducer(filtered, {
      type: FILTER_BY_TYPES,
      payload: 'All',
    });
    expect(reset.recipes).toHaveLength(2);
  });

  it('should handle GET_DIETS, GET_RECIPES_TITLE, RECIPE_DETAIL, and CLEAN_DETAIL', () => {
    let state = rootReducer(undefined, {
      type: GET_DIETS,
      payload: [{ id: 1, title: 'vegan' }],
    });
    expect(state.diets).toHaveLength(1);

    state = rootReducer(state, {
      type: GET_RECIPES_TITLE,
      payload: [sampleRecipes[0]],
    });
    expect(state.recipes).toHaveLength(1);

    state = rootReducer(state, {
      type: RECIPE_DETAIL,
      payload: [sampleRecipes[1]],
    });
    expect(state.detail).toHaveLength(1);

    state = rootReducer(state, {
      type: CLEAN_DETAIL,
      payload: [],
    });
    expect(state.detail).toEqual([]);
  });
});
