import React, { useState, useRef, useMemo, KeyboardEvent } from 'react';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  availableTags: string[];
  disabled?: boolean;
}

type TagOption =
  | { type: 'existing'; value: string }
  | { type: 'create'; value: string };

export default function TagInput({ tags, onChange, availableTags, disabled = false }: TagInputProps) {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = input.trim();

  // Build smart ordered options:
  // 1. Existing tags starting with input (preserves caller's frequency sort)
  // 2. Existing tags containing input
  // 3. "Create ..." option at the end if input is non-empty and not an exact match
  const options: TagOption[] = useMemo(() => {
    const unselected = availableTags.filter(t => !tags.includes(t));
    if (!trimmed) {
      return unselected.map(value => ({ type: 'existing', value }));
    }

    const lower = trimmed.toLowerCase();
    const startsWithMatches = unselected.filter(t => t.toLowerCase().startsWith(lower));
    const substringMatches = unselected.filter(
      t => !t.toLowerCase().startsWith(lower) && t.toLowerCase().includes(lower)
    );

    const result: TagOption[] = [
      ...startsWithMatches.map(value => ({ type: 'existing' as const, value })),
      ...substringMatches.map(value => ({ type: 'existing' as const, value })),
    ];

    const exactExists =
      tags.some(t => t.toLowerCase() === lower) ||
      availableTags.some(t => t.toLowerCase() === lower);

    if (!exactExists) {
      result.push({ type: 'create', value: trimmed });
    }

    return result;
  }, [availableTags, tags, trimmed]);

  // When typing, default highlight to the 1st option (index 0) so pressing Enter picks the best match
  const effectiveActiveIndex =
    options.length === 0
      ? -1
      : activeIndex >= 0 && activeIndex < options.length
        ? activeIndex
        : trimmed
          ? 0
          : -1;

  const handleAddTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim();
    if (clean && !tags.includes(clean)) {
      onChange([...tags, clean]);
    }
    setInput('');
    setActiveIndex(-1);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onChange(tags.filter(t => t !== tagToRemove));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Allow Cmd+Enter / Ctrl+Enter to bubble up so parent modal can submit
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      return;
    }

    if (e.key === 'Enter' || e.key === ',') {
      if (e.key === ',' && !trimmed) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.nativeEvent.isComposing) return;

      if (effectiveActiveIndex >= 0 && options[effectiveActiveIndex]) {
        handleAddTag(options[effectiveActiveIndex].value);
      } else if (trimmed) {
        // Case-insensitive match reuse if already in availableTags
        const matchedExisting = availableTags.find(t => t.toLowerCase() === trimmed.toLowerCase());
        handleAddTag(matchedExisting || trimmed);
      }
    } else if (e.key === 'ArrowDown' || (e.key === 'ArrowRight' && (input === '' || inputRef.current?.selectionStart === input.length))) {
      if (options.length === 0) return;
      e.preventDefault();
      const next = effectiveActiveIndex < 0 ? 0 : (effectiveActiveIndex + 1) % options.length;
      setActiveIndex(next);
    } else if (e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && input === '' && effectiveActiveIndex >= 0)) {
      if (options.length === 0) return;
      e.preventDefault();
      const prev = effectiveActiveIndex <= 0 ? options.length - 1 : effectiveActiveIndex - 1;
      setActiveIndex(prev);
    } else if (e.key === 'Escape' && (input || activeIndex >= 0)) {
      e.stopPropagation();
      setInput('');
      setActiveIndex(-1);
    } else if (e.key === 'Backspace' && input === '' && tags.length > 0) {
      handleRemoveTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="space-y-2">
      <div
        className={`cute-input min-h-[46px] w-full px-3 py-1.5 flex flex-wrap gap-1.5 items-center cursor-text transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${isFocused ? 'ring-2 ring-primary/20 border-primary' : ''}`}
        onClick={() => !disabled && inputRef.current?.focus({ preventScroll: true })}
      >
        {tags.map(tag => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 bg-primary/15 text-foreground px-2.5 py-1 rounded-full text-xs font-bold border border-primary/30"
          >
            <span>{tag}</span>
            {!disabled && (
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveTag(tag);
                }}
                className="text-foreground/50 hover:text-foreground hover:bg-black/5 flex items-center justify-center rounded-full w-4 h-4 transition-colors"
              >
                <span className="material-symbols-rounded text-[14px]">close</span>
              </button>
            )}
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          form="tag-input-no-submit"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            setActiveIndex(-1);
          }}
          disabled={disabled}
          placeholder={tags.length === 0 ? 'Search or create tag...' : 'Add another...'}
          className="flex-1 min-w-[130px] bg-transparent outline-none text-sm text-foreground placeholder:text-foreground/35 py-1 font-bold"
        />
      </div>

      {/* Inline Quick-Pick & Filtered Tag Pills (never clipped by modal, never covers footer buttons) */}
      {!disabled && options.length > 0 && (
        <div
          data-testid="tag-suggestions"
          className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto custom-scrollbar py-0.5"
        >
          {options.map((opt, idx) => {
            const isActive = idx === effectiveActiveIndex;
            if (opt.type === 'create') {
              return (
                <button
                  key={`create-${opt.value}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleAddTag(opt.value);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'bg-white/80 hover:bg-[var(--primary)]/10 text-[var(--primary-hover)] border-dashed border-[var(--primary)]/70'
                  }`}
                >
                  <span className="text-xs leading-none font-extrabold">+</span>
                  <span>Create &quot;{opt.value}&quot;</span>
                  {isActive && <span className="text-[10px] opacity-90 ml-0.5">↵</span>}
                </button>
              );
            }

            return (
              <button
                key={opt.value}
                type="button"
                onMouseEnter={() => {
                  if (trimmed) setActiveIndex(idx);
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleAddTag(opt.value);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'bg-white/80 hover:bg-[var(--secondary)]/70 text-foreground/80 border-[var(--secondary)] hover:border-[var(--primary)]/60'
                }`}
              >
                <span className="text-[11px] opacity-70 leading-none">+</span>
                <span>{opt.value}</span>
                {isActive && <span className="text-[10px] opacity-90 ml-0.5">↵</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
