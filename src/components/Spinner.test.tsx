import React from 'react';
import { render, screen } from '@testing-library/react';
import Spinner from './Spinner';

describe('Spinner', () => {
  it('renders a Material-style SVG circular spinner with accessible status role', () => {
    render(<Spinner className="w-6 h-6" label="Adding words" />);

    const spinner = screen.getByRole('status', { name: 'Adding words' });
    expect(spinner.tagName.toLowerCase()).toBe('svg');
    expect(spinner).toHaveClass('material-spinner', 'w-6', 'h-6');
    expect(spinner.querySelector('circle')).toHaveClass('material-spinner-circle');
  });
});
