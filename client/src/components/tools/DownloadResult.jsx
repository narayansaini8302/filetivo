import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { getDownloadUrl } from '../../services/api.js';
import { formatBytes } from '../../utils/formatUtils.js';
import Button from '../common/Button.jsx';

export default function DownloadResult({ outputFile, onReset }) {
  if (!outputFile) return null;
  const downloadHref = getDownloadUrl(outputFile.fileId);

  return (
    <div className="rounded-card border border-success/40 bg-surface p-6 space-y-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-success mt-0.5" />
        <div className="min-w-0">
          <h3 className="text-[18px] font-semibold text-ink">Conversion Complete</h3>
          <p className="mt-1 text-[14px] text-ink-secondary break-words">
            Your file <span className="font-mono text-ink break-all">{outputFile.originalFilename}</span> (
            <span className="font-mono">{formatBytes(outputFile.fileSize)}</span>) is ready.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
        <a
          href={downloadHref}
          download={outputFile.originalFilename}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn bg-brand px-5 py-2.5 text-[14px] font-medium text-white hover:bg-brand-hover transition-colors text-center"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">Download {outputFile.originalFilename}</span>
        </a>
        <Button variant="secondary" onClick={onReset} className="min-h-[44px] w-full sm:w-auto">
          <RotateCcw className="h-4 w-4" />
          Convert Another File
        </Button>
      </div>
    </div>
  );
}
