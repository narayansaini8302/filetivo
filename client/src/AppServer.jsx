import MainLayout from './components/layout/MainLayout.jsx';
import AppRoutesServer from './routes/AppRoutesServer.jsx';

export default function AppServer() {
  return (
    <MainLayout>
      <AppRoutesServer />
    </MainLayout>
  );
}
