import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { useBackendHealth } from "@/hooks/useBackendHealth";
import { useTheme } from "@/hooks/useTheme";
import { AppLayout } from "@/layouts/AppLayout";
import { BiologicalAgePage } from "@/pages/BiologicalAgePage";
import { CoachPage } from "@/pages/CoachPage";
import { FitnessPage } from "@/pages/FitnessPage";
import { LabReportsPage } from "@/pages/LabReportsPage";
import { LandingPage } from "@/pages/LandingPage";
import { LifestyleSimulatorPage } from "@/pages/LifestyleSimulatorPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { PrivacyPage } from "@/pages/PrivacyPage";
import { SocialInsightsPage } from "@/pages/SocialInsightsPage";

export function App() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const health = useBackendHealth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              theme={theme}
              onToggleTheme={toggleTheme}
              health={health}
            />
          }
        />

        <Route
          element={
            <AppLayout
              theme={theme}
              onToggleTheme={toggleTheme}
              health={health}
            />
          }
        >
          <Route path="/overview" element={<OverviewPage health={health} />} />
          <Route path="/biological-age" element={<BiologicalAgePage />} />
          <Route path="/lab-reports" element={<LabReportsPage />} />
          <Route path="/fitness" element={<FitnessPage />} />
          <Route path="/lifestyle" element={<LifestyleSimulatorPage />} />
          <Route path="/social" element={<SocialInsightsPage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route
            path="/privacy"
            element={
              <PrivacyPage
                theme={theme}
                onSetTheme={setTheme}
                health={health}
              />
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
