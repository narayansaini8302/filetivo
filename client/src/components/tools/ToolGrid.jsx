import ToolCard from './ToolCard.jsx';

export default function ToolGrid({ tools = [], emptyMessage = 'No tools found.' }) {
  if (!tools.length) {
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center text-[15px] text-ink-secondary">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {tools.map((tool) => (
        <ToolCard key={tool.id} tool={tool} />
      ))}
    </div>
  );
}
