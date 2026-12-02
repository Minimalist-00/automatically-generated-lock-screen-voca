'use client';

import React, { useState, useEffect } from 'react';
import WallpaperCanvas from '@/components/WallpaperCanvas';
import PageHeader from '@/components/PageHeader';
import { useStore } from '@/contexts/StoreContext';
import { clearTodayQuestWords } from '@/app/actions/quests';
import { getSystemSettings } from '@/app/actions/systemSettings';
import TTSButton from '@/components/TTSButton';
import { toast } from 'sonner';

const MOCK_WORDS = [
  {
    id: '1',
    word: 'resilient',
    memo: 'Quick to recover, resilient',
  },
  {
    id: '2',
    word: 'cohesive',
    memo: 'United, cohesive',
  },
  {
    id: '3',
    word: 'leverage',
    memo: 'Make the most of (strengths, etc.), leverage',
  }
];

export default function Home() {
  const { words, todayQuest, setTodayQuest, loading } = useStore();
  const [selectedWords, setSelectedWords] = useState<any[]>([]);
  const [wallpaperUrl, setWallpaperUrl] = useState<string>('');
  const [goalDeadline, setGoalDeadline] = useState<string>('');
  const [goalFocus, setGoalFocus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleResetWords = async () => {
    if (!todayQuest) return;

    try {
      const updatedQuest = await clearTodayQuestWords(todayQuest.id);
      if (updatedQuest) {
        setTodayQuest(updatedQuest);
        toast.success('Today\'s Words has been reset.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to reset Today\'s Words.');
    }
  };

  useEffect(() => {
    if (loading) return;

    if (words.length === 0) {
      setErrorMsg('No data available. Showing sample data.');
      setSelectedWords(MOCK_WORDS);
    } else if (todayQuest && todayQuest.word_ids && todayQuest.word_ids.length > 0) {
      const qWords = words.filter(w => todayQuest.word_ids.includes(w.id));
      setSelectedWords(qWords.length > 0 ? qWords : []);
    } else {
      setSelectedWords([]);
    }

    // Load selected wallpaper (clear legacy dead Supabase URLs automatically)
    const savedWallpaper = localStorage.getItem('selectedWallpaper');
    if (savedWallpaper !== null) {
      if (savedWallpaper.includes('supabase.co')) {
        localStorage.removeItem('selectedWallpaper');
        setWallpaperUrl('');
      } else {
        setWallpaperUrl(savedWallpaper);
      }
    }

    // Load goal settings
    async function fetchGoal() {
      const data = await getSystemSettings(['goal_deadline', 'goal_focus']);
      if (data) {
        const deadline = data.find(d => d.key === 'goal_deadline')?.value || '';
        const focus = data.find(d => d.key === 'goal_focus')?.value || '';
        setGoalDeadline(deadline);
        setGoalFocus(focus);
      }
    }
    fetchGoal();
  }, [words, todayQuest, loading]);

  return (
    <div className="relative overflow-x-clip">


      {/* メインレイアウト */}
      <div className="space-y-6 relative z-10">
        <PageHeader icon="home" title="Dashboard" />
        
        {/* エラーメッセージ表示エリア */}
        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl flex items-center gap-3 shadow-sm">
            <span className="material-symbols-rounded text-xl">error</span>
            <span className="font-bold text-sm leading-relaxed">{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pb-6">
          {/* 単語セレクトエリア */}
          <div className="md:col-span-7 lg:col-span-8 cute-card p-4 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.04)] rounded-3xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-2">
                <span className="material-symbols-rounded text-[22px] md:text-[24px] text-primary">auto_awesome</span> Today's Words
              </h3>
              {todayQuest && todayQuest.word_ids && todayQuest.word_ids.length > 0 && (
                <button 
                  onClick={handleResetWords}
                  className="text-xs flex items-center gap-1 px-2 py-1 bg-secondary/30 hover:bg-secondary/50 text-foreground/70 hover:text-foreground rounded-lg transition-colors border border-transparent hover:border-secondary/50"
                  title="Reset Today's Words"
                >
                  <span className="material-symbols-rounded text-[16px]">refresh</span>
                  Reset
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {selectedWords.length > 0 ? (
                selectedWords.map((word) => (
                  <div key={word.id} className="p-3.5 rounded-2xl bg-secondary/30 shadow-sm flex flex-col gap-1.5 border border-secondary/20 transition-all hover:-translate-y-0.5 hover:shadow-md duration-200">
                  <div className="flex flex-col justify-between gap-1.5">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="flex items-center gap-0.5">
                          <h4 className="font-extrabold text-primary text-base md:text-lg tracking-tight">{word.word}</h4>
                          <TTSButton text={word.word} className="scale-80 origin-left -mr-3" />
                        </div>
                        {word.tags && word.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {word.tags.map((tag: string) => (
                              <span key={tag} className="bg-foreground/5 border border-foreground/10 px-2 py-0.5 rounded-md text-foreground/80 font-bold text-[11px]">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {word.memo && (
                        <p className="text-[13px] md:text-[13.5px] text-foreground/90 font-medium whitespace-pre-line leading-relaxed">{word.memo}</p>
                      )}
                    </div>
                  </div>
                </div>
                ))
              ) : (
                <div className="p-6 text-center text-foreground/70 bg-card-bg/50 rounded-2xl border border-white/5 shadow-inner">
                  <span className="material-symbols-rounded text-4xl mb-2 opacity-50">menu_book</span>
                  <p className="text-sm font-bold">Today's Words are not set yet.</p>
                  <p className="text-xs mt-1">Please select up to 2 words from the Manage Words page.</p>
                </div>
              )}
            </div>
          </div>

          {/* Generate Button Container */}
          <div className="md:col-span-5 lg:col-span-4">
            <WallpaperCanvas words={selectedWords} wallpaperUrl={wallpaperUrl} goalDeadline={goalDeadline} goalFocus={goalFocus} />
          </div>
        </div>
      </div>
    </div>
  );
}
