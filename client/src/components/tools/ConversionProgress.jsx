import Loader from '../common/Loader.jsx';

export default function ConversionProgress({ uploading, uploadProgress, job }) {
  if (!uploading && !job) return null;

  const label = uploading
    ? `Uploading file... ${uploadProgress}%`
    : job?.status === 'queued'
    ? 'Queued for processing...'
    : job?.status === 'processing'
    ? 'Converting your file...'
    : 'Finalizing...';

  const percent = uploading ? uploadProgress : job?.progress || 25;

  return (
    <div className="rounded-card border border-line bg-surface p-5 space-y-3" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-4">
        <Loader label={label} />
        <span className="font-mono text-[13px] font-medium text-ink">{percent}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
        <div
          className="h-full bg-brand transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(5, percent))}%` }}
        />
      </div>
    </div>
  );
}
