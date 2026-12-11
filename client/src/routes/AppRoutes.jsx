import { Route, Routes } from 'react-router-dom';
import { CATEGORIES } from '../config/categories.config.js';
import { getAvailableTools } from '../config/tools.config.js';
import Home from '../pages/Home.jsx';
import AllTools from '../pages/AllTools.jsx';
import CategoryPage from '../pages/CategoryPage.jsx';
import ToolPage from '../pages/ToolPage.jsx';
import About from '../pages/About.jsx';
import Contact from '../pages/Contact.jsx';
import PrivacyPolicy from '../pages/PrivacyPolicy.jsx';
import Terms from '../pages/Terms.jsx';
import FAQPage from '../pages/FAQPage.jsx';
import NotFound from '../pages/NotFound.jsx';

export default function AppRoutes() {
  const availableTools = getAvailableTools();

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/tools" element={<AllTools />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/faq" element={<FAQPage />} />

      {CATEGORIES.map((cat) => (
        <Route key={cat.id} path={`/${cat.slug}`} element={<CategoryPage category={cat} />} />
      ))}

      {availableTools.map((tool) => (
        <Route key={tool.id} path={`/${tool.slug}`} element={<ToolPage tool={tool} />} />
      ))}

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
