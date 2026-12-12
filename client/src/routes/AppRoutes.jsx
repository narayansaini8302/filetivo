import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Loader from '../components/common/Loader.jsx';
import { getRouteDefinitions } from './routeDefinitions.js';

const pages = {
  Home: lazy(() => import('../pages/Home.jsx')),
  AllTools: lazy(() => import('../pages/AllTools.jsx')),
  About: lazy(() => import('../pages/About.jsx')),
  Contact: lazy(() => import('../pages/Contact.jsx')),
  PrivacyPolicy: lazy(() => import('../pages/PrivacyPolicy.jsx')),
  Terms: lazy(() => import('../pages/Terms.jsx')),
  FAQPage: lazy(() => import('../pages/FAQPage.jsx')),
  CategoryPage: lazy(() => import('../pages/CategoryPage.jsx')),
  ToolPage: lazy(() => import('../pages/ToolPage.jsx')),
  NotFound: lazy(() => import('../pages/NotFound.jsx')),
};

export default function AppRoutes() {
  return (
    <Routes>
      {getRouteDefinitions().map(({ path, page, props = {} }) => {
        const Page = pages[page];
        return (
          <Route
            key={path}
            path={path}
            element={
              <Suspense
                fallback={
                  <div className="flex min-h-[40vh] items-center justify-center">
                    <Loader label="Loading page..." />
                  </div>
                }
              >
                <Page {...props} />
              </Suspense>
            }
          />
        );
      })}
    </Routes>
  );
}
