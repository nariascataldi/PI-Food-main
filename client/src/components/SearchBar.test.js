import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import SearchBar from './SearchBar';
import { getRecipesTitle } from '../redux/actions';

const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
}));

jest.mock('../redux/actions', () => ({
  getRecipesTitle: jest.fn((title) => ({ type: 'GET_RECIPES_TITLE', payload: title })),
}));

describe('SearchBar', () => {
  beforeEach(() => {
    mockDispatch.mockClear();
    getRecipesTitle.mockImplementation((title) => ({ type: 'GET_RECIPES_TITLE', payload: title }));
  });

  it('renders search input and button', () => {
    render(<SearchBar />);
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
  });

  it('updates input, dispatches getRecipesTitle on submit, and clears input', () => {
    render(<SearchBar />);
    const input = screen.getByPlaceholderText('Search...');
    const button = screen.getByRole('button', { name: /search/i });

    fireEvent.change(input, { target: { value: 'pasta' } });
    expect(input.value).toBe('pasta');

    fireEvent.click(button);
    expect(getRecipesTitle).toHaveBeenCalledTimes(1);
    expect(getRecipesTitle).toHaveBeenCalledWith('pasta');
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'GET_RECIPES_TITLE', payload: 'pasta' });
    expect(input.value).toBe('');
  });
});
