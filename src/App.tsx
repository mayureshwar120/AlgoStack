import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { LoginPage } from './features/auth/pages/LoginPage';
import { RegisterPage } from './features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from './features/auth/pages/ForgotPasswordPage';
import { ExtensionConnectPage } from './features/auth/pages/ExtensionConnectPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ImportPage } from './features/import/pages/ImportPage';
import { KnowledgeVaultPage } from './features/vault/pages/KnowledgeVaultPage';
import { ProblemDetailsPage } from './features/vault/pages/ProblemDetailsPage';
import { PlaceholderPage } from './features/placeholders/PlaceholderPage';
import { LearningEnginePage } from './features/learning/pages/LearningEnginePage';
import FlashcardsPage from './features/flashcards/pages/FlashcardsPage';
import DeckPage from './features/flashcards/pages/DeckPage';
import ReviewPage from './features/flashcards/pages/ReviewPage';
import PlaygroundPage from './features/playground/pages/PlaygroundPage';
import AccountPage from './features/account/pages/AccountPage';
import { LandingPage } from './features/landing/pages/LandingPage';
import { useSettingsStore } from './store/settingsStore';

export default function App() {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/extension/connect" element={<ExtensionConnectPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="/vault" element={<KnowledgeVaultPage />} />
            <Route path="/vault/:problemId" element={<ProblemDetailsPage />} />
            <Route path="/learning-engine" element={<LearningEnginePage />} />
            <Route path="/memory-engine" element={<Navigate to="/learning-engine" replace />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
            <Route path="/flashcards/:deckId" element={<DeckPage />} />
            <Route path="/flashcards/:deckId/:problemId" element={<ReviewPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/profile" element={<Navigate to="/account" replace />} />
            <Route path="/settings" element={<Navigate to="/account" replace />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
