export const CATEGORIES = [
  {
    id: 'pdf',
    name: 'PDF Tools',
    slug: 'pdf-tools',
    shortName: 'PDF',
    icon: 'FileText',
    description: 'Convert, merge, split, compress, rotate, and organize PDF documents online.',
    seoTitle: 'Free Online PDF Tools – Merge, Split, Compress & Convert PDF | Filetivo',
    seoDescription: 'Use Filetivo PDF tools to convert PDF to Word, merge, split, compress, rotate, and extract pages online without installing software.',
  },
  {
    id: 'image',
    name: 'Image Tools',
    slug: 'image-tools',
    shortName: 'Images',
    icon: 'Image',
    description: 'Convert, compress, resize, crop, and rotate JPG, PNG, WebP, and SVG images.',
    seoTitle: 'Online Image Converter, Compressor & Resizer | Filetivo',
    seoDescription: 'Convert JPG to PNG, WebP to JPG, compress images, resize dimensions, and rasterize SVG files online with Filetivo.',
  },
  {
    id: 'document',
    name: 'Document Tools',
    slug: 'document-tools',
    shortName: 'Documents',
    icon: 'FileCode2',
    description: 'Convert Word, TXT, and HTML documents cleanly into PDF or text formats.',
    seoTitle: 'Online Document Converter – Word, TXT & HTML to PDF | Filetivo',
    seoDescription: 'Convert DOCX, TXT, and HTML documents online with Filetivo. Extract plain text or generate clean PDFs in seconds.',
  },
  {
    id: 'spreadsheet',
    name: 'Spreadsheet Tools',
    slug: 'spreadsheet-tools',
    shortName: 'Spreadsheets',
    icon: 'Table',
    description: 'Convert Excel spreadsheets, CSV, and JSON data reliably.',
    seoTitle: 'Spreadsheet Converter – Excel, CSV & JSON Tools | Filetivo',
    seoDescription: 'Convert XLSX to CSV, CSV to JSON, JSON to CSV, and Excel to PDF online with Filetivo.',
  },
  {
    id: 'presentation',
    name: 'Presentation Tools',
    slug: 'presentation-tools',
    shortName: 'Presentations',
    icon: 'Presentation',
    description: 'Presentation conversion tools (currently planned for LibreOffice worker deployment).',
    seoTitle: 'Presentation Tools – PPT & PPTX Converters | Filetivo',
    seoDescription: 'Explore upcoming Filetivo presentation utilities for PPT and PPTX conversion.',
  },
  {
    id: 'audio',
    name: 'Audio Tools',
    slug: 'audio-tools',
    shortName: 'Audio',
    icon: 'Music',
    description: 'Convert, compress, trim, and extract audio from MP3, WAV, OGG, and MP4 files.',
    seoTitle: 'Online Audio Converter, Compressor & Trimmer | Filetivo',
    seoDescription: 'Convert MP3 to WAV, WAV to MP3, extract MP4 audio, and trim or compress audio files online with Filetivo.',
  },
  {
    id: 'video',
    name: 'Video Tools',
    slug: 'video-tools',
    shortName: 'Video',
    icon: 'Video',
    description: 'Convert, compress, resize, and trim MP4, WebM, MOV, and MKV videos.',
    seoTitle: 'Online Video Converter, Compressor & Trimmer | Filetivo',
    seoDescription: 'Convert MP4 to WebM, compress videos, resize resolution, trim clips, and extract MP3 audio online with Filetivo.',
  },
  {
    id: 'archive',
    name: 'Archive Tools',
    slug: 'archive-tools',
    shortName: 'Archives',
    icon: 'Archive',
    description: 'Create, extract, compress, and convert ZIP and TAR archives online.',
    seoTitle: 'Online Archive Tools – Create, Extract & Convert ZIP | Filetivo',
    seoDescription: 'Create ZIP archives, extract ZIP bundles, compress files, and convert ZIP to TAR online with Filetivo.',
  },
];

export function getCategoryBySlug(slug) {
  return CATEGORIES.find((c) => c.slug === slug) || null;
}

export function getCategoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}
