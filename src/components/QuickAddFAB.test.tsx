import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import QuickAddFAB from './QuickAddFAB';
import { useStore } from '@/contexts/StoreContext';
import { addWord } from '@/app/actions/words';
import { toast } from 'sonner';

jest.mock('@/contexts/StoreContext', () => ({
  useStore: jest.fn(),
}));

jest.mock('@/app/actions/words', () => ({
  addWord: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
  },
}));

describe('QuickAddFAB', () => {
  const mockSetWords = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    window.scrollTo = jest.fn();
    (useStore as jest.Mock).mockReturnValue({
      words: [
        { id: 'existing-1', word: 'existing', tags: ['TOEIC'], memo: '既存の' },
      ],
      setWords: mockSetWords,
    });
    global.fetch = jest.fn();
  });

  it('automatically opens Multi Magic modal on initial mount without Single/Multi tabs and focuses textarea', () => {
    render(<QuickAddFAB />);

    // Modal should be open initially
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Multi Magic')).toBeInTheDocument();
    expect(screen.getByLabelText('Magic Note Dump')).toBeInTheDocument();
    expect(screen.getByText('Tags to Apply')).toBeInTheDocument();

    // Single / Multi tab switching should be gone
    expect(screen.queryByRole('button', { name: 'Single' })).not.toBeInTheDocument();

    // Textarea should have focus for immediate typing
    expect(screen.getByLabelText('Magic Note Dump')).toHaveFocus();
  });

  it('can close via Close button, Cancel button, and backdrop click, and reopen via FAB', () => {
    render(<QuickAddFAB />);

    // Close via × button
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen via FAB (+)
    const fab = screen.getByRole('button', { name: 'Quick Add' });
    fireEvent.click(fab);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Close via Cancel button
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and close via backdrop click
    fireEvent.click(screen.getByRole('button', { name: 'Quick Add' }));
    fireEvent.click(screen.getByTestId('quick-add-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('submits a single word with tags via Multi Magic and closes modal', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({
        parsedWords: [
          { word: 'resilient', memo: '回復力のある', part_of_speech: 'Adjective' },
        ],
      }),
    });
    (addWord as jest.Mock).mockResolvedValueOnce({
      id: 'new-1',
      word: 'resilient',
      memo: '回復力のある',
      tags: ['TOEIC'],
      part_of_speech: 'Adjective',
    });

    render(<QuickAddFAB />);

    // Enter a single word
    fireEvent.change(screen.getByLabelText('Magic Note Dump'), {
      target: { value: 'resilient 回復力のある' },
    });

    // Select an existing tag suggestion via TagInput
    const tagInput = screen.getByPlaceholderText('Add tags...');
    fireEvent.focus(tagInput);
    fireEvent.mouseDown(screen.getByText('TOEIC'));

    // Submit
    fireEvent.click(screen.getByRole('button', { name: /Magic Add/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/gemini/multi', expect.objectContaining({
        method: 'POST',
      }));
      expect(addWord).toHaveBeenCalledWith({
        word: 'resilient',
        memo: '回復力のある',
        tags: ['TOEIC'],
        part_of_speech: 'Adjective',
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(toast.success).toHaveBeenCalledWith('Successfully added word!');
    });
  });

  it('submits multiple words at once and skips already registered words', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({
        parsedWords: [
          { word: 'existing', memo: '重複', part_of_speech: 'Adjective' },
          { word: 'cohesive', memo: 'まとまりのある', part_of_speech: 'Adjective' },
          { word: 'leverage', memo: '活用する', part_of_speech: 'Verb' },
        ],
      }),
    });
    (addWord as jest.Mock)
      .mockResolvedValueOnce({ id: 'new-2', word: 'cohesive', memo: 'まとまりのある', tags: [], part_of_speech: 'Adjective' })
      .mockResolvedValueOnce({ id: 'new-3', word: 'leverage', memo: '活用する', tags: [], part_of_speech: 'Verb' });

    render(<QuickAddFAB />);

    fireEvent.change(screen.getByLabelText('Magic Note Dump'), {
      target: { value: 'existing\ncohesive\nleverage' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Magic Add/i }));

    await waitFor(() => {
      expect(addWord).toHaveBeenCalledTimes(2);
      expect(toast.success).toHaveBeenCalledWith('Successfully added words!');
    });
  });

  it('allows adding multiple tags via Enter without prematurely submitting', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      json: async () => ({
        parsedWords: [
          { word: 'ubiquitous', memo: 'どこにでもある', part_of_speech: 'Adjective' },
          { word: 'candid', memo: '率直な', part_of_speech: 'Adjective' },
        ],
      }),
    });
    (addWord as jest.Mock)
      .mockResolvedValueOnce({ id: 'u-1', word: 'ubiquitous', memo: 'どこにでもある', tags: ['TestMulti', 'Daily'], part_of_speech: 'Adjective' })
      .mockResolvedValueOnce({ id: 'c-1', word: 'candid', memo: '率直な', tags: ['TestMulti', 'Daily'], part_of_speech: 'Adjective' });

    render(<QuickAddFAB />);

    fireEvent.change(screen.getByLabelText('Magic Note Dump'), {
      target: { value: 'ubiquitous どこにでもある\ncandid 率直な' },
    });

    const tagInput = screen.getByPlaceholderText('Add tags...');
    fireEvent.change(tagInput, { target: { value: 'TestMulti' } });
    fireEvent.keyDown(tagInput, { key: 'Enter', code: 'Enter' });
    fireEvent.change(tagInput, { target: { value: 'Daily' } });
    fireEvent.keyDown(tagInput, { key: 'Enter', code: 'Enter' });

    // Should NOT have submitted yet
    expect(global.fetch).not.toHaveBeenCalled();
    expect(screen.getByText('TestMulti')).toBeInTheDocument();
    expect(screen.getByText('Daily')).toBeInTheDocument();

    // Now click Magic Add
    fireEvent.click(screen.getByRole('button', { name: /Magic Add/i }));

    await waitFor(() => {
      expect(addWord).toHaveBeenCalledTimes(2);
      expect(addWord).toHaveBeenNthCalledWith(1, expect.objectContaining({
        word: 'ubiquitous',
        tags: ['TestMulti', 'Daily'],
      }));
      expect(addWord).toHaveBeenNthCalledWith(2, expect.objectContaining({
        word: 'candid',
        tags: ['TestMulti', 'Daily'],
      }));
    });
  });
});
