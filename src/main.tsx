import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/italiana/400.css';
import '@fontsource-variable/bodoni-moda/index.css';
import '@fontsource-variable/bodoni-moda/wght-italic.css';
import '@fontsource-variable/dm-sans/index.css';
import './styles/app.css';
import App from './App';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const isAdminRoute = () => window.location.hash.startsWith('#/admin');

function Root() {
  const [admin, setAdmin] = useState(isAdminRoute);
  useEffect(() => {
    const onHash = () => setAdmin(isAdminRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (admin) {
    return (
      <Suspense fallback={<div className="adm-boot">Loading dashboard…</div>}>
        <AdminApp />
      </Suspense>
    );
  }
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
