import { CATEGORIES, TOOLS_REGISTRY, getToolById } from '../config/tools.registry.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/error.middleware.js';

export function listTools(req, res) {
  const { category, search, available } = req.query;
  let tools = TOOLS_REGISTRY;

  if (category) {
    tools = tools.filter((t) => t.category === category);
  }
  if (available === 'true') {
    tools = tools.filter((t) => t.available);
  }
  if (search && typeof search === 'string') {
    const q = search.trim().toLowerCase();
    tools = tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.inputFormats.some((f) => f.includes(q)) ||
        t.outputFormats.some((f) => f.includes(q))
    );
  }

  res.set('Cache-Control', 'public, max-age=300');
  return sendSuccess(res, { categories: CATEGORIES, tools, total: tools.length });
}

export function getTool(req, res, next) {
  const tool = getToolById(req.params.toolId);
  if (!tool) {
    return next(new AppError('Tool not found.', 404, 'TOOL_NOT_FOUND'));
  }
  res.set('Cache-Control', 'public, max-age=300');
  return sendSuccess(res, { tool });
}
