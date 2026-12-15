import React, { useContext, useEffect, useState } from 'react';
import './styles/layout/AppShell.css';
import './styles/layout/RouteStates.css';
import './styles/layout/StudyNav.css';
import { BrowserRouter as Router } from './router';
import AppRoutes from './routes/AppRoutes';
import Sidebar from './components/layout/Sidebar';
import AppHeader from './components/layout/AppHeader';
import Dashboard from './components/dashboard/Dashboard';
import LandingPage from './components/ui/LandingPage';
import { UserProvider, UserContext } from './context/UserContext';
import RewardAnimation from './components/ui/RewardAnimation';
import { defaultUserStats } from './utils/GuestUser';
import MilestoneCelebration from './components/ui/MilestoneCelebration';
import SupportingPage from './components/ui/SupportingPage';
import { LoadingState } from './components/foundations/Primitives';
import { ThemeProvider, useTheme } from './hooks/useTheme';

const Settings = React.lazy(() => import('./components/ui/Settings'));
const LearningPaths = React.lazy(() => import('./components/ui/LearningPaths'));
const AchievementSystem = React.lazy(() => import('./components/ui/AchievementSystem'));
const Leaderboard = React.lazy(() => import('./components/ui/Leaderboard'));

function LazyPage({ children }) {
  return (
    <React.Suspense fallback={<div className="loading-container"><LoadingState label="Loading page" /></div>}>
      {children}
    </React.Suspense>
  );
}

function AppContent() {
  const context = useContext(UserContext);
  const {
    user, userStats, loading, showReward, rewardXP, handleRewardComplete,
    startGuestSession, showMilestone, setShowMilestone, milestoneData,
  } = context;
  const { theme, setTheme } = useTheme();
  const [guestRequested, setGuestRequested] = useState(
    () => new URLSearchParams(window.location.search).get('mode') === 'guest'
  );

  // startGuestSession clears the token and any saved guest progress, so wait for
  // the saved user to load and only start a session when there is none.
  useEffect(() => {
    if (loading || !guestRequested) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('mode');
    window.history.replaceState(window.history.state, '', url);
    try {
      if (!user) startGuestSession();
    } catch { /* Storage is blocked. Show the landing page instead. */ }
    setGuestRequested(false);
  }, [loading, guestRequested, user, startGuestSession]);

  if (loading || (guestRequested && !user)) {
    return <main className="nq-route-state" data-route-focus tabIndex="-1"><LoadingState label="Loading your dashboard" /></main>;
  }

  const pages = {
    landing: <LandingPage />,
    settings: <LazyPage><Settings /></LazyPage>,
    learningPaths: <LazyPage><div className="nq-shell-page"><LearningPaths /></div></LazyPage>,
    achievements: (
      <LazyPage>
        <SupportingPage className="nq-page--awards">
          <AchievementSystem userStats={userStats || defaultUserStats} />
        </SupportingPage>
      </LazyPage>
    ),
    stats: (
      <LazyPage>
        <SupportingPage className="nq-page--board">
          <Leaderboard minimized={false} />
        </SupportingPage>
      </LazyPage>
    ),
  };
  const overlays = <>
    {showReward && <RewardAnimation xpGained={rewardXP} show onComplete={handleRewardComplete} />}
    <MilestoneCelebration show={showMilestone} type={milestoneData.type} data={milestoneData.data} onComplete={() => setShowMilestone(false)} />
  </>;
  const header = <Header theme={theme} onThemeChange={setTheme} />;
  const sidebar = <Sidebar theme={theme} onThemeChange={setTheme} />;

  return <AppRoutes authenticated={!!user} shell={{ header, sidebar }} home={<Dashboard />} overlays={overlays} pages={pages} />;
}

function App() {
  return <ThemeProvider><Router><UserProvider><AppContent /></UserProvider></Router></ThemeProvider>;
}

export function Header(props) {
  const { user, isGuest, logout, userStats } = useContext(UserContext);
  return <AppHeader user={user} isGuest={isGuest ?? user?.isGuest} logout={logout} userStats={userStats} {...props} />;
}

export default App;
