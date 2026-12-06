import { useEffect } from 'react';
import { UpdateBanner } from './UpdateBanner';
import { BottomNav } from '../components/layout/BottomNav';
import { ToastProvider } from '../components/layout/Toast';
import { HomeScreen } from '../features/home/HomeScreen';
import { WorkoutsScreen } from '../features/workouts/WorkoutsScreen';
import { WorkoutDetailScreen } from '../features/workouts/WorkoutDetailScreen';
import { SessionScreen } from '../features/session/SessionScreen';
import { HistoryScreen } from '../features/history/HistoryScreen';
import { HistoryDetailScreen } from '../features/history/HistoryDetailScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { tabOf, useRoute, type Route } from './router';

function renderRoute(route: Route) {
  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'workouts':
      return <WorkoutsScreen />;
    case 'workout':
      return <WorkoutDetailScreen id={route.id} />;
    case 'history':
      return <HistoryScreen />;
    case 'historySession':
      return <HistoryDetailScreen id={route.id} />;
    case 'settings':
      return <SettingsScreen />;
    case 'session':
      return <SessionScreen />;
  }
}

export function App() {
  const route = useRoute();
  const tab = tabOf(route);
  // A navegação inferior fica oculta durante o treino para focar no registro.
  const showNav = route.name !== 'session';

  const routeKey = route.name + ('id' in route ? `/${route.id}` : '');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [routeKey]);

  return (
    <ToastProvider>
      <div className="app">
        {showNav && <UpdateBanner />}
        {renderRoute(route)}
        {showNav && tab && <BottomNav active={tab} />}
      </div>
    </ToastProvider>
  );
}
