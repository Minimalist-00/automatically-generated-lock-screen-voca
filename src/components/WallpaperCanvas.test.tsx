import React from 'react';
import { render, screen } from '@testing-library/react';
import WallpaperCanvas from './WallpaperCanvas';
import { Word } from '@/types';

jest.mock('html-to-image', () => ({
  toBlob: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const sampleWords: Word[] = [
  {
    id: '1',
    word: 'resilient',
    memo: '回復力のある',
    created_at: '2026-01-01T00:00:00.000Z',
  },
];

describe('WallpaperCanvas', () => {
  it('does not mount the 2688px hidden WallpaperRenderer in the DOM while idle', () => {
    const { container } = render(<WallpaperCanvas words={sampleWords} />);

    expect(screen.getByRole('button', { name: /Generate & Download Wallpaper/i })).toBeInTheDocument();
    // Hidden full-resolution renderer should NOT be in the DOM when not generating
    expect(container.querySelector('[data-testid="offscreen-wallpaper-wrapper"]')).not.toBeInTheDocument();
  });
});
