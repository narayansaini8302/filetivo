import { useRef, useState } from 'react';
import { UploadCloud, File as FileIcon, X } from 'lucide-react';
import { formatBytes } from '../../utils/formatUtils.js';

export default function FileUploader({
  acceptedExtensions = [],
  multiple = false,
  selectedFiles = [],
  onFilesSelected,
  onRemoveFile,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const acceptAttr = acceptedExtensions.map((ext) => `.${ext}`).join(',');

  const handleFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    onFilesSelected(multiple ? [...selectedFiles, ...arr] : [arr[0]]);
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload files by clicking or dragging and dropping"
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-upload border-2 border-dashed p-6 sm:p-10 text-center transition-colors cursor-pointer ${
          dragging
            ? 'border-brand bg-brand-soft'
            : 'border-line bg-surface hover:border-brand'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="mt-4 text-[16px] font-semibold text-ink">
          {dragging ? 'Drop your files here' : `Select or drag & drop ${multiple ? 'files' : 'a file'}`}
        </p>
        <p className="mt-1.5 text-[13px] text-ink-secondary">
          Accepted formats:{' '}
          <span className="font-mono text-ink">
            {acceptedExtensions.map((e) => `.${e.toUpperCase()}`).join(', ')}
          </span>{' '}
          &middot; Max <span className="font-mono">50 MB</span>
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <ul className="space-y-2" aria-label="Selected files">
          {selectedFiles.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-card border border-line bg-bg px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileIcon className="h-5 w-5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-ink">{file.name}</p>
                  <p className="font-mono text-[12px] text-ink-muted">{formatBytes(file.size)}</p>
                </div>
              </div>
              {!disabled && onRemoveFile && (
                <button
                  type="button"
                  onClick={() => onRemoveFile(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-btn p-1.5 text-ink-muted hover:bg-surface hover:text-danger transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
