import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Paginate from './Paginate';

describe('Paginate', () => {
  it('renders the expected number of page buttons', () => {
    render(<Paginate recipesPerPage={9} allRecipes={25} paginate={jest.fn()} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons.map((b) => b.textContent)).toEqual(['1', '2', '3']);
  });

  it('calls paginate with the clicked page number', () => {
    const mockPaginate = jest.fn();
    render(<Paginate recipesPerPage={9} allRecipes={25} paginate={mockPaginate} />);

    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(mockPaginate).toHaveBeenCalledTimes(1);
    expect(mockPaginate).toHaveBeenCalledWith(2);
  });

  it('renders no buttons when allRecipes is 0', () => {
    render(<Paginate recipesPerPage={9} allRecipes={0} paginate={jest.fn()} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
