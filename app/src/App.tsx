import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  AUTO_FILE_CONFIDENCE_THRESHOLD,
  FLAT_FOLDERS,
  type DocumentListItem,
  type FolderCount,
  type FolderName,
  type HealthStatus,
} from './api/types';
import {
  USE_MOCK,
  analyzeDocument,
  askArchive,
  fileDocument,
  getDocumentFileUrl,
  getHealth,
  listDocuments,
  listFolders,
  updateDocumentMetadata,
} from './api/client';
import {
  INITIAL_SHOWCASE_ANALYSIS,
  INITIAL_SHOWCASE_FILED,
  MOCK_DEADLINES,
} from './mocks/fakeApi';
import { GalaxyBackground } from './components/GalaxyBackground';
import { PdfViewerModal, type PdfViewerTarget } from './components/PdfViewerModal';
import { Sidebar, type ActiveView } from './components/Sidebar';
import { HomePage, type UploadCardState } from './pages/HomePage';
import { SearchPage, type SearchTurn } from './pages/SearchPage';
import { FoldersPage } from './pages/FoldersPage';
import { SettingsPage } from './pages/SettingsPage';

function defaultFolderCounts(): FolderCount[] {
  return FLAT_FOLDERS.map((name) => ({ name, count: 0 }));
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>({ type: 'home' });
  const [galaxyZoomEnabled, setGalaxyZoomEnabled] = useState(true);
  const [lastTransitionWasZoom, setLastTransitionWasZoom] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const effectiveZoomEnabled = galaxyZoomEnabled && !prefersReducedMotion;

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthOffline, setHealthOffline] = useState(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [lastHealthCheckAt, setLastHealthCheckAt] = useState<string | null>(null);

  const [folders, setFolders] = useState<FolderCount[]>(defaultFolderCounts);
  const [totalDocuments, setTotalDocuments] = useState(0);
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const [uploadState, setUploadState] = useState<UploadCardState>(() =>
    USE_MOCK
      ? {
          kind: 'auto-filed',
          analysis: INITIAL_SHOWCASE_ANALYSIS,
          filed: INITIAL_SHOWCASE_FILED,
          warnings: [],
          durationS: 3.2,
          warrantyUntil: '2027-03-14',
        }
      : { kind: 'idle' }
  );

  const [searchTurns, setSearchTurns] = useState<SearchTurn[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [pdfTarget, setPdfTarget] = useState<PdfViewerTarget | null>(null);

  const healthSeqRef = useRef(0);
  const archiveSeqRef = useRef(0);
  const uploadSeqRef = useRef(0);
  const uploadInFlightRef = useRef(false);
  const activeAsk = useRef<AbortController | null>(null);
  const wasOfflineRef = useRef(false);


  const refreshArchive = useCallback(async (retriesLeft = 0): Promise<boolean> => {
    const seq = ++archiveSeqRef.current;
    const [foldersRes, docsRes] = await Promise.all([listFolders(), listDocuments()]);
    if (seq !== archiveSeqRef.current) return false;

    if (foldersRes.ok && foldersRes.result) {
      setFolders(foldersRes.result.folders);
      setTotalDocuments(foldersRes.result.total_documents);
    }
    if (docsRes.ok && docsRes.result) {
      setDocuments(docsRes.result.documents);
    }

    const succeeded = Boolean(foldersRes.ok && docsRes.ok);
    if (!succeeded && retriesLeft > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 1_000));
      if (seq === archiveSeqRef.current) {
        return refreshArchive(retriesLeft - 1);
      }
    }
    return succeeded;
  }, []);

  const refreshHealth = useCallback(async () => {
    const seq = ++healthSeqRef.current;
    setIsCheckingHealth(true);
    const res = await getHealth();
    if (seq !== healthSeqRef.current) return;

    setIsCheckingHealth(false);
    setLastHealthCheckAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (res.ok && res.result) {
      const recovered = wasOfflineRef.current;
      wasOfflineRef.current = !res.result.lemonade_reachable;
      setHealth(res.result);
      setHealthOffline(!res.result.lemonade_reachable);
      if (recovered && res.result.lemonade_reachable) {
        void refreshArchive(1);
      }
    } else {
      wasOfflineRef.current = true;
      setHealthOffline(true);
    }
  }, [refreshArchive]);

  useEffect(() => {
    void refreshHealth();
    void refreshArchive(3);
  }, [refreshHealth, refreshArchive]);

  // Prevent files dropped outside the upload zone from navigating the Electron/browser window.
  useEffect(() => {
    const preventDropNavigation = (e: globalThis.DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventDropNavigation);
    window.addEventListener('drop', preventDropNavigation);
    return () => {
      window.removeEventListener('dragover', preventDropNavigation);
      window.removeEventListener('drop', preventDropNavigation);
    };
  }, []);

  const handleClosePdf = useCallback(() => {
    setPdfTarget(null);
  }, []);

  const handleOpenPdf = useCallback(
    (target: Omit<PdfViewerTarget, 'url'>) => {
      const matched = documents.find((d) => d.document_id === target.documentId);
      const url = getDocumentFileUrl(target.documentId, matched?.file_url);
      setPdfTarget({
        ...target,
        sha256: target.sha256 ?? matched?.sha256,
        url,
      });
    },
    [documents]
  );

  const handleUploadFile = useCallback(
    async (file: File) => {
      if (uploadInFlightRef.current) return;
      uploadInFlightRef.current = true;
      const seq = ++uploadSeqRef.current;
      setUploadState({ kind: 'analyzing', originalFilename: file.name });

      try {
        const analyzeRes = await analyzeDocument(file);
        if (seq !== uploadSeqRef.current) return;

        if (!analyzeRes.ok || !analyzeRes.result) {
          setUploadState({
            kind: 'error',
            originalFilename: file.name,
            code: analyzeRes.error?.code || 'invalid_input',
            message:
              analyzeRes.error?.message ||
              "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text.",
          });
          return;
        }

        const analysis = analyzeRes.result;
        const qualityStatus = analysis.quality?.status ?? 'green';
        const shouldAutoFile =
          analysis.confidence >= AUTO_FILE_CONFIDENCE_THRESHOLD && qualityStatus === 'green';

        if (!shouldAutoFile) {
          setUploadState({
            kind: 'needs-review',
            analysis,
            warnings: analyzeRes.warnings,
            durationS: analyzeRes.meta.duration_s ?? null,
          });
          return;
        }

        const fileRes = await fileDocument({
          upload_id: analysis.upload_id,
          filename: analysis.suggested_filename,
          folder: analysis.suggested_folder,
        });
        if (seq !== uploadSeqRef.current) return;

        if (!fileRes.ok || !fileRes.result) {
          // Preserve staged analysis so the user can edit filename/folder and retry without re-uploading.
          setUploadState({
            kind: 'needs-review',
            analysis,
            warnings: analyzeRes.warnings,
            durationS: analyzeRes.meta.duration_s ?? null,
            fileError: fileRes.error?.message || 'Could not auto-file the analyzed document.',
          });
          return;
        }

        setUploadState({
          kind: 'auto-filed',
          analysis,
          filed: fileRes.result,
          warnings: [...analyzeRes.warnings, ...fileRes.warnings],
          durationS: analyzeRes.meta.duration_s ?? null,
        });
        await refreshArchive();
      } finally {
        if (seq === uploadSeqRef.current) {
          uploadInFlightRef.current = false;
        }
      }
    },
    [refreshArchive]
  );

  const handleConfirmNeedsReview = useCallback(
    async (uploadId: string, filename: string, folder: FolderName) => {
      if (uploadState.kind !== 'needs-review') return;
      const snapshot = uploadState;
      const seq = uploadSeqRef.current;

      const fileRes = await fileDocument({ upload_id: uploadId, filename, folder });
      if (seq !== uploadSeqRef.current) return;

      if (!fileRes.ok || !fileRes.result) {
        setUploadState({
          ...snapshot,
          fileError: fileRes.error?.message || 'Could not file the document.',
        });
        return;
      }

      setUploadState({
        kind: 'auto-filed',
        analysis: snapshot.analysis,
        filed: fileRes.result,
        warnings: [...snapshot.warnings, ...fileRes.warnings],
        durationS: snapshot.durationS,
      });
      await refreshArchive();
    },
    [uploadState, refreshArchive]
  );

  const handleUpdateFiledDocument = useCallback(
    async (
      documentId: string,
      filename: string,
      folder: FolderName
    ): Promise<{ ok: boolean; message?: string }> => {
      const res = await updateDocumentMetadata(documentId, filename, folder);
      if (!res.ok || !res.result) {
        return {
          ok: false,
          message: res.error?.message || 'Could not update the filed document.',
        };
      }

      setUploadState((prev) => {
        if (prev.kind !== 'auto-filed' || prev.filed.document_id !== documentId) return prev;
        return {
          ...prev,
          filed: {
            ...prev.filed,
            filename: res.result!.filename,
            folder: res.result!.folder,
          },
        };
      });
      await refreshArchive();
      return { ok: true };
    },
    [refreshArchive]
  );

  const newChat = useCallback(() => {
    activeAsk.current?.abort();
    activeAsk.current = null;
    setIsAsking(false);
    setSearchTurns([]);
  }, []);

  const handleAsk = useCallback(async (question: string, documentId?: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const turnId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (activeAsk.current) return;
    const controller = new AbortController();
    activeAsk.current = controller;
    setIsAsking(true);
    const previous = searchTurns.at(-1);
    const context = documentId ? { document_id: documentId } : previous?.answer ? {
      previous_question: previous.question.slice(0, 600),
      previous_document_ids: [...new Set(previous.sources.map(s => s.document_id))].slice(0, 6),
    } : {};
    setSearchTurns((prev) => [
      ...prev,
      { id: turnId, question: trimmed, answer: null, sources: [] },
    ]);

    try {
      const res = await askArchive(trimmed, context, controller.signal);
      if (controller.signal.aborted) return;
      setSearchTurns((prev) =>
        prev.map((turn) => {
          if (turn.id !== turnId) return turn;
          if (!res.ok || !res.result) {
            return {
              ...turn,
              error: res.error?.message || "Storic couldn't search the archive. Try again.",
            };
          }
          return {
            ...turn,
            answer: res.result.answer,
            sources: res.result.sources,
            durationS: res.meta.duration_s ?? null,
          };
        })
      );
    } finally {
      if (activeAsk.current === controller) {
        activeAsk.current = null;
        setIsAsking(false);
      }
    }
  }, [searchTurns]);

  const navigateTo = useCallback(
    (nextView: ActiveView, nextSelectedDocId?: string | null) => {
      const sameView =
        nextView.type === activeView.type &&
        (nextView.type !== 'folder' ||
          (activeView.type === 'folder' && nextView.folder === activeView.folder));

      if (sameView) {
        if (nextSelectedDocId !== undefined) {
          setSelectedDocId(nextSelectedDocId);
        }
        return;
      }

      const crossesFolderBoundary =
        (activeView.type === 'folder') !== (nextView.type === 'folder');
      setLastTransitionWasZoom(effectiveZoomEnabled && crossesFolderBoundary);

      if (nextSelectedDocId !== undefined) {
        setSelectedDocId(nextSelectedDocId);
      } else if (nextView.type === 'folder') {
        const firstInFolder = documents.find((d) => d.folder === nextView.folder);
        setSelectedDocId(firstInFolder?.document_id ?? null);
      }

      setActiveView(nextView);
    },
    [activeView, documents, effectiveZoomEnabled]
  );

  const handleQuickAsk = useCallback(
    (question: string) => {
      if (activeAsk.current) return;
      navigateTo({ type: 'search' });
      void handleAsk(question);
    },
    [navigateTo, handleAsk]
  );

  const handleShowInFolder = useCallback(
    (folder: FolderName, documentId: string) => {
      navigateTo({ type: 'folder', folder }, documentId);
    },
    [navigateTo]
  );

  const handleAskAboutDoc = useCallback(
    (doc: DocumentListItem) => {
      if (activeAsk.current) return;
      const prompt = `Summarize the key details and dates in ${doc.filename}.`;
      navigateTo({ type: 'search' });
      void handleAsk(prompt, doc.document_id);
    },
    [navigateTo, handleAsk]
  );

  const isFolderView = activeView.type === 'folder';
  const isZoomFolderEntry = isFolderView && lastTransitionWasZoom && effectiveZoomEnabled;
  const viewKey =
    activeView.type === 'folder' ? `folder:${activeView.folder}` : activeView.type;
  const activeFolderCount =
    activeView.type === 'folder'
      ? (folders.find((f) => f.name === activeView.folder)?.count ?? 0)
      : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="desktop-frame"
        className="relative flex h-screen w-screen overflow-hidden bg-[#0F0F11] p-3 text-[#F2F0EC]"
      >
        <GalaxyBackground
          zoomed={isFolderView}
          enabled={effectiveZoomEnabled}
          transitionDelay={0.17}
        />

        <Sidebar
          activeView={activeView}
          folders={folders}
          health={health}
          healthOffline={healthOffline}
          onNavigate={(view) => navigateTo(view)}
        />

        <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* No exit animation: AnimatePresence mode="wait" kept the main area empty while the old
              view faded out and could leave it empty after quick clicks. The old view unmounts at
              once and the new one fades in, as in the phone app. */}
            <motion.div
              key={viewKey}
              initial={isZoomFolderEntry ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              animate={
                isZoomFolderEntry
                  ? { opacity: 1, y: 0 }
                  : {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: 0.28,
                        // No extra wait after a zoom-out: content fades in while the galaxy
                        // settles, instead of leaving the main area empty for a quarter second.
                        delay: 0.04,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }
              }
              // Stay on one GPU layer after the fade, so the view is not painted again when it ends.
              style={{ willChange: 'opacity' }}
              className={`h-full w-full ${
                activeView.type === 'search' ? 'overflow-hidden' : 'overflow-y-auto'
              }`}
            >
              {activeView.type === 'home' && (
                <HomePage
                  totalDocuments={totalDocuments}
                  recentDocuments={documents}
                  deadlines={USE_MOCK ? MOCK_DEADLINES : []}
                  uploadState={uploadState}
                  onQuickAsk={handleQuickAsk}
                  onUploadFile={(file) => {
                    void handleUploadFile(file);
                  }}
                  onConfirmNeedsReview={handleConfirmNeedsReview}
                  onUpdateFiledDocument={handleUpdateFiledDocument}
                  onOpenPdf={handleOpenPdf}
                />
              )}

              {activeView.type === 'search' && (
                <SearchPage
                  onNewChat={newChat}
                  turns={searchTurns}
                  isAsking={isAsking}
                  onAsk={handleAsk}
                  onOpenPdf={handleOpenPdf}
                  onShowInFolder={handleShowInFolder}
                />
              )}

              {activeView.type === 'folder' && (
                <FoldersPage
                  folder={activeView.folder}
                  folderCount={activeFolderCount}
                  documents={documents}
                  selectedDocId={selectedDocId}
                  isUploading={uploadState.kind === 'analyzing'}
                  animateEntry={isZoomFolderEntry}
                  onSelectDoc={setSelectedDocId}
                  onOpenPdf={handleOpenPdf}
                  onAskAboutDoc={handleAskAboutDoc}
                  onUploadFile={(file) => {
                    navigateTo({ type: 'home' });
                    void handleUploadFile(file);
                  }}
                />
              )}

              {activeView.type === 'settings' && (
                <SettingsPage
                  health={health}
                  healthOffline={healthOffline}
                  lastHealthCheckAt={lastHealthCheckAt}
                  isCheckingHealth={isCheckingHealth}
                  totalDocuments={totalDocuments}
                  galaxyZoomEnabled={galaxyZoomEnabled}
                  onToggleGalaxyZoom={() => setGalaxyZoomEnabled((prev) => !prev)}
                  onRefreshHealth={refreshHealth}
                />
              )}
            </motion.div>

          {activeView.type !== 'search' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#0F0F11] to-transparent"
            />
          )}
        </main>

        <PdfViewerModal target={pdfTarget} onClose={handleClosePdf} />
      </div>
    </MotionConfig>
  );
}
