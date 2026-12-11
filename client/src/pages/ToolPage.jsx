import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Info, RotateCcw } from 'lucide-react';
import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema, buildFaqSchema, buildSoftwareAppSchema } from '../seo/structuredData.js';
import { getCategoryById } from '../config/categories.config.js';
import { validateFilesClient } from '../utils/fileUtils.js';
import { useUpload } from '../hooks/useUpload.js';
import { useConversion } from '../hooks/useConversion.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import Button from '../components/common/Button.jsx';
import FileUploader from '../components/tools/FileUploader.jsx';
import ConversionProgress from '../components/tools/ConversionProgress.jsx';
import DownloadResult from '../components/tools/DownloadResult.jsx';
import RelatedTools from '../components/tools/RelatedTools.jsx';
import FAQSection from '../components/sections/FAQSection.jsx';

export default function ToolPage({ tool }) {
  const category = getCategoryById(tool.category);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [clientError, setClientError] = useState(null);
  const [options, setOptions] = useState(() => {
    const defaults = {};
    (tool.options || []).forEach((opt) => {
      defaults[opt.key] = opt.default ?? '';
    });
    return defaults;
  });

  const { uploading, uploadProgress, uploadError, upload, resetUpload } = useUpload();
  const { job, converting, conversionError, convert, resetConversion } = useConversion();

  useEffect(() => {
    setSelectedFiles([]);
    setClientError(null);
    const defaults = {};
    (tool.options || []).forEach((opt) => {
      defaults[opt.key] = opt.default ?? '';
    });
    setOptions(defaults);
    resetUpload();
    resetConversion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  const breadcrumbs = [
    { label: 'Home', href: '/' },
    ...(category ? [{ label: category.name, href: `/${category.slug}` }] : []),
    { label: tool.name, href: `/${tool.slug}` },
  ];

  const handleFilesSelected = (files) => {
    setClientError(null);
    const check = validateFilesClient(files, tool.inputFormats, tool.multipleFiles);
    if (!check.valid) {
      setClientError(check.error);
      return;
    }
    setSelectedFiles(files);
  };

  const handleRemoveFile = (idx) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setClientError(null);
  };

  const handleConvert = async () => {
    setClientError(null);
    const check = validateFilesClient(selectedFiles, tool.inputFormats, tool.multipleFiles);
    if (!check.valid) {
      setClientError(check.error);
      return;
    }

    try {
      const uploaded = await upload(tool.id, selectedFiles);
      const fileIds = uploaded.map((f) => f.fileId);
      await convert(tool.id, fileIds, options);
    } catch {
      // Errors are captured in uploadError / conversionError
    }
  };

  const handleReset = () => {
    setSelectedFiles([]);
    setClientError(null);
    resetUpload();
    resetConversion();
  };

  const activeError = clientError || uploadError || conversionError;
  const isBusy = uploading || converting;
  const isComplete = job?.status === 'completed' && job?.outputFile;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title={tool.seoTitle}
        description={tool.seoDescription}
        canonicalPath={`/${tool.slug}`}
        keywords={tool.keywords}
        structuredData={[
          buildBreadcrumbSchema(breadcrumbs),
          buildSoftwareAppSchema(tool),
          buildFaqSchema(tool.faqs),
        ]}
      />

      <Breadcrumb items={breadcrumbs} />

      <header className="mb-8">
        <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">
          {tool.name} Online
        </h1>
        <p className="mt-2.5 text-[16px] text-ink-secondary leading-relaxed">{tool.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[12px]">
          <span className="rounded-btn border border-line bg-surface px-2.5 py-1 text-ink">
            Input: {tool.inputFormats.map((f) => f.toUpperCase()).join(', ')}
          </span>
          <span className="rounded-btn border border-line bg-surface px-2.5 py-1 text-ink">
            Output: {tool.outputFormats.map((f) => f.toUpperCase()).join(', ')}
          </span>
          <span className="rounded-btn border border-line bg-surface px-2.5 py-1 text-ink-secondary">
            Max size: 50 MB
          </span>
        </div>
      </header>

      {/* Main Tool Workspace */}
      <section className="rounded-card border border-line bg-bg p-5 sm:p-8 space-y-6">
        {!isComplete && (
          <FileUploader
            acceptedExtensions={tool.inputFormats}
            multiple={tool.multipleFiles}
            selectedFiles={selectedFiles}
            onFilesSelected={handleFilesSelected}
            onRemoveFile={handleRemoveFile}
            disabled={isBusy}
          />
        )}

        {!isComplete && tool.options && tool.options.length > 0 && (
          <div className="rounded-card border border-line bg-surface p-4 sm:p-5 space-y-4">
            <h2 className="text-[15px] font-semibold text-ink">Conversion Settings</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {tool.options.map((opt) => (
                <div key={opt.key}>
                  <label htmlFor={`opt-${opt.key}`} className="block text-[13px] font-medium text-ink mb-1.5">
                    {opt.label}
                  </label>
                  {opt.type === 'select' ? (
                    <select
                      id={`opt-${opt.key}`}
                      value={options[opt.key] ?? ''}
                      disabled={isBusy}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [opt.key]: e.target.value }))}
                      className="w-full min-h-[44px] rounded-btn border border-line bg-bg px-3 py-2 text-[16px] sm:text-[14px] text-ink focus:border-brand focus:outline-none"
                    >
                      {opt.choices.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`opt-${opt.key}`}
                      type={opt.type === 'number' ? 'number' : 'text'}
                      min={opt.min}
                      max={opt.max}
                      value={options[opt.key] ?? ''}
                      disabled={isBusy}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [opt.key]: e.target.value }))}
                      className="w-full min-h-[44px] rounded-btn border border-line bg-bg px-3 py-2 text-[16px] sm:text-[14px] text-ink focus:border-brand focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-card border border-danger/40 bg-danger/10 p-4 text-[14px] text-danger"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1 font-medium underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {isBusy && <ConversionProgress uploading={uploading} uploadProgress={uploadProgress} job={job} />}

        {isComplete && <DownloadResult outputFile={job.outputFile} onReset={handleReset} />}

        {!isComplete && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              size="lg"
              disabled={selectedFiles.length === 0 || isBusy}
              onClick={handleConvert}
              className="w-full sm:w-auto"
            >
              <span>{isBusy ? 'Processing...' : `Convert with ${tool.name}`}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            {selectedFiles.length > 0 && !isBusy && (
              <Button variant="ghost" onClick={handleReset}>
                Clear files
              </Button>
            )}
          </div>
        )}
      </section>

      {tool.limitation && (
        <div className="mt-6 flex items-start gap-3 rounded-card border border-line bg-surface p-4 text-[14px] text-ink-secondary">
          <Info className="h-5 w-5 shrink-0 text-brand mt-0.5" />
          <p>{tool.limitation}</p>
        </div>
      )}

      {/* How-To Instructions */}
      <section className="mt-12">
        <h2 className="text-[24px] font-semibold text-ink mb-4">How to Use {tool.name}</h2>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {tool.instructions.map((stepText, idx) => (
            <li key={idx} className="rounded-card border border-line bg-surface p-5">
              <span className="font-mono text-[12px] font-semibold text-brand">STEP {idx + 1}</span>
              <p className="mt-2 text-[14px] text-ink leading-relaxed">{stepText}</p>
            </li>
          ))}
        </ol>
      </section>

      <FAQSection faqs={tool.faqs} title={`${tool.name} FAQs`} />

      <RelatedTools currentTool={tool} />
    </div>
  );
}
