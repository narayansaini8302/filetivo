import { SpeedInsights } from '@vercel/speed-insights/react';
import MainLayout from './components/layout/MainLayout.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <>
      <MainLayout>
        <AppRoutes />
      </MainLayout>
      <SpeedInsights />
    </>
  );
}
