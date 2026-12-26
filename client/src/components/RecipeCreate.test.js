import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createStore, applyMiddleware } from 'redux';
import thunk from 'redux-thunk';
import axios from 'axios';
import RecipeCreate from './RecipeCreate';
import rootReducer from '../redux/reducer';

jest.mock('axios');

const sampleDiets = [
  { id: 1, title: 'vegan' },
  { id: 2, title: 'gluten free' },
];

function renderWithProviders(ui) {
  const store = createStore(
    rootReducer,
    {
      recipes: [],
      allRecipes: [],
      diets: sampleDiets,
      detail: [],
      loading: false,
      error: null,
    },
    applyMiddleware(thunk)
  );
  return render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>
  );
}

describe('RecipeCreate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    axios.get.mockResolvedValue({ data: sampleDiets });
    axios.post.mockResolvedValue({ status: 201, data: { id: 'uuid-1' } });
    jest.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    window.alert.mockRestore();
  });

  it('renders form heading and fetches diets on mount', async () => {
    renderWithProviders(<RecipeCreate />);
    expect(screen.getByText(/Please fill in all the fields/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith('/types');
    });
  });

  it('shows JavaScript validation errors for invalid inputs', async () => {
    const { container } = renderWithProviders(<RecipeCreate />);
    await waitFor(() => expect(axios.get).toHaveBeenCalled());

    const titleInput = container.querySelector('input[name="title"]');
    const scoreInput = container.querySelector('input[name="healthScore"]');
    const imageInput = container.querySelector('input[name="image"]');

    fireEvent.change(titleInput, { target: { name: 'title', value: 'lowercase' } });
    expect(
      screen.getByText(/Start the title with capital letter/i)
    ).toBeInTheDocument();

    fireEvent.change(scoreInput, { target: { name: 'healthScore', value: '120' } });
    expect(screen.getByText(/Enter a value from 0 to 100/i)).toBeInTheDocument();

    fireEvent.change(imageInput, { target: { name: 'image', value: 'not-a-url' } });
    expect(
      screen.getByText(/Enter the URL of a representative image in jpg or png format/i)
    ).toBeInTheDocument();
  });

  it('adds and removes selected diets and updates diet validation', async () => {
    renderWithProviders(<RecipeCreate />);
    await waitFor(() => expect(axios.get).toHaveBeenCalled());

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'vegan' } });

    expect(screen.getByRole('button', { name: 'X' })).toBeInTheDocument();
    expect(screen.queryByText(/Choose at least one type of diet/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'X' }));
    expect(screen.queryByRole('button', { name: 'X' })).not.toBeInTheDocument();
    expect(screen.getByText(/Choose at least one type of diet/i)).toBeInTheDocument();
  });

  it('submits a valid recipe and resets the form', async () => {
    const { container } = renderWithProviders(<RecipeCreate />);
    await waitFor(() => expect(axios.get).toHaveBeenCalled());

    const titleInput = container.querySelector('input[name="title"]');
    const summaryInput = container.querySelector('input[name="summary"]');
    const creditsInput = container.querySelector('textarea[name="creditsText"]');
    const scoreInput = container.querySelector('input[name="healthScore"]');
    const imageInput = container.querySelector('input[name="image"]');
    const instructionsInput = container.querySelector('textarea[name="analyzedInstructions"]');
    const select = screen.getByRole('combobox');

    fireEvent.change(titleInput, { target: { name: 'title', value: 'Anchi de limon' } });
    fireEvent.change(summaryInput, { target: { name: 'summary', value: 'Postre tradicional' } });
    fireEvent.change(creditsInput, { target: { name: 'creditsText', value: 'Abuela Emilia' } });
    fireEvent.change(scoreInput, { target: { name: 'healthScore', value: '90' } });
    fireEvent.change(imageInput, {
      target: { name: 'image', value: 'https://example.com/anchi.jpg' },
    });
    fireEvent.change(instructionsInput, {
      target: { name: 'analyzedInstructions', value: 'Hervir agua y mezclar' },
    });
    fireEvent.change(select, { target: { value: 'vegan' } });

    fireEvent.click(screen.getByRole('button', { name: /Submit!/i }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith('/recipes', {
        title: 'Anchi de limon',
        summary: 'Postre tradicional',
        creditsText: 'Abuela Emilia',
        healthScore: '90',
        analyzedInstructions: ['Hervir agua y mezclar'],
        image: 'https://example.com/anchi.jpg',
        diet: ['vegan'],
      });
    });

    expect(window.alert).toHaveBeenCalledWith('¡Receta creada con éxito!');
    expect(titleInput.value).toBe('');
  });
});
