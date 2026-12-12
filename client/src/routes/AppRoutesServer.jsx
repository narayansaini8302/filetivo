import { Route, Routes } from 'react-router-dom';
import About from '../pages/About.jsx';
import AllTools from '../pages/AllTools.jsx';
import CategoryPage from '../pages/CategoryPage.jsx';
import Contact from '../pages/Contact.jsx';
import FAQPage from '../pages/FAQPage.jsx';
import Home from '../pages/Home.jsx';
import NotFound from '../pages/NotFound.jsx';
import PrivacyPolicy from '../pages/PrivacyPolicy.jsx';
import Terms from '../pages/Terms.jsx';
import ToolPage from '../pages/ToolPage.jsx';
import { getRouteDefinitions } from './routeDefinitions.js';

const pages = {
  Home,
  AllTools,
  About,
  Contact,
  PrivacyPolicy,
  Terms,
  FAQPage,
  CategoryPage,
  ToolPage,
  NotFound,
};

export default function AppRoutesServer() {
  return (
    <Routes>
      {getRouteDefinitions().map(({ path, page, props = {} }) => {
        const Page = pages[page];
        return <Route key={path} path={path} element={<Page {...props} />} />;
      })}
    </Routes>
  );
}
