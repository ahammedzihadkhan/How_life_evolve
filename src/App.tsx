import { useEffect, useMemo, useState } from 'react';
import { ChapterView } from './components/ChapterView';
import { CourseVisualMap } from './components/CourseVisualMap';
import { HomePage } from './components/HomePage';
import { SidebarToc } from './components/SidebarToc';
import { TopBar } from './components/TopBar';
import { ALL_CHAPTERS } from './data/chapters';
import { TRACKS } from './data/tracks';
import type { QuizResult, TrackId, UserProgress } from './types/textbook';
import { loadProgress, saveProgress } from './utils/storage';

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'home' | 'chapter' | 'map'>('home');

  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveProgress(progress);
  }, [progress]);

  const activeTrackMeta = useMemo(
    () => TRACKS.find((t) => t.id === progress.activeTrack) ?? TRACKS[0],
    [progress.activeTrack]
  );

  const trackChapters = useMemo(
    () => ALL_CHAPTERS.filter((c) => c.trackId === activeTrackMeta.id),
    [activeTrackMeta.id]
  );

  const activeChapter = useMemo(() => {
    return (
      ALL_CHAPTERS.find((c) => c.id === progress.activeChapterId) ??
      trackChapters[0] ??
      ALL_CHAPTERS[0]
    );
  }, [progress.activeChapterId, trackChapters]);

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
      fontSize: Math.max(14, Math.min(22, prev.fontSize + delta)),
    }));
  }

  return (
    <div
      className="min-h-screen flex"
      style={{
        backgroundColor: 'var(--bg-page)',
        color: 'var(--ink-primary)',
      }}
    >
      {viewMode !== 'home' && (
        <SidebarToc
          tracks={TRACKS}
          activeTrack={activeTrackMeta.id}
          onSelectTrack={handleSelectTrack}
          chapters={ALL_CHAPTERS}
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
          allChapters={ALL_CHAPTERS}
          tracks={TRACKS}
          activeTrackMeta={activeTrackMeta}
          completedCountTotal={progress.completedChapters.length}
          totalChapterCount={ALL_CHAPTERS.length}
          theme={progress.theme}
          onToggleTheme={handleToggleTheme}
          fontSize={progress.fontSize}
          onChangeFontSize={handleChangeFontSize}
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
        />

        <main className="flex-1">
          {viewMode === 'home' ? (
            <HomePage
              tracks={TRACKS}
              chapters={ALL_CHAPTERS}
              activeChapter={activeChapter}
              completedChapters={progress.completedChapters}
              onSelectChapter={handleSelectChapter}
              onSelectTrack={handleSelectTrack}
              onOpenRoadmap={() => setViewMode('map')}
            />
          ) : viewMode === 'map' ? (
            <CourseVisualMap
              tracks={TRACKS}
              chapters={ALL_CHAPTERS}
              activeChapterId={activeChapter.id}
              completedChapters={progress.completedChapters}
              onSelectChapter={handleSelectChapter}
              onClose={() => setViewMode('chapter')}
            />
          ) : (
            <ChapterView
              key={activeChapter.id}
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
  );
}

export default App;
