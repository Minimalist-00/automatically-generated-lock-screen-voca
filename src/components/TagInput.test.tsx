import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TagInput from './TagInput';

describe('TagInput', () => {
  const defaultProps = {
    tags: ['react', 'nextjs'],
    onChange: jest.fn(),
    availableTags: ['daily', 'react', 'nextjs', 'typescript', 'tailwind', 'Dylan'],
    disabled: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders selected tags and shows unselected available tags immediately as quick-pick pills', () => {
    render(<TagInput {...defaultProps} />);
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('nextjs')).toBeInTheDocument();

    // Unselected tags should be visible right away without needing focus or dropdown scroll
    expect(screen.getByText('daily')).toBeInTheDocument();
    expect(screen.getByText('typescript')).toBeInTheDocument();
    expect(screen.getByText('tailwind')).toBeInTheDocument();
  });

  it('prioritizes matching existing tag over Create on Enter (e.g. typing "d" + Enter selects "daily", not "d")', () => {
    render(<TagInput {...defaultProps} />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'd' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(defaultProps.onChange).toHaveBeenCalledWith(['react', 'nextjs', 'daily']);
  });

  it('allows navigating with ArrowDown to select second match or Create option', () => {
    render(<TagInput {...defaultProps} />);
    const input = screen.getByRole('textbox');

    // Matches for "d": 0 -> "daily", 1 -> "Dylan", 2 -> Create "d"
    fireEvent.change(input, { target: { value: 'd' } });
    fireEvent.keyDown(input, { key: 'ArrowDown', code: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(defaultProps.onChange).toHaveBeenCalledWith(['react', 'nextjs', 'Dylan']);
  });

  it('allows creating a brand-new tag on Enter when no existing tag matches', () => {
    render(<TagInput {...defaultProps} />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'vue' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(defaultProps.onChange).toHaveBeenCalledWith(['react', 'nextjs', 'vue']);
  });

  it('removes a selected tag when its delete icon is clicked', () => {
    render(<TagInput {...defaultProps} />);
    const removeReactBtn = screen.getByRole('button', { name: 'Remove tag react' });
    fireEvent.click(removeReactBtn);

    expect(defaultProps.onChange).toHaveBeenCalledWith(['nextjs']);
  });

  it('removes last tag on Backspace when input is empty', () => {
    render(<TagInput {...defaultProps} />);
    const input = screen.getByRole('textbox');

    fireEvent.keyDown(input, { key: 'Backspace', code: 'Backspace' });
    expect(defaultProps.onChange).toHaveBeenCalledWith(['react']);
  });

  it('adds tag with a single click on a quick-pick suggestion pill without focusing the text input', () => {
    render(<TagInput {...defaultProps} />);
    const input = screen.getByRole('textbox');
    expect(input).not.toHaveFocus();

    const suggestion = screen.getByText('typescript');
    fireEvent.mouseDown(suggestion);

    expect(defaultProps.onChange).toHaveBeenCalledWith(['react', 'nextjs', 'typescript']);
    // Clicking a suggestion pill must NOT focus the text input (prevents mobile keyboard pop-up)
    expect(input).not.toHaveFocus();
  });

  it('detaches input from parent form implicit submission so Enter adds tags without submitting the form', () => {
    const onSubmit = jest.fn((e) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <TagInput {...defaultProps} />
        <button type="submit">Submit</button>
      </form>
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('form', 'tag-input-no-submit');

    fireEvent.change(input, { target: { value: 'NewTag' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(defaultProps.onChange).toHaveBeenCalledWith(['react', 'nextjs', 'NewTag']);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
