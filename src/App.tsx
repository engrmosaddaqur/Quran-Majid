import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { MiniAudioPlayer } from './components/MiniAudioPlayer';
import { SearchModal } from './components/SearchModal';
import { HomeView } from './views/HomeView';
import { QuranView } from './views/QuranView';
import { LearnView } from './views/LearnView';
import { AudioView } from './views/AudioView';
import { BookmarksView } from './views/BookmarksView';
import { ToolsView } from './views/ToolsView';
import { SettingsView } from './views/SettingsView';

const ActiveRoute: React.FC = () => {
  const { activeTab } = useApp();

  switch (activeTab) {
    case 'home':
      return <HomeView />;
    case 'quran':
      return <QuranView />;
    case 'learn':
      return <LearnView />;
    case 'audio':
      return <AudioView />;
    case 'bookmarks':
      return <BookmarksView />;
    case 'tools':
      return <ToolsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <HomeView />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveRoute />
      </AppShell>
      <MiniAudioPlayer />
      <SearchModal />
    </AppProvider>
  );
}
