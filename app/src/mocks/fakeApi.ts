import {
  FLAT_FOLDERS,
  type ApiEnvelope,
  type ApiMeta,
  type DeadlineItem,
  type DocType,
  type DocumentAnalysis,
  type DocumentListItem,
  type DocumentListResult,
  type FileDocumentRequest,
  type FiledDocument,
  type FolderName,
  type FolderOverview,
  type HealthStatus,
  type SearchAnswer,
  type SearchSource,
} from '../api/types';

const MOCK_MODEL = 'Qwen3-VL-4B-Instruct-GGUF';

interface StagedMockUpload {
  analysis: DocumentAnalysis;
  fileUrl: string;
  pages: number;
  filedResult?: FiledDocument;
}

const pdfBlobCache = new Map<string, string>();
const stagedUploads = new Map<string, StagedMockUpload>();
const documentFileUrls = new Map<string, string>();

function escapePdfText(input: string): string {
  // Keep ASCII-safe characters for the minimal synthetic PDF stream.
  const ascii = input
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
    .replace(/€/g, 'EUR')
    .replace(/[^\x20-\x7E]/g, ' ');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function createSyntheticPdfBlobUrl(docId: string, heading: string, lines: string[]): string {
  const existing = pdfBlobCache.get(docId);
  if (existing) return existing;

  const textOps: string[] = ['BT', '/F1 18 Tf', '56 760 Td', `(${escapePdfText(heading)}) Tj`, '/F1 11 Tf', '0 -28 Td'];
  for (const line of lines) {
    textOps.push(`(${escapePdfText(line)}) Tj`, '0 -18 Td');
  }
  textOps.push('ET');
  const streamContent = textOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  pdfBlobCache.set(docId, url);
  return url;
}

const documentsStore: DocumentListItem[] = [
  {
    document_id: 'doc_mediamarkt_wm',
    filename: '2025_03_14_MediaMarkt_WashingMachine.pdf',
    folder: 'Invoices',
    doc_type: 'invoice',
    date: '2025-03-14',
    sender: 'MediaMarkt',
    amount: 549.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_mediamarkt_wm/file',
    sha256: '9f2c4a1b8e72d0441a93b6f7c2d09e18b4a7f2d1',
    title: 'Washing Machine',
    summary: '1x Bosch Serie 6 Waschmaschine WGG244, total 549.00 EUR, manufacturer warranty 24 months until 14 Mar 2027.',
    pages: 2,
    confidence: 0.94,
    warranty_until: '2027-03-14',
    added_label: 'Just now',
  },
  {
    document_id: 'doc_allianz_car',
    filename: '2026_12_04_Allianz_CarInsurance_Policy.pdf',
    folder: 'Insurance',
    doc_type: 'insurance',
    date: '2026-12-04',
    sender: 'Allianz',
    amount: 612.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_allianz_car/file',
    sha256: '7c3b20e91a5d4817d2c68f02e3a41957b102cc3a',
    title: 'Car Insurance Policy',
    summary: 'Comprehensive vehicle insurance policy renewal effective 01 Jan 2027.',
    pages: 4,
    confidence: 0.92,
    added_label: '2 days ago',
  },
  {
    document_id: 'doc_vodafone_nov',
    filename: '2026_11_28_Vodafone_Internet_Nov.pdf',
    folder: 'Invoices',
    doc_type: 'invoice',
    date: '2026-11-28',
    sender: 'Vodafone',
    amount: 44.99,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_vodafone_nov/file',
    sha256: '5a8e110c42b67c19f901a4e733b05d1c8402ea11',
    title: 'Internet & Fiber Nov',
    summary: 'Monthly Gigabit fiber internet statement for November 2026 (44.99 EUR).',
    pages: 3,
    confidence: 0.95,
    added_label: '1 week ago',
  },
  {
    document_id: 'doc_landlord_rent',
    filename: '2026_11_15_Landlord_RentContract_Update.pdf',
    folder: 'Contracts',
    doc_type: 'contract',
    date: '2026-11-15',
    sender: 'Hausverwaltung Mitte',
    amount: 1180.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_landlord_rent/file',
    sha256: '4d91a03e77c258b1f402a981e062c44f12b7d019',
    title: 'Rent Contract Update',
    summary: 'Updated residential lease addendum covering utility prepayments.',
    pages: 5,
    confidence: 0.91,
    added_label: '3 weeks ago',
  },
  {
    document_id: 'doc_apple_charger',
    filename: '2026_09_19_Apple_MacBook_Charger.pdf',
    folder: 'Invoices',
    doc_type: 'invoice',
    date: '2026-09-19',
    sender: 'Apple',
    amount: 89.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_apple_charger/file',
    sha256: '2b84fe19a3110c54e882b17c420091ae74011d88',
    title: 'MacBook USB-C Charger',
    summary: 'Apple 96W USB-C Power Adapter invoice (89.00 EUR, 2-year statutory warranty).',
    pages: 1,
    confidence: 0.93,
    warranty_until: '2028-09-19',
    added_label: '2 months ago',
  },
  {
    document_id: 'doc_ikea_desk',
    filename: '2026_07_04_IKEA_Desk_Receipt.pdf',
    folder: 'Invoices',
    doc_type: 'receipt',
    date: '2026-07-04',
    sender: 'IKEA',
    amount: 279.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_ikea_desk/file',
    sha256: '81a0e4c912d6a4f30b1992c7e004f88a1c615b20',
    title: 'Standing Desk Receipt',
    summary: 'IKEA MITTZON sit/stand desk frame receipt (279.00 EUR).',
    pages: 1,
    confidence: 0.9,
    added_label: '5 months ago',
  },
  {
    document_id: 'doc_vattenfall_elec',
    filename: '2026_05_12_Vattenfall_Electricity.pdf',
    folder: 'Invoices',
    doc_type: 'invoice',
    date: '2026-05-12',
    sender: 'Vattenfall',
    amount: 112.4,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_vattenfall_elec/file',
    sha256: '1f93d08b5520e12a773c44b98d12a66f30e219ab',
    title: 'Electricity Statement',
    summary: 'Annual electricity bill and meter reconciliation from Vattenfall (112.40 EUR).',
    pages: 4,
    confidence: 0.89,
    added_label: '7 months ago',
  },
  {
    document_id: 'doc_amazon_hub',
    filename: '2026_02_08_Amazon_USB_Hub.pdf',
    folder: 'Invoices',
    doc_type: 'invoice',
    date: '2026-02-08',
    sender: 'Amazon',
    amount: 34.5,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_amazon_hub/file',
    sha256: '6e02c9d17b4328e910a44f320d1b873e55f092ac',
    title: 'USB-C Multiport Hub',
    summary: 'Anker USB-C 7-in-1 Hub order invoice (34.50 EUR).',
    pages: 1,
    confidence: 0.91,
    added_label: '10 months ago',
  },
  {
    document_id: 'doc_dkb_statement',
    filename: '2026_11_30_DKB_MonthlyStatement.pdf',
    folder: 'Bank',
    doc_type: 'bank',
    date: '2026-11-30',
    sender: 'DKB',
    amount: null,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_dkb_statement/file',
    sha256: '3d71f0e819a22b44c981d7e231f0a61b90e44711',
    title: 'Checking Statement Nov',
    summary: 'Monthly account statement for November 2026.',
    pages: 3,
    confidence: 0.94,
    added_label: '1 week ago',
  },
  {
    document_id: 'doc_finanzamt_tax',
    filename: '2026_08_21_Finanzamt_Assessment_2025.pdf',
    folder: 'Taxes',
    doc_type: 'tax',
    date: '2026-08-21',
    sender: 'Finanzamt Berlin',
    amount: 420.0,
    currency: 'EUR',
    status: 'filed',
    file_url: '/api/documents/doc_finanzamt_tax/file',
    sha256: 'a901c22e84d11f7b520e331c9a0d22f6814e3b09',
    title: 'Income Tax Assessment 2025',
    summary: 'Tax assessment notice for 2025 with 2026 filing deadline reminder.',
    pages: 6,
    confidence: 0.91,
    added_label: '4 months ago',
  },
  {
    document_id: 'doc_charite_lab',
    filename: '2026_10_09_Charite_LabReport.pdf',
    folder: 'Medical',
    doc_type: 'medical',
    date: '2026-10-09',
    sender: 'Charite Berlin',
    amount: null,
    currency: null,
    status: 'filed',
    file_url: '/api/documents/doc_charite_lab/file',
    sha256: 'b440e71c3a89d22014c8f9910e2d6b44a10f92c8',
    title: 'Annual Blood Panel',
    summary: 'Routine blood panel lab results in standard range.',
    pages: 2,
    confidence: 0.9,
    added_label: '2 months ago',
  },
  {
    document_id: 'doc_bosch_warranty',
    filename: '2025_03_20_Bosch_WarrantyCard.pdf',
    folder: 'Other',
    doc_type: 'other',
    date: '2025-03-20',
    sender: 'Bosch Home',
    amount: null,
    currency: null,
    status: 'filed',
    file_url: '/api/documents/doc_bosch_warranty/file',
    sha256: 'c7129f08a124e9b65c30d84f71e09b223a18d772',
    title: 'Bosch Warranty Card',
    summary: 'Extended manufacturer warranty registration for Bosch WGG24400 washing machine.',
    pages: 1,
    confidence: 0.86,
    warranty_until: '2027-03-14',
    added_label: '1 year ago',
  },
];

export const MOCK_DEADLINES: DeadlineItem[] = [
  {
    id: 'dl_warranty_wm',
    title: 'Washing machine warranty',
    due_date: '2027-03-14',
    document_id: 'doc_mediamarkt_wm',
  },
  {
    id: 'dl_car_ins',
    title: 'Car insurance renewal',
    due_date: '2027-01-01',
    document_id: 'doc_allianz_car',
  },
  {
    id: 'dl_tax_2026',
    title: 'Tax return 2026',
    due_date: '2027-07-31',
    document_id: 'doc_finanzamt_tax',
  },
];

export const INITIAL_SHOWCASE_ANALYSIS: DocumentAnalysis = {
  upload_id: 'upl_showcase_mm',
  original_filename: 'scan_0042.pdf',
  doc_type: 'invoice',
  title: 'Washing Machine',
  date: '2025-03-14',
  sender: 'MediaMarkt',
  amount: 549.0,
  currency: 'EUR',
  items: ['Bosch Serie 6 washing machine WGG24400'],
  summary: 'Invoice from MediaMarkt for a Bosch Serie 6 washing machine, 549.00 EUR, 24-month warranty.',
  language: 'de',
  suggested_filename: '2025_03_14_MediaMarkt_WashingMachine.pdf',
  suggested_folder: 'Invoices',
  reason: 'invoice header, seller MediaMarkt, item "Bosch Serie 6 washing machine".',
  confidence: 0.94,
  quality: {
    status: 'green',
    image_checks: null,
    missing_fields: [],
    math_ok: null,
    message: null,
  },
};

export const INITIAL_SHOWCASE_FILED: FiledDocument = {
  document_id: 'doc_mediamarkt_wm',
  filename: '2025_03_14_MediaMarkt_WashingMachine.pdf',
  folder: 'Invoices',
  folder_created: false,
  indexed: true,
  sha256: '9f2c4a1b8e72d0441a93b6f7c2d09e18b4a7f2d1',
};

function makeMeta(durationS: number): ApiMeta {
  return {
    model: MOCK_MODEL,
    device: 'GPU',
    duration_s: durationS,
    tokens_per_s: 34.2,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  return cleaned || 'Document';
}

function inferMetadataFromFilename(filename: string): {
  folder: FolderName;
  docType: DocType;
  sender: string;
  amount: number | null;
  slug: string;
  reason: string;
} {
  const lower = filename.toLowerCase();
  const tokens = new Set(lower.split(/[^a-z0-9]+/).filter(Boolean));
  const hasWord = (...words: string[]) => words.some((w) => tokens.has(w));

  if (lower.includes('allianz') || lower.includes('insurance') || lower.includes('versicherung')) {
    return {
      folder: 'Insurance',
      docType: 'insurance',
      sender: 'Allianz',
      amount: 184.5,
      slug: 'PolicyUpdate',
      reason: 'Insurance policy wording and coverage schedule detected.',
    };
  }
  if (lower.includes('contract') || lower.includes('vertrag') || lower.includes('miete') || hasWord('rent', 'lease')) {
    return {
      folder: 'Contracts',
      docType: 'contract',
      sender: 'Hausverwaltung',
      amount: null,
      slug: 'LeaseAgreement',
      reason: 'Contractual terms and signature block matched Contracts.',
    };
  }
  if (lower.includes('steuer') || lower.includes('finanzamt') || hasWord('tax', 'taxes')) {
    return {
      folder: 'Taxes',
      docType: 'tax',
      sender: 'Finanzamt',
      amount: 310.0,
      slug: 'TaxStatement',
      reason: 'Tax assessment identifiers matched Taxes.',
    };
  }
  if (lower.includes('bank') || lower.includes('konto') || hasWord('dkb', 'ing', 'statement')) {
    return {
      folder: 'Bank',
      docType: 'bank',
      sender: 'DKB',
      amount: null,
      slug: 'AccountStatement',
      reason: 'IBAN and monthly balance summary matched Bank.',
    };
  }
  if (lower.includes('medical') || lower.includes('doctor') || lower.includes('arzt') || hasWord('med', 'lab', 'clinic')) {
    return {
      folder: 'Medical',
      docType: 'medical',
      sender: 'Praxis Mitte',
      amount: 65.0,
      slug: 'MedicalReport',
      reason: 'Medical report header and diagnostic lines matched Medical.',
    };
  }
  if (lower.includes('manual') || hasWord('other', 'misc')) {
    return {
      folder: 'Other',
      docType: 'other',
      sender: 'General',
      amount: null,
      slug: sanitizeSlug(filename),
      reason: 'General correspondence without invoice or contract markers.',
    };
  }
  const sender = lower.includes('vodafone')
    ? 'Vodafone'
    : lower.includes('ikea')
      ? 'IKEA'
      : lower.includes('apple')
        ? 'Apple'
        : lower.includes('amazon')
          ? 'Amazon'
          : lower.includes('mediamarkt')
            ? 'MediaMarkt'
            : 'AcmeStore';
  return {
    folder: 'Invoices',
    docType: 'invoice',
    sender,
    amount: 129.0,
    slug: sanitizeSlug(filename),
    reason: `Invoice header and line totals from ${sender} matched Invoices.`,
  };
}

function makeUniqueFilename(desired: string, folder: FolderName, excludeDocId?: string): string {
  const existing = new Set(
    documentsStore
      .filter((doc) => doc.folder === folder && doc.document_id !== excludeDocId)
      .map((doc) => doc.filename.toLowerCase())
  );
  if (!existing.has(desired.toLowerCase())) return desired;
  const dot = desired.lastIndexOf('.');
  const base = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : '.pdf';
  let suffix = 2;
  while (existing.has(`${base}_${suffix}${ext}`.toLowerCase())) {
    suffix += 1;
  }
  return `${base}_${suffix}${ext}`;
}

function fakeSha256(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `${hex}a91c4e08b32f7d19046c2a8b551e93f0`;
}

function revokeUnfiledUploads(): void {
  for (const [id, entry] of stagedUploads.entries()) {
    if (!entry.filedResult) {
      if (entry.fileUrl.startsWith('blob:') && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(entry.fileUrl);
      }
      stagedUploads.delete(id);
    }
  }
}

export async function mockGetHealth(): Promise<ApiEnvelope<HealthStatus>> {
  await delay(80);
  return {
    ok: true,
    result: {
      status: 'online',
      host_label: 'Julius-PC · local',
      lemonade_reachable: true,
      active_model: MOCK_MODEL,
      device: 'GPU',
      tokens_per_s: 34.2,
      telemetry: false,
    },
    warnings: [],
    meta: makeMeta(0.1),
    error: null,
  };
}

export async function mockAnalyzeDocument(file: File): Promise<ApiEnvelope<DocumentAnalysis>> {
  await delay(320);
  const lower = file.name.toLowerCase();
  if (file.size === 0 || lower.includes('corrupt') || lower.includes('unreadable') || lower.includes('empty')) {
    return {
      ok: false,
      result: null,
      warnings: [],
      meta: makeMeta(0.4),
      error: {
        code: 'invalid_input',
        message: "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text.",
      },
    };
  }

  revokeUnfiledUploads();

  const uploadId = `upl_${Math.random().toString(36).slice(2, 10)}`;
  const fileUrl = URL.createObjectURL(file);
  const inferred = inferMetadataFromFilename(file.name);
  const today = '2026-12-11';
  const lowConfidence = lower.includes('low') || lower.includes('unsure');
  const redQuality = lower.includes('blurry') || lower.includes('red');
  const partialPages = lower.includes('partial');

  const confidence = redQuality ? 0.52 : lowConfidence ? 0.45 : 0.94;
  const warnings = partialPages
    ? ['Skipped page 1 (no extractable text); keeping original 1-based page numbers (page 2).']
    : lowConfidence
      ? ['unsure: total amount could not be read reliably']
      : [];

  const suggestedFilename = `${today.replace(/-/g, '_')}_${inferred.sender.replace(/\s+/g, '')}_${inferred.slug}.pdf`;
  const analysis: DocumentAnalysis = {
    upload_id: uploadId,
    original_filename: file.name,
    doc_type: inferred.docType,
    title: inferred.slug.replace(/([a-z])([A-Z])/g, '$1 $2'),
    date: today,
    sender: inferred.sender,
    amount: lowConfidence ? null : inferred.amount,
    currency: lowConfidence ? null : inferred.amount !== null ? 'EUR' : null,
    items: [inferred.slug],
    summary: `${inferred.docType} from ${inferred.sender} (${inferred.slug}).`,
    language: 'en',
    suggested_filename: suggestedFilename,
    suggested_folder: inferred.folder,
    reason: inferred.reason,
    confidence,
    quality: {
      status: redQuality ? 'red' : lowConfidence ? 'yellow' : 'green',
      image_checks: null,
      missing_fields: lowConfidence ? ['amount'] : [],
      math_ok: null,
      message: redQuality
        ? 'Image check failed: document appears too blurry to read totals safely.'
        : lowConfidence
          ? 'Expected amount field missing — verify filename and folder before filing.'
          : null,
    },
  };

  stagedUploads.set(uploadId, {
    analysis,
    fileUrl,
    pages: partialPages ? 2 : 1,
  });

  return {
    ok: true,
    result: analysis,
    warnings,
    meta: makeMeta(2.1),
    error: null,
  };
}

export async function mockFileDocument(payload: FileDocumentRequest): Promise<ApiEnvelope<FiledDocument>> {
  await delay(160);
  const staged = stagedUploads.get(payload.upload_id);
  if (!staged) {
    return {
      ok: false,
      result: null,
      warnings: [],
      meta: makeMeta(0.2),
      error: {
        code: 'not_fileable',
        message: 'Analyze the document again before filing it.',
      },
    };
  }
  if (staged.filedResult) {
    return {
      ok: true,
      result: staged.filedResult,
      warnings: [],
      meta: makeMeta(0.1),
      error: null,
    };
  }

  const targetFolder: FolderName = (FLAT_FOLDERS as readonly string[]).includes(payload.folder)
    ? payload.folder
    : 'Other';
  const safeName = payload.filename.trim() || staged.analysis.suggested_filename;
  const finalFilename = makeUniqueFilename(safeName, targetFolder);
  const docId = `doc_${Math.random().toString(36).slice(2, 10)}`;
  const sha = fakeSha256(`${payload.upload_id}:${finalFilename}`);

  const filed: FiledDocument = {
    document_id: docId,
    filename: finalFilename,
    folder: targetFolder,
    folder_created: false,
    indexed: true,
    sha256: sha,
  };

  staged.filedResult = filed;
  documentFileUrls.set(docId, staged.fileUrl);

  documentsStore.unshift({
    document_id: docId,
    filename: finalFilename,
    folder: targetFolder,
    doc_type: staged.analysis.doc_type,
    date: staged.analysis.date,
    sender: staged.analysis.sender,
    amount: staged.analysis.amount,
    currency: staged.analysis.currency,
    status: 'filed',
    file_url: `/api/documents/${docId}/file`,
    sha256: sha,
    title: staged.analysis.title,
    summary: staged.analysis.summary,
    pages: staged.pages,
    confidence: staged.analysis.confidence,
    added_label: 'Just now',
  });

  return {
    ok: true,
    result: filed,
    warnings: [],
    meta: makeMeta(0.3),
    error: null,
  };
}

export async function mockUpdateDocument(
  documentId: string,
  filename: string,
  folder: FolderName
): Promise<ApiEnvelope<DocumentListItem>> {
  await delay(120);
  const target = documentsStore.find((doc) => doc.document_id === documentId);
  if (!target) {
    return {
      ok: false,
      result: null,
      warnings: [],
      meta: makeMeta(0.1),
      error: { code: 'file_error', message: 'Document could not be found in the archive.' },
    };
  }

  const nextFolder: FolderName = (FLAT_FOLDERS as readonly string[]).includes(folder)
    ? folder
    : target.folder;
  const desiredName = filename.trim() || target.filename;
  target.folder = nextFolder;
  target.filename = makeUniqueFilename(desiredName, nextFolder, documentId);

  const cachedBlobUrl = pdfBlobCache.get(documentId);
  if (cachedBlobUrl) {
    if (cachedBlobUrl.startsWith('blob:') && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(cachedBlobUrl);
    }
    pdfBlobCache.delete(documentId);
  }

  return {
    ok: true,
    result: { ...target },
    warnings: [],
    meta: makeMeta(0.2),
    error: null,
  };
}

export async function mockAskArchive(question: string): Promise<ApiEnvelope<SearchAnswer>> {
  await delay(360);
  const q = question.trim().toLowerCase();
  if (!q) {
    return {
      ok: false,
      result: null,
      warnings: [],
      meta: makeMeta(0.1),
      error: { code: 'invalid_input', message: 'Enter a question about your archive.' },
    };
  }

  if (q.includes('washing') || q.includes('waschmaschine') || q.includes('mediamarkt') || q.includes('bosch') || q.includes('warranty')) {
    const primary = documentsStore.find((d) => d.document_id === 'doc_mediamarkt_wm') ?? documentsStore[0];
    const warrantyDoc = documentsStore.find((d) => d.document_id === 'doc_bosch_warranty');
    const sources: SearchSource[] = [
      {
        document_id: primary.document_id,
        filename: primary.filename,
        folder: primary.folder,
        page: 1,
        snippet: '… 1x Bosch Serie 6 Waschmaschine WGG244 … Gesamtbetrag 549,00 € … Herstellergarantie: 24 Monate …',
        score: 0.94,
      },
    ];
    if (warrantyDoc) {
      sources.push({
        document_id: warrantyDoc.document_id,
        filename: warrantyDoc.filename,
        folder: warrantyDoc.folder,
        page: 1,
        snippet: 'Bosch Home 24-month warranty registration for WGG24400 through 14 Mar 2027.',
        score: 0.86,
      });
    }
    return {
      ok: true,
      result: {
        answer:
          'Found it. Here is your invoice from 14 March 2025 (MediaMarkt, 549,00 €). The warranty is valid until 14 March 2027, so the repair should still be covered.',
        sources,
      },
      warnings: [],
      meta: makeMeta(1.8),
      error: null,
    };
  }

  const tokens = q.split(/[^a-z0-9äöüß]+/i).filter((token) => token.length >= 3);
  const scored = documentsStore
    .map((doc) => {
      const haystack = `${doc.filename} ${doc.folder} ${doc.sender ?? ''} ${doc.title ?? ''} ${doc.summary ?? ''} ${doc.date ?? ''}`.toLowerCase();
      let hits = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) hits += 1;
      }
      return { doc, hits };
    })
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  if (scored.length === 0) {
    return {
      ok: true,
      result: {
        answer:
          'I could not find a matching passage in the filed documents. Try including a vendor name, item, or year.',
        sources: [],
      },
      warnings: [],
      meta: makeMeta(1.1),
      error: null,
    };
  }

  const top = scored[0].doc;
  const sources: SearchSource[] = scored.slice(0, 3).map((entry, idx) => ({
    document_id: entry.doc.document_id,
    filename: entry.doc.filename,
    folder: entry.doc.folder,
    page: 1,
    snippet: entry.doc.summary || `${entry.doc.sender ?? entry.doc.folder} · ${entry.doc.filename}`,
    score: Math.max(0.62, Number((0.92 - idx * 0.11).toFixed(2))),
  }));

  const amountPart = top.amount !== null ? `, ${top.amount.toFixed(2).replace('.', ',')} ${top.currency ?? 'EUR'}` : '';
  return {
    ok: true,
    result: {
      answer: `Found ${sources.length} matching document${sources.length > 1 ? 's' : ''}. The top match is ${top.filename} in ${top.folder}${top.date ? ` (${top.date}${amountPart})` : ''}.`,
      sources,
    },
    warnings: [],
    meta: makeMeta(1.4),
    error: null,
  };
}

export async function mockListFolders(): Promise<ApiEnvelope<FolderOverview>> {
  await delay(60);
  const counts = new Map<FolderName, number>();
  for (const name of FLAT_FOLDERS) counts.set(name, 0);
  for (const doc of documentsStore) {
    counts.set(doc.folder, (counts.get(doc.folder) ?? 0) + 1);
  }
  const folders = FLAT_FOLDERS.map((name) => ({
    name,
    count: counts.get(name) ?? 0,
  }));
  return {
    ok: true,
    result: { total_documents: documentsStore.length, folders },
    warnings: [],
    meta: makeMeta(0.05),
    error: null,
  };
}

export async function mockListDocuments(folder?: FolderName): Promise<ApiEnvelope<DocumentListResult>> {
  await delay(60);
  const list = folder
    ? documentsStore.filter((doc) => doc.folder === folder)
    : [...documentsStore];
  return {
    ok: true,
    result: { documents: list.map((doc) => ({ ...doc })) },
    warnings: [],
    meta: makeMeta(0.05),
    error: null,
  };
}

export function mockGetDocumentFileUrl(documentId: string): string {
  const uploadedUrl = documentFileUrls.get(documentId);
  if (uploadedUrl) return uploadedUrl;

  const doc = documentsStore.find((item) => item.document_id === documentId);
  const title = doc?.filename ?? `${documentId}.pdf`;
  const lines = doc
    ? [
        `Folder: ${doc.folder}`,
        `Document ID: ${doc.document_id}`,
        `Sender: ${doc.sender ?? 'Unknown'}`,
        `Date: ${doc.date ?? 'Unknown'}`,
        `Amount: ${doc.amount !== null ? `${doc.amount.toFixed(2)} ${doc.currency ?? 'EUR'}` : 'N/A'}`,
        `SHA-256: ${doc.sha256}`,
        ' ',
        'Extracted text excerpt:',
        doc.summary ?? 'Synthetic offline preview generated for local demo verification.',
      ]
    : ['Synthetic offline PDF preview.'];

  return createSyntheticPdfBlobUrl(documentId, title, lines);
}
