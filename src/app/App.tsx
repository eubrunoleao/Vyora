import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Shell, Logo } from './Shell';
import { useSettings } from '../features/shared/queries';
import { NotFound } from '../features/shared/NotFound';

const Onboarding = lazy(() =>
  import('../features/onboarding/Onboarding').then((m) => ({ default: m.Onboarding })),
);
const Overview = lazy(() => import('../features/overview/Overview').then((m) => ({ default: m.Overview })));
const Training = lazy(() => import('../features/training/Training').then((m) => ({ default: m.Training })));
const TrainingSession = lazy(() =>
  import('../features/training/TrainingSession').then((m) => ({ default: m.TrainingSession })),
);
const Recovery = lazy(() => import('../features/recovery/Recovery').then((m) => ({ default: m.Recovery })));
const Nutrition = lazy(() => import('../features/nutrition/Nutrition').then((m) => ({ default: m.Nutrition })));
const Performance = lazy(() => import('../features/performance/Performance').then((m) => ({ default: m.Performance })));
const Evolution = lazy(() => import('../features/evolution/Evolution').then((m) => ({ default: m.Evolution })));
const VyoraAI = lazy(() => import('../features/ai/VyoraAI').then((m) => ({ default: m.VyoraAI })));
const Research = lazy(() => import('../features/research/Research').then((m) => ({ default: m.Research })));
const Settings = lazy(() => import('../features/settings/Settings').then((m) => ({ default: m.Settings })));

export function SplashScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5">
      <div className="animate-pulse-soft">
        <Logo />
      </div>
      <div className="h-1 w-24 overflow-hidden rounded-full bg-white/5">
        <div className="h-full w-1/2 animate-pulse-soft rounded-full bg-gradient-to-r from-primary to-primary-soft" />
      </div>
    </div>
  );
}

function RequireOnboarding() {
  const settings = useSettings();
  if (!settings) return <SplashScreen />;
  if (!settings.onboardingDone) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

function OnboardingRoute() {
  const settings = useSettings();
  if (!settings) return <SplashScreen />;
  if (settings.onboardingDone) return <Navigate to="/" replace />;
  return <Onboarding />;
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route
          path="/onboarding"
          element={
            <Suspense fallback={<SplashScreen />}>
              <OnboardingRoute />
            </Suspense>
          }
        />
        <Route element={<RequireOnboarding />}>
          <Route element={<Shell />}>
            <Route index element={<Overview />} />
            <Route path="training" element={<Training />} />
            <Route path="training/:sessionId" element={<TrainingSession />} />
            <Route path="recovery" element={<Recovery />} />
            <Route path="nutrition" element={<Nutrition />} />
            <Route path="performance" element={<Performance />} />
            <Route path="evolution" element={<Evolution />} />
            <Route path="ai" element={<VyoraAI />} />
            <Route path="research" element={<Research />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </HashRouter>
  );
}
