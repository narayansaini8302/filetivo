import { getRelatedTools } from '../../config/tools.config.js';
import ToolGrid from './ToolGrid.jsx';

export default function RelatedTools({ currentTool }) {
  const related = getRelatedTools(currentTool, 4);
  if (related.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="text-[24px] font-semibold text-ink mb-5">Related Tools</h2>
      <ToolGrid tools={related} />
    </section>
  );
}
