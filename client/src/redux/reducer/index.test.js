import rootReducer from './index';
import {
  GET_RECIPES,
  FILTER_BY_TYPES,
  ORDER_BY_NAME,
  ORDER_BY_HSCORE,
  GET_DIETS,
  GET_RECIPES_TITLE,
  RECIPE_DETAIL,
  CLEAN_DETAIL,
  SET_LOADING,
  SET_ERROR,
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
    {
      id: 3,
      title: 'Tofu Bowl',
      healthScore: 80,
      diets: [{ title: 'vegan' }],
    },
  ];

  it('should return the initial state', () => {
    expect(rootReducer(undefined, { type: 'UNKNOWN' })).toEqual({
      recipes: [],
      allRecipes: [],
      diets: [],
      detail: [],
      loading: false,
      error: null,
    });
  });

  it('should handle SET_LOADING and SET_ERROR', () => {
    let state = rootReducer(undefined, { type: SET_LOADING, payload: true });
    expect(state.loading).toBe(true);

    state = rootReducer(state, { type: SET_ERROR, payload: 'Network error' });
    expect(state.error).toBe('Network error');

    state = rootReducer(state, { type: SET_LOADING, payload: false });
    expect(state.loading).toBe(false);
  });

  it('should handle GET_RECIPES', () => {
    const state = rootReducer(undefined, {
      type: GET_RECIPES,
      payload: sampleRecipes,
    });
    expect(state.recipes).toHaveLength(3);
    expect(state.allRecipes).toHaveLength(3);
    expect(state.error).toBeNull();
  });

  it('should handle FILTER_BY_TYPES for specific diet and All', () => {
    const populatedState = {
      recipes: sampleRecipes,
      allRecipes: sampleRecipes,
      diets: [],
      detail: [],
      loading: false,
      error: null,
    };
    const filtered = rootReducer(populatedState, {
      type: FILTER_BY_TYPES,
      payload: 'vegan',
    });
    expect(filtered.recipes).toHaveLength(2);
    expect(filtered.recipes.map((r) => r.title)).toEqual(['Ensalada Verde', 'Tofu Bowl']);

    const reset = rootReducer(filtered, {
      type: FILTER_BY_TYPES,
      payload: 'All',
    });
    expect(reset.recipes).toHaveLength(3);
  });

  it('should sort by name immutably without mutating state.recipes', () => {
    const original = [sampleRecipes[2], sampleRecipes[0], sampleRecipes[1]];
    const populatedState = {
      recipes: original,
      allRecipes: original,
      diets: [],
      detail: [],
      loading: false,
      error: null,
    };

    const ascState = rootReducer(populatedState, {
      type: ORDER_BY_NAME,
      payload: 'asc',
    });
    expect(ascState.recipes).not.toBe(original);
    expect(ascState.recipes.map((r) => r.title)).toEqual([
      'Ensalada Verde',
      'Pasta Alfredo',
      'Tofu Bowl',
    ]);
    expect(original.map((r) => r.title)).toEqual([
      'Tofu Bowl',
      'Ensalada Verde',
      'Pasta Alfredo',
    ]);

    const desState = rootReducer(populatedState, {
      type: ORDER_BY_NAME,
      payload: 'des',
    });
    expect(desState.recipes.map((r) => r.title)).toEqual([
      'Tofu Bowl',
      'Pasta Alfredo',
      'Ensalada Verde',
    ]);
  });

  it('should sort by healthScore on state.recipes immutably and preserve active filter', () => {
    const populatedState = {
      recipes: sampleRecipes,
      allRecipes: sampleRecipes,
      diets: [],
      detail: [],
      loading: false,
      error: null,
    };

    const filtered = rootReducer(populatedState, {
      type: FILTER_BY_TYPES,
      payload: 'vegan',
    });
    expect(filtered.recipes).toHaveLength(2);

    const sortedLowToHigh = rootReducer(filtered, {
      type: ORDER_BY_HSCORE,
      payload: 'des',
    });
    expect(sortedLowToHigh.recipes).not.toBe(filtered.recipes);
    expect(sortedLowToHigh.recipes).toHaveLength(2);
    expect(sortedLowToHigh.recipes.map((r) => r.healthScore)).toEqual([80, 95]);

    const sortedHighToLow = rootReducer(sortedLowToHigh, {
      type: ORDER_BY_HSCORE,
      payload: 'asc',
    });
    expect(sortedHighToLow.recipes).toHaveLength(2);
    expect(sortedHighToLow.recipes.map((r) => r.healthScore)).toEqual([95, 80]);
    expect(populatedState.allRecipes).toHaveLength(3);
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
