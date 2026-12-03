import React, { useState, useEffect, useMemo } from 'react';
import { updateWord } from '@/app/actions/words';
import { useStore } from '@/contexts/StoreContext';
import { Word } from '@/types';
import PasteButton from '@/components/PasteButton';
import TagInput from '@/components/TagInput';
import Spinner from '@/components/Spinner';
import { toast } from 'sonner';

interface WordEditModalProps {
  word: Word | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function WordEditModal({ word, isOpen, onClose }: WordEditModalProps) {
  const { words, setWords } = useStore();
  const [editWord, setEditWord] = useState('');
  const [editMemo, setEditMemo] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sort existing tags by usage frequency (most frequently used first)
  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of words || []) {
      for (const t of w.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [words]);

  useEffect(() => {
    if (word && isOpen) {
      setEditWord(word.word);
      setEditMemo(word.memo || '');
      setEditTags(word.tags || []);
    }
  }, [word, isOpen]);

  if (!isOpen || !word) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editWord.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const wordToSave = editWord.trim();
    const memoToSave = editMemo.trim();

    try {
      const updated = await updateWord(word.id, {
        word: wordToSave,
        memo: memoToSave || null,
        tags: editTags,
      });

      if (updated) {
        setWords(prev => prev.map(w => w.id === word.id ? updated : w));
        toast.success('Word updated successfully.');
        onClose();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to update word.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-x-0 top-[60px] bottom-0 bg-black/20 z-40 flex items-center justify-center px-4 py-7 sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-background w-full max-w-xl rounded-[24px] shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 duration-200 max-h-[calc(100dvh-116px)] flex flex-col relative overflow-hidden"
      >
        <div className="flex justify-between items-center px-5 sm:px-6 py-3.5 border-b border-black/5 shrink-0 bg-white/70 backdrop-blur-md">
          <h2 className="text-base font-extrabold text-foreground">Edit Word</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-black/5 rounded-full transition-colors"
          >
            <span className="material-symbols-rounded text-xl">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="p-5 sm:px-6 sm:py-5 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-sm font-bold text-foreground/80">Word / Phrase / Sentence</label>
                <PasteButton onPaste={(text) => setEditWord(text)} />
              </div>
              <input
                type="text"
                value={editWord}
                onChange={(e) => setEditWord(e.target.value)}
                className="cute-input w-full text-lg px-4 py-3"
                required
                autoFocus
                disabled={isSubmitting}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground/80 mb-1.5">Memo (Optional)</label>
              <textarea
                value={editMemo}
                onChange={(e) => setEditMemo(e.target.value)}
                className="cute-input custom-scrollbar w-full resize-y min-h-[110px] max-h-[30vh] px-4 py-3"
                disabled={isSubmitting}
              />
            </div>
            <div>
              <div className="flex justify-between items-baseline mb-1.5">
                <label className="block text-sm font-bold text-foreground/80">Tags</label>
                <span className="text-[11px] font-medium text-foreground/45">Click a tag or type &amp; Enter</span>
              </div>
              <TagInput
                tags={editTags}
                onChange={setEditTags}
                availableTags={availableTags}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 border-t border-black/5 bg-white/60 backdrop-blur-md shrink-0 flex justify-end gap-3 items-center">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-bold text-foreground/55 hover:text-foreground px-4 py-2 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cute-btn flex items-center justify-center min-w-[120px] px-5 shadow-sm py-2.5"
              disabled={isSubmitting || !editWord.trim()}
            >
              {isSubmitting ? (
                <>
                  <Spinner className="w-[18px] h-[18px] mr-2" label="Saving" />
                  Saving...
                </>
              ) : (
                <>
                  <span className="material-symbols-rounded mr-1.5 text-[20px]">save</span>
                  Save
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
