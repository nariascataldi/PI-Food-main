import axios from "axios";

export const GET_RECIPES = 'GET_RECIPES';                  //CARDS
export const FILTER_TYPES_FI = 'FILTER_TYPES_FI';
export const FILTER_BY_TYPES = 'FILTER_BY_TYPES';
export const ORDER_BY_NAME = 'ORDER_BY_NAME';
export const ORDER_BY_HSCORE = 'ORDER_BY_HSCORE';
export const GET_RECIPES_TITLE = 'GET_RECIPES_TITLE';      //SEARCH
export const POST_RECIPE = 'POST_RECIPE';
export const GET_DIETS = 'GET_DIETS';
export const RECIPE_DETAIL = 'RECIPE_DETAIL';
export const CLEAN_DETAIL = 'CLEAN_DETAIL';
export const SET_LOADING = 'SET_LOADING';
export const SET_ERROR = 'SET_ERROR';

export function setLoading(isLoading) {
  return {
    type: SET_LOADING,
    payload: isLoading,
  };
}

export function setError(error) {
  return {
    type: SET_ERROR,
    payload: error,
  };
}

export function getRecipes() {
  return async function (dispatch) {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const json = await axios('/recipes');
      return dispatch({
        type: GET_RECIPES,
        payload: json.data,
      });
    } catch (error) {
      dispatch(setError(error.response?.data?.message || error.message || 'Error loading recipes'));
    } finally {
      dispatch(setLoading(false));
    }
  };
}

export function getRecipesTitle(title) {
  return async function (dispatch) {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const json = await axios.get('/recipes?title=' + encodeURIComponent(title));
      return dispatch({
        type: GET_RECIPES_TITLE,
        payload: json.data,
      });
    } catch (error) {
      dispatch(setError(error.response?.data?.message || error.message || 'Error searching recipes'));
    } finally {
      dispatch(setLoading(false));
    }
  };
}

export function filterRecipesByTypeFi(payload) {
  return {
    type: FILTER_TYPES_FI,
    payload,
  };
}

export function filterRecipesByType(payload) {
  return {
    type: FILTER_BY_TYPES,
    payload,
  };
}

export function orderByHScore(payload) {
  return {
    type: ORDER_BY_HSCORE,
    payload,
  };
}

export function orderByName(payload) {
  return {
    type: ORDER_BY_NAME,
    payload,
  };
}

export function getDiets() {
  return async function (dispatch) {
    try {
      const info = await axios.get('/types');
      return dispatch({
        type: GET_DIETS,
        payload: info.data,
      });
    } catch (error) {
      dispatch(setError(error.response?.data?.message || error.message || 'Error loading diets'));
    }
  };
}

export function postRecipe(payload) {
  return async function (dispatch) {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const response = await axios.post('/recipes', payload);
      dispatch({ type: POST_RECIPE });
      return response;
    } catch (error) {
      dispatch(setError(error.response?.data?.message || error.message || 'Error creating recipe'));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };
}

export function recipeDetail(id) {
  return async function (dispatch) {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const json = await axios.get('/recipes/' + id);
      return dispatch({
        type: RECIPE_DETAIL,
        payload: json.data,
      });
    } catch (error) {
      dispatch(setError(error.response?.data?.message || error.message || 'Error loading recipe detail'));
    } finally {
      dispatch(setLoading(false));
    }
  };
}

export function cleanDetail() {
  return {
    type: CLEAN_DETAIL,
    payload: [],
  };
}
