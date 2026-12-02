import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Word } from '@/types';
import TTSButton from './TTSButton';

interface SortableWordItemProps {
  word: Word;
  index: number;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onPriority: () => void;
  onDelete: () => void;
}

export default function SortableWordItem({
  word,
  index,
  isSelected,
  onToggleSelect,
  onEdit,
  onArchive,
  onPriority,
  onDelete
}: SortableWordItemProps) {
  return (
    <Draggable draggableId={word.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`flex flex-col sm:flex-row sm:items-center gap-2 px-3 py-2.5 rounded-2xl shadow-sm transition-all md:px-4 md:gap-3 bg-white ${
            isSelected ? 'ring-2 ring-primary/60' : ''
          } ${
            snapshot.isDragging ? 'shadow-xl scale-[1.02] z-50 ring-2 ring-primary/20' : 'hover:shadow-md hover:scale-[1.005]'
          }`}
        >
          {/* Upper + Middle Content Area */}
          <div className="flex items-start gap-2 flex-1 min-w-0">
            {/* Drag Handle */}
            <div
              {...provided.dragHandleProps}
              className="text-foreground/20 hover:text-foreground cursor-grab active:cursor-grabbing shrink-0 flex items-center justify-center h-8 -ml-1"
            >
              <span className="material-symbols-rounded text-xl">drag_indicator</span>
            </div>

            {/* Checkbox for Quest/Selection */}
            {onToggleSelect && (
              <div className="flex items-center justify-center h-8 shrink-0">
                <button
                  type="button"
                  onClick={onToggleSelect}
                  aria-label={isSelected ? 'Deselect word' : 'Select word'}
                  className={`w-6 h-6 rounded-md flex items-center justify-center border-2 transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                      : 'border-[var(--foreground)]/20 hover:border-[var(--primary)]/50 text-transparent'
                  }`}
                >
                  <span className="material-symbols-rounded text-sm" style={{ fontWeight: 800 }}>check</span>
                </button>
              </div>
            )}

            {/* Word + TTS + POS (Upper) & Memo (Middle) */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Upper Area: Word + Speaker + Part of Speech */}
              <div data-testid="word-header-row" className="flex items-center flex-wrap gap-x-1 gap-y-0.5 min-h-[32px]">
                <span className="font-bold text-foreground text-[15px] leading-snug break-words">
                  {word.word}
                </span>
                <TTSButton
                  text={word.word}
                  className="shrink-0 w-8 h-8 text-foreground/50 hover:text-primary hover:bg-primary/10"
                />
                {word.part_of_speech && (
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-secondary text-foreground/90 rounded-full shrink-0">
                    {word.part_of_speech}
                  </span>
                )}
              </div>

              {/* Middle Area: Japanese Memo aligned with word left edge */}
              {word.memo && (
                <div data-testid="word-memo" className="mt-0.5 text-[13px] text-foreground/80 leading-snug break-words">
                  {word.memo}
                </div>
              )}
            </div>
          </div>

          {/* Lower Area (Footer Row): Tags (left, wrap) & Action Buttons (right, shrink-0) */}
          <div
            data-testid="word-footer-row"
            className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1.5 sm:pt-0 border-t border-foreground/5 sm:border-t-0 shrink-0"
          >
            {/* Tags Area */}
            <div data-testid="word-tags" className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0 sm:flex-initial sm:justify-end sm:max-w-[200px]">
              {word.tags && word.tags.map(tag => (
                <span
                  key={tag}
                  className="bg-foreground/5 border border-foreground/10 px-2 py-0.5 rounded-md text-foreground/80 font-medium text-[11px] leading-tight break-words"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Actions Area */}
            <div data-testid="word-actions" className="flex items-center gap-0.5 shrink-0 -mr-1">
              <button
                type="button"
                onClick={onEdit}
                className="w-9 h-9 flex items-center justify-center rounded-full text-foreground/45 hover:text-[var(--primary)] hover:bg-[var(--primary)]/10 transition-colors"
                title="Edit"
                aria-label="Edit"
              >
                <span className="material-symbols-rounded text-[19px]">edit</span>
              </button>
              <button
                type="button"
                onClick={onPriority}
                className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors ${word.is_priority ? 'text-amber-500 bg-amber-50' : 'text-foreground/45 hover:bg-black/5'}`}
                title="Toggle Priority"
                aria-label="Toggle Priority"
              >
                <span className={`material-symbols-rounded text-[19px] ${word.is_priority ? 'icon-filled' : ''}`}>star</span>
              </button>
              <button
                type="button"
                onClick={onArchive}
                className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors ${word.is_archived ? 'text-[var(--primary)] bg-[var(--primary)]/10' : 'text-foreground/45 hover:bg-black/5'}`}
                title={word.is_archived ? 'Unarchive' : 'Archive'}
                aria-label={word.is_archived ? 'Unarchive' : 'Archive'}
              >
                <span className="material-symbols-rounded text-[19px]">inventory_2</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this word?')) onDelete();
                }}
                className="w-9 h-9 flex items-center justify-center rounded-full text-foreground/45 hover:text-red-500 hover:bg-red-50 transition-colors"
                title="Delete"
                aria-label="Delete"
              >
                <span className="material-symbols-rounded text-[19px]">delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
