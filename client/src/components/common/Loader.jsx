import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Processing...' }) {
  return (
    <div className="inline-flex items-center gap-2 text-[14px] text-ink-secondary" role="status" aria-live="polite">
      <Loader2 className="h-4 w-4 animate-spin text-brand" />
      <span>{label}</span>
    </div>
  );
}
