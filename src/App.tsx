import { useEffect, useMemo, useState } from 'react';
import { BlogArchiveView } from './components/BlogArchiveView';
import { ChapterView } from './components/ChapterView';
import { CourseVisualMap } from './components/CourseVisualMap';
import { HomePage } from './components/HomePage';
import { SidebarToc } from './components/SidebarToc';
import { TopBar } from './components/TopBar';
import { LanguageContext } from './context/LanguageContext';
import { useCinematicScroll } from './hooks/useCinematicScroll';
import { getLocalizedChapter } from './data/bn';
import { getLocalizedTrack } from './data/bn/tracks';
import { ALL_CHAPTERS } from './data/chapters';
import { TRACKS } from './data/tracks';
import type { Language, QuizResult, TrackId, UserProgress } from './types/textbook';
import { loadProgress, saveProgress } from './utils/storage';

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'home' | 'chapter' | 'map' | 'blog'>('home');
  const [activeBlogId, setActiveBlogId] = useState<string | null>(null);
  const [langAnimKey, setLangAnimKey] = useState(0);

  const lang: Language = progress.language === 'bn' ? 'bn' : 'en';
  useCinematicScroll(`${viewMode}-${progress.activeChapterId}-${activeBlogId ?? ''}-${lang}`);

  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = lang;
    root.style.fontSize = `${progress.fontSize}px`;
    root.style.setProperty('--graphics-scale', String(progress.graphicsScale ?? 0.85));
    document.title =
      lang === 'bn'
        ? 'প্রাণ কীভাবে বদলায়: বিবর্তন, জীববিজ্ঞান ও গবেষণার ইন্টার‍্যাক্টিভ হাব'
        : 'How Life Evolves: Interactive Hub for Evolution, Biology & Science Research';
    saveProgress(progress);
  }, [progress, lang]);

  function setLang(nextLang: Language) {
    if (nextLang !== lang) {
      setLangAnimKey((k) => k + 1);
    }
    setProgress((prev) => ({ ...prev, language: nextLang }));
  }

  function toggleLang() {
    setLangAnimKey((k) => k + 1);
    setProgress((prev) => ({
      ...prev,
      language: prev.language === 'bn' ? 'en' : 'bn',
    }));
  }

  const localizedTracks = useMemo(
    () => TRACKS.map((t) => getLocalizedTrack(t, lang)),
    [lang]
  );

  const localizedChapters = useMemo(
    () => ALL_CHAPTERS.map((c) => getLocalizedChapter(c, lang)),
    [lang]
  );

  const activeTrackMeta = useMemo(
    () =>
      localizedTracks.find((t) => t.id === progress.activeTrack) ??
      localizedTracks[0],
    [localizedTracks, progress.activeTrack]
  );

  const trackChapters = useMemo(
    () => localizedChapters.filter((c) => c.trackId === activeTrackMeta.id),
    [localizedChapters, activeTrackMeta.id]
  );

  const activeChapter = useMemo(() => {
    return (
      localizedChapters.find((c) => c.id === progress.activeChapterId) ??
      trackChapters[0] ??
      localizedChapters[0]
    );
  }, [localizedChapters, progress.activeChapterId, trackChapters]);

  const activeIndexInTrack = trackChapters.findIndex(
    (c) => c.id === activeChapter.id
  );
  const prevChapter =
    activeIndexInTrack > 0 ? trackChapters[activeIndexInTrack - 1] : undefined;
  const nextChapter =
    activeIndexInTrack >= 0 && activeIndexInTrack < trackChapters.length - 1
      ? trackChapters[activeIndexInTrack + 1]
      : undefined;

  function handleSelectTrack(trackId: TrackId) {
    const firstInTrack = ALL_CHAPTERS.find((c) => c.trackId === trackId);
    setProgress((prev) => ({
      ...prev,
      activeTrack: trackId,
      activeChapterId: firstInTrack ? firstInTrack.id : prev.activeChapterId,
    }));
    setViewMode('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectChapter(chapterId: string) {
    const target = ALL_CHAPTERS.find((c) => c.id === chapterId);
    if (!target) return;
    setProgress((prev) => ({
      ...prev,
      activeTrack: target.trackId,
      activeChapterId: target.id,
    }));
    setViewMode('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleComplete(chapterId: string) {
    setProgress((prev) => {
      const exists = prev.completedChapters.includes(chapterId);
      const completedChapters = exists
        ? prev.completedChapters.filter((id) => id !== chapterId)
        : [...prev.completedChapters, chapterId];
      return { ...prev, completedChapters };
    });
  }

  function handleToggleBookmark(chapterId: string) {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(chapterId);
      const bookmarks = exists
        ? prev.bookmarks.filter((id) => id !== chapterId)
        : [...prev.bookmarks, chapterId];
      return { ...prev, bookmarks };
    });
  }

  function handleUpdateQuizResult(chapterId: string, result: QuizResult) {
    setProgress((prev) => ({
      ...prev,
      quizScores: {
        ...prev.quizScores,
        [chapterId]: result,
      },
    }));
  }

  function handleToggleTheme() {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }

  function handleChangeFontSize(delta: number) {
    setProgress((prev) => ({
      ...prev,
      fontSize: Math.max(12, Math.min(22, prev.fontSize + delta)),
    }));
  }

  function handleSetFontSize(next: number) {
    setProgress((prev) => ({
      ...prev,
      fontSize: Math.max(12, Math.min(22, Math.round(next))),
    }));
  }

  function handleSetGraphicsScale(next: number) {
    const clamped = Math.max(0.65, Math.min(1.2, Number(next.toFixed(2))));
    setProgress((prev) => ({
      ...prev,
      graphicsScale: clamped,
    }));
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      <div
        className="min-h-screen flex"
        style={{
          backgroundColor: 'var(--bg-page)',
          color: 'var(--ink-primary)',
        }}
      >
        {viewMode !== 'home' && (
          <SidebarToc
            tracks={localizedTracks}
            activeTrack={activeTrackMeta.id}
            onSelectTrack={handleSelectTrack}
            chapters={localizedChapters}
            activeChapterId={activeChapter.id}
            onSelectChapter={handleSelectChapter}
            completedChapters={progress.completedChapters}
            bookmarks={progress.bookmarks}
            quizScores={progress.quizScores}
            isOpenDesktop={isDesktopSidebarOpen}
            isOpenMobile={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onCollapseDesktop={() => setIsDesktopSidebarOpen(false)}
            onGoHome={() => {
              setViewMode('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            allChapters={localizedChapters}
            tracks={localizedTracks}
            activeTrackMeta={activeTrackMeta}
            onSelectTrack={handleSelectTrack}
            completedCountTotal={progress.completedChapters.length}
            totalChapterCount={ALL_CHAPTERS.length}
            theme={progress.theme}
            onToggleTheme={handleToggleTheme}
            fontSize={progress.fontSize}
            onChangeFontSize={handleChangeFontSize}
            onSetFontSize={handleSetFontSize}
            graphicsScale={progress.graphicsScale ?? 0.85}
            onSetGraphicsScale={handleSetGraphicsScale}
            isDesktopSidebarOpen={isDesktopSidebarOpen}
            onOpenDesktopSidebar={() => setIsDesktopSidebarOpen(true)}
            onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
            onJumpToChapter={handleSelectChapter}
            activeView={viewMode}
            onGoHome={() => {
              setViewMode('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showVisualMap={viewMode === 'map'}
            onToggleVisualMap={() =>
              setViewMode((v) => (v === 'map' ? 'chapter' : 'map'))
            }
            showBlog={viewMode === 'blog'}
            onToggleBlog={() => {
              setActiveBlogId(null);
              setViewMode((v) => (v === 'blog' ? 'home' : 'blog'));
            }}
          />

          <main
            key={langAnimKey}
            className={`flex-1 ${langAnimKey > 0 ? 'lang-cinematic-enter' : ''}`}
          >
            {viewMode === 'home' ? (
              <HomePage
                tracks={localizedTracks}
                chapters={localizedChapters}
                activeChapter={activeChapter}
                completedChapters={progress.completedChapters}
                onSelectChapter={handleSelectChapter}
                onSelectTrack={handleSelectTrack}
                onOpenRoadmap={() => setViewMode('map')}
                onOpenBlog={(postId) => {
                  setActiveBlogId(postId ?? null);
                  setViewMode('blog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : viewMode === 'blog' ? (
              <BlogArchiveView
                initialPostId={activeBlogId}
                onSelectChapter={handleSelectChapter}
                onGoHome={() => {
                  setViewMode('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : viewMode === 'map' ? (
              <CourseVisualMap
                tracks={localizedTracks}
                chapters={localizedChapters}
                activeChapterId={activeChapter.id}
                completedChapters={progress.completedChapters}
                onSelectChapter={handleSelectChapter}
                onClose={() => setViewMode('chapter')}
              />
            ) : (
              <ChapterView
                key={`${activeChapter.id}-${lang}`}
                chapter={activeChapter}
                isCompleted={progress.completedChapters.includes(activeChapter.id)}
                isBookmarked={progress.bookmarks.includes(activeChapter.id)}
                fontSize={progress.fontSize}
                quizResult={progress.quizScores[activeChapter.id]}
                prevChapter={prevChapter}
                nextChapter={nextChapter}
                onToggleComplete={handleToggleComplete}
                onToggleBookmark={handleToggleBookmark}
                onUpdateQuizResult={handleUpdateQuizResult}
                onSelectChapter={handleSelectChapter}
              />
            )}
          </main>
        </div>
      </div>
    </LanguageContext.Provider>
  );
}

export default App;
