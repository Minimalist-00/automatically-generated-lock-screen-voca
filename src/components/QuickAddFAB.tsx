'use client';

import React, { useState, useRef, useEffect } from 'react';
import { addWord } from '@/app/actions/words';
import { useStore } from '@/contexts/StoreContext';
import PasteButton from '@/components/PasteButton';
import TagInput from '@/components/TagInput';
import { toast } from 'sonner';

export default function QuickAddFAB() {
  const { words, setWords } = useStore();
  const [isOpen, setIsOpen] = useState(true);
  const [newTags, setNewTags] = useState<string[]>([]);
  const [multiText, setMultiText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Derive unique existing tags from the store
  const availableTags = Array.from(new Set(words.flatMap(w => w.tags || [])));

  useEffect(() => {
    if (isOpen) {
      textareaRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting]);

  const handleClose = () => {
    if (isSubmitting) return;
    setIsOpen(false);
  };

  const handleSubmitMulti = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!multiText.trim() || isSubmitting) return;

    setIsSubmitting(true);

    const tagsArray = newTags;

    try {
      const res = await fetch('/api/gemini/multi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: multiText })
      });
      const data = await res.json();

      if (data.error || !Array.isArray(data.parsedWords) || data.parsedWords.length === 0) {
        toast.error('Failed to parse text.');
        setIsSubmitting(false);
        return;
      }

      setIsOpen(false);
      setMultiText('');
      setNewTags([]);

      const parsedWords = data.parsedWords;
      const existingSet = new Set(words.map(w => w.word.trim().toLowerCase()));
      let addedCount = 0;

      for (const item of parsedWords) {
        const trimmedWord = item.word?.trim();
        if (!trimmedWord) continue;

        const normalized = trimmedWord.toLowerCase();
        if (existingSet.has(normalized)) {
          continue; // skip existing
        }
        existingSet.add(normalized);

        const tempId = `temp-${Date.now()}-${Math.random()}`;
        const tempWord = {
          id: tempId,
          word: trimmedWord,
          memo: item.memo || undefined,
          tags: tagsArray,
          part_of_speech: item.part_of_speech || 'Unknown',
          created_at: new Date().toISOString(),
          is_archived: false,
          is_priority: false,
        };

        setWords(prev => [tempWord, ...prev]);

        const savedData = await addWord({
          word: trimmedWord,
          memo: item.memo || null,
          tags: tagsArray,
          part_of_speech: item.part_of_speech || 'Unknown',
        });

        if (savedData) {
          setWords(prev => prev.map(w => w.id === tempId ? savedData : w));
          addedCount += 1;
        }
      }

      if (addedCount > 0) {
        toast.success(addedCount === 1 ? 'Successfully added word!' : 'Successfully added words!');
      } else {
        toast.info('Entered words are already registered.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to process multi-add.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg hover:bg-primary-hover flex items-center justify-center transition-transform hover:scale-105 z-40"
        aria-label="Quick Add"
      >
        <span className="material-symbols-rounded text-3xl">add</span>
      </button>
    );
  }

  return (
    <div
      data-testid="quick-add-backdrop"
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-start pt-12 sm:pt-0 sm:items-center justify-center p-4 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-modal-title"
        className="bg-background w-full max-w-lg rounded-[24px] shadow-xl overflow-hidden animate-in slide-in-from-top-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200 h-[600px] max-h-[85vh] flex flex-col relative"
      >
        <div className="flex justify-between items-center px-5 py-4 border-b border-black/5 shrink-0 bg-white/60 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="material-symbols-rounded text-primary text-[22px] w-[22px] h-[22px] overflow-hidden inline-flex items-center justify-center shrink-0">auto_awesome</span>
            <h2 id="quick-add-modal-title" className="text-base font-extrabold text-foreground whitespace-nowrap">
              Multi Magic
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            disabled={isSubmitting}
            className="w-8 h-8 flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-black/5 rounded-full transition-colors shrink-0"
          >
            <span className="material-symbols-rounded text-xl w-5 h-5 overflow-hidden inline-flex items-center justify-center">close</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col">
          <form onSubmit={(e) => e.preventDefault()} className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col space-y-4">
              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="magic-note-dump" className="block text-sm font-bold text-foreground/80">
                    Magic Note Dump
                  </label>
                  <PasteButton onPaste={(text) => setMultiText(text)} />
                </div>
                <textarea
                  id="magic-note-dump"
                  ref={textareaRef}
                  value={multiText}
                  onChange={(e) => setMultiText(e.target.value)}
                  placeholder="Enter a word, phrase, or dump multiple notes..."
                  className="cute-input w-full resize-none flex-1 px-4 py-3 min-h-[150px]"
                  required
                  autoFocus
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground/80 mb-1.5">Tags to Apply</label>
                <TagInput
                  tags={newTags}
                  onChange={setNewTags}
                  availableTags={availableTags}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 items-center mt-auto shrink-0">
              <button
                type="button"
                onClick={handleClose}
                className="text-sm font-bold text-foreground/50 hover:text-foreground px-4 py-2 transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmitMulti()}
                className="cute-btn flex items-center justify-center min-w-[140px] px-5 whitespace-nowrap shadow-sm py-2.5 bg-gradient-to-r from-primary to-primary-hover border-none"
                disabled={isSubmitting || !multiText.trim()}
              >
                {isSubmitting ? (
                  <span className="material-symbols-rounded animate-spin w-5 h-5 overflow-hidden inline-flex items-center justify-center">progress_activity</span>
                ) : (
                  <>
                    <span className="material-symbols-rounded mr-1.5 text-[20px] w-5 h-5 overflow-hidden inline-flex items-center justify-center shrink-0">auto_awesome</span>
                    Magic Add
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
