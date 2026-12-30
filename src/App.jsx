import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RouteEffects from './components/RouteEffects';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';

const Team = lazy(() => import('./pages/Team'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const HackathonDetails = lazy(() => import('./pages/HackathonDetails'));
const Programmes = lazy(() => import('./pages/Programmes'));
const Resources = lazy(() => import('./pages/Resources'));
const Lifecycle = lazy(() => import('./pages/Lifecycle'));
const LifecycleStage = lazy(() => import('./pages/LifecycleStage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const Events = lazy(() => import('./pages/Events'));
const Join = lazy(() => import('./pages/Join'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Showcase = lazy(() => import('./pages/Showcase'));
const Students = lazy(() => import('./pages/Students'));
const StudentPage = lazy(() => import('./pages/StudentPage'));
const Profile = lazy(() => import('./pages/Profile'));
const Admin = lazy(() => import('./pages/Admin'));
const Privacy = lazy(() => import('./pages/Privacy'));
const NotFound = lazy(() => import('./pages/NotFound'));

const App = () => (
  <Router>
    <div className="flex min-h-screen flex-col bg-paper font-sans text-[17px] text-ink antialiased">
      <a href="#main" className="btn btn-main sr-only z-[60] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="grow pt-20 outline-none">
        <ErrorBoundary>
          <Suspense fallback={<div className="min-h-screen" />}>
            <RouteEffects />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/team" element={<Team />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/leaderboard/:slug" element={<HackathonDetails />} />
              <Route path="/programmes" element={<Programmes />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/mldlc" element={<Lifecycle />} />
              <Route path="/mldlc/:stage" element={<LifecycleStage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/events/:id?" element={<Events />} />
              <Route path="/join" element={<Join />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/showcase" element={<Showcase />} />
              <Route path="/students" element={<Students />} />
              <Route path="/students/:handle" element={<StudentPage />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin/*" element={<Admin />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  </Router>
);

export default App;
