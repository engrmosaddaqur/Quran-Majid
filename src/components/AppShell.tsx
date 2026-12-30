import React from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  GraduationCap,
  Headphones,
  Home,
  Search,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { t } from '../lib/i18n';
import type { AppTab } from '../types/quran';
import { BrandStarMark, IslamicDivider } from './Ornaments';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeTab, setActiveTab, setSearchOpen, settings, toastMessage, audio } = useApp();
  const isOnline = useOnlineStatus();
  const tr = t(settings.uiLanguage);

  const desktopLinks: Array<{ id: AppTab; label: string }> = [
    { id: 'home', label: tr.navHome },
    { id: 'quran', label: tr.navQuran },
    { id: 'learn', label: tr.navLearn },
    { id: 'audio', label: tr.navAudio },
    { id: 'bookmarks', label: tr.navBookmarks },
  ];

  const mobileTabs: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: tr.navHome, icon: Home },
    { id: 'quran', label: tr.navQuran, icon: BookOpen },
    { id: 'learn', label: tr.navLearn, icon: GraduationCap },
    { id: 'audio', label: tr.navAudio, icon: Headphones },
    { id: 'bookmarks', label: tr.navBookmarks, icon: Bookmark },
  ];

  const hasMiniPlayer =
    audio.isPlaying ||
    audio.isLoading ||
    audio.duration > 0 ||
    audio.ayahNumber > 0 ||
    audio.isBismillah ||
    Boolean(audio.error);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--qm-bg)] text-[var(--qm-ink)] transition-colors duration-200">
      {/* Desktop & Mobile Top Bar — strictly 3 clean zones */}
      <header className="sticky top-0 z-30 border-b border-[var(--qm-gold-line)]/50 bg-[var(--qm-surface)]/92 backdrop-blur-md pt-safe">
        <div className="qm-top-gild" aria-hidden="true" />
        <div className="max-w-7xl mx-auto h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center gap-2.5 text-[var(--qm-primary)] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandStarMark className="w-6 h-6 shrink-0" />
            <span className="font-display text-xl font-bold tracking-tight text-[var(--qm-ink)]">
              {tr.appName}
            </span>
          </button>

          {/* Zone 2: 5 single-line text nav links (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {desktopLinks.map((link) => {
              const active = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => setActiveTab(link.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[var(--qm-primary)]'
                      : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[17px] flex items-center justify-center">
                      <span className="h-[2px] w-full bg-gradient-to-r from-[var(--qm-primary)] via-[var(--qm-gold)] to-[var(--qm-primary)]" />
                      <span
                        className="absolute w-1.5 h-1.5 bg-[var(--qm-gold)] rotate-45"
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Search) on desktop + compact icons on mobile */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              aria-label="Search Quran"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr.search}</span>
            </button>
            <button
              onClick={() => setActiveTab(activeTab === 'tools' ? 'home' : 'tools')}
              className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'tools'
                  ? 'bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)]'
              }`}
              title={tr.prayerTimes}
              aria-label="Prayer Times and Qibla"
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab(activeTab === 'settings' ? 'home' : 'settings')}
              className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)]'
              }`}
              title={tr.navSettings}
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        key={activeTab}
        className={`flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 qm-animate-in ${
          hasMiniPlayer ? 'pb-48 md:pb-28' : 'pb-24 md:pb-12'
        }`}
      >
        {children}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden md:block bg-[var(--qm-surface)]/45 mt-auto">
        <div className="max-w-7xl mx-auto px-8">
          <IslamicDivider />
        </div>
        <div className="max-w-7xl mx-auto px-8 py-5 flex items-center justify-between gap-4 text-xs text-[var(--qm-ink-muted)]">
          <div className="flex items-center gap-2.5">
            <BrandStarMark className="w-4 h-4 text-[var(--qm-primary)] opacity-80" />
            <span className="font-semibold text-[var(--qm-ink)]">{tr.appName}</span>
            <span aria-hidden="true">·</span>
            <span>{tr.versionLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{tr.developerLabel}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('tools')}
              className="hover:text-[var(--qm-primary)] transition-colors cursor-pointer"
            >
              {tr.prayerAndQibla}
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className="hover:text-[var(--qm-primary)] transition-colors cursor-pointer"
            >
              {tr.sourcesAndPrivacy}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (5 tabs, compact height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[60px] border-t border-[var(--qm-border)] bg-[var(--qm-surface)]/95 backdrop-blur-md pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[var(--qm-primary)]' : 'text-[var(--qm-ink-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-intrusive Offline Notice */}
      {!isOnline && (
        <div
          className={`fixed left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-[var(--qm-gold)]/40 bg-[var(--qm-surface)] px-3 py-2 text-xs font-medium text-[var(--qm-ink)] shadow-lg ${
            hasMiniPlayer
              ? 'bottom-[calc(142px+env(safe-area-inset-bottom,0px))] md:bottom-24'
              : 'bottom-18 md:bottom-5'
          }`}
        >
          <WifiOff className="w-3.5 h-3.5 text-[var(--qm-gold)]" />
          {tr.offlineModeNotice}
        </div>
      )}

      {/* Action Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className={`fixed right-4 z-50 rounded-lg bg-[var(--qm-ink)] text-[var(--qm-bg)] px-4 py-2.5 text-xs font-medium shadow-lg ${
            hasMiniPlayer
              ? 'bottom-[calc(142px+env(safe-area-inset-bottom,0px))] md:bottom-24'
              : 'bottom-20 md:bottom-6'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
