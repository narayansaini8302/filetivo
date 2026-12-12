import { useState } from 'react';
import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { api, extractApiError } from '../../services/api.js';
import { formatBytes } from '../../utils/formatUtils.js';
import Button from '../common/Button.jsx';

export default function DownloadResult({ outputFile, onReset }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  if (!outputFile) return null;

  const handleDownload = async () => {
    setIsDownloading(true);
    setDownloadError(null);

    try {
      const response = await api.get(`/download/${encodeURIComponent(outputFile.fileId)}`, {
        responseType: 'blob',
      });
      const downloadUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = outputFile.originalFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData instanceof Blob) {
        const text = await responseData.text();
        try {
          setDownloadError(JSON.parse(text)?.error?.message || 'Download failed. Please try again.');
        } catch {
          setDownloadError(text || 'Download failed. Please try again.');
        }
      } else {
        setDownloadError(extractApiError(error, 'Download failed. Please try again.'));
      }
    } finally {
      setIsDownloading(false);
    }
  };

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
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn bg-brand px-5 py-2.5 text-[14px] font-medium text-white hover:bg-brand-hover disabled:cursor-wait disabled:opacity-70 transition-colors text-center"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {isDownloading ? 'Preparing download...' : `Download ${outputFile.originalFilename}`}
          </span>
        </button>
        <Button variant="secondary" onClick={onReset} className="min-h-[44px] w-full sm:w-auto">
          <RotateCcw className="h-4 w-4" />
          Convert Another File
        </Button>
      </div>
      {downloadError && (
        <p role="alert" className="text-[14px] text-danger">
          {downloadError}
        </p>
      )}
    </div>
  );
}
