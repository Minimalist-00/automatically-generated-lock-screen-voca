import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import SortableWordItem from './SortableWordItem';
import { Word } from '@/types';

jest.mock('@hello-pangea/dnd', () => ({
  Draggable: ({ children }: any) =>
    children(
      {
        draggableProps: {},
        dragHandleProps: {},
        innerRef: () => {},
      },
      { isDragging: false }
    ),
}));

jest.mock('./TTSButton', () => ({ text, className }: { text: string; className?: string }) => (
  <button data-testid="tts-button" data-text={text} className={className}>
    TTS
  </button>
));

const sampleWord: Word = {
  id: 'w-1',
  word: 'take it for granted',
  memo: 'それを当然のことと思う',
  part_of_speech: 'Phrase',
  tags: ['Daily', 'Idioms', 'Speaking'],
  is_archived: false,
  is_priority: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('SortableWordItem', () => {
  const defaultProps = {
    word: sampleWord,
    index: 0,
    isSelected: false,
    onToggleSelect: jest.fn(),
    onEdit: jest.fn(),
    onArchive: jest.fn(),
    onPriority: jest.fn(),
    onDelete: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('places TTS speaker button next to the word and POS badge in the upper header row', () => {
    render(<SortableWordItem {...defaultProps} />);

    const headerRow = screen.getByTestId('word-header-row');
    expect(within(headerRow).getByText('take it for granted')).toBeInTheDocument();
    expect(within(headerRow).getByTestId('tts-button')).toBeInTheDocument();
    expect(within(headerRow).getByText('Phrase')).toBeInTheDocument();
  });

  it('renders memo in the middle area and tags + actions aligned in the footer row', () => {
    render(<SortableWordItem {...defaultProps} />);

    expect(screen.getByTestId('word-memo')).toHaveTextContent('それを当然のことと思う');

    const footerRow = screen.getByTestId('word-footer-row');
    expect(footerRow).toHaveClass('flex', 'items-center', 'justify-between');

    const tagsArea = within(footerRow).getByTestId('word-tags');
    expect(tagsArea).toHaveClass('flex-wrap', 'flex-1', 'min-w-0');
    expect(within(tagsArea).getByText('Daily')).toBeInTheDocument();
    expect(within(tagsArea).getByText('Idioms')).toBeInTheDocument();
    expect(within(tagsArea).getByText('Speaking')).toBeInTheDocument();

    const actionsArea = within(footerRow).getByTestId('word-actions');
    expect(actionsArea).toHaveClass('shrink-0');
    expect(within(actionsArea).getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(within(actionsArea).getByRole('button', { name: 'Toggle Priority' })).toBeInTheDocument();
    expect(within(actionsArea).getByRole('button', { name: 'Archive' })).toBeInTheDocument();
    expect(within(actionsArea).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  it('triggers selection and action callbacks properly', () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<SortableWordItem {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Select word' }));
    expect(defaultProps.onToggleSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(defaultProps.onEdit).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Priority' }));
    expect(defaultProps.onPriority).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(defaultProps.onArchive).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(defaultProps.onDelete).toHaveBeenCalledTimes(1);
  });
});
