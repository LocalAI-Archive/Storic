import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
          isShowcase: true,
          warrantyUntil: '2027-03-14',
        }
      : { kind: 'idle' }
  );

  const [searchTurns, setSearchTurns] = useState<SearchTurn[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [pdfTarget, setPdfTarget] = useState<PdfViewerTarget | null>(null);

  const refreshHealth = useCallback(async () => {
    setIsCheckingHealth(true);
    const res = await getHealth();
    setIsCheckingHealth(false);
    setLastHealthCheckAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (res.ok && res.result) {
      setHealth(res.result);
      setHealthOffline(!res.result.lemonade_reachable);
    } else {
      setHealthOffline(true);
    }
  }, []);

  const refreshArchive = useCallback(async () => {
    const [foldersRes, docsRes] = await Promise.all([listFolders(), listDocuments()]);
    if (foldersRes.ok && foldersRes.result) {
      setFolders(foldersRes.result.folders);
      setTotalDocuments(foldersRes.result.total_documents);
    }
    if (docsRes.ok && docsRes.result) {
      setDocuments(docsRes.result.documents);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    void refreshArchive();
  }, [refreshHealth, refreshArchive]);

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
      setUploadState({ kind: 'analyzing', originalFilename: file.name });

      const analyzeRes = await analyzeDocument(file);
      if (!analyzeRes.ok || !analyzeRes.result) {
        setUploadState({
          kind: 'error',
          originalFilename: file.name,
          code: analyzeRes.error?.code || 'invalid_input',
          message:
            analyzeRes.error?.message ||
            "Attic couldn't read this PDF. Upload an unlocked PDF with selectable text.",
        });
        return;
      }

      const analysis = analyzeRes.result;
      const shouldAutoFile =
        analysis.confidence >= AUTO_FILE_CONFIDENCE_THRESHOLD &&
        analysis.quality.status !== 'red';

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

      if (!fileRes.ok || !fileRes.result) {
        setUploadState({
          kind: 'error',
          originalFilename: file.name,
          code: fileRes.error?.code || 'file_error',
          message: fileRes.error?.message || 'Could not auto-file the analyzed document.',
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
    },
    [refreshArchive]
  );

  const handleConfirmNeedsReview = useCallback(
    async (uploadId: string, filename: string, folder: FolderName) => {
      if (uploadState.kind !== 'needs-review') return;
      const fileRes = await fileDocument({ upload_id: uploadId, filename, folder });
      if (!fileRes.ok || !fileRes.result) {
        setUploadState({
          kind: 'error',
          originalFilename: uploadState.analysis.original_filename,
          code: fileRes.error?.code || 'file_error',
          message: fileRes.error?.message || 'Could not file the document.',
        });
        return;
      }
      setUploadState({
        kind: 'auto-filed',
        analysis: uploadState.analysis,
        filed: fileRes.result,
        warnings: [...uploadState.warnings, ...fileRes.warnings],
        durationS: uploadState.durationS,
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
          message:
            res.error?.message || 'Could not update the filed document.',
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

  const handleAsk = useCallback(async (question: string) => {
    const turnId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setIsAsking(true);
    setSearchTurns((prev) => [
      ...prev,
      { id: turnId, question, answer: null, sources: [] },
    ]);

    const res = await askArchive(question);
    setIsAsking(false);

    setSearchTurns((prev) =>
      prev.map((turn) => {
        if (turn.id !== turnId) return turn;
        if (!res.ok || !res.result) {
          return {
            ...turn,
            error: res.error?.message || "Attic couldn't search the archive. Try again.",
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
  }, []);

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
      setLastTransitionWasZoom(galaxyZoomEnabled && crossesFolderBoundary);

      if (nextSelectedDocId !== undefined) {
        setSelectedDocId(nextSelectedDocId);
      } else if (nextView.type === 'folder') {
        const firstInFolder = documents.find((d) => d.folder === nextView.folder);
        setSelectedDocId(firstInFolder?.document_id ?? null);
      }

      setActiveView(nextView);
    },
    [activeView, documents, galaxyZoomEnabled]
  );

  const handleQuickAsk = useCallback(
    (question: string) => {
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
      const prompt = `Summarize the key details and dates in ${doc.filename}.`;
      navigateTo({ type: 'search' });
      void handleAsk(prompt);
    },
    [navigateTo, handleAsk]
  );

  const isFolderView = activeView.type === 'folder';
  const selfChoreographedEntry = isFolderView && galaxyZoomEnabled;
  const viewKey =
    activeView.type === 'folder' ? `folder:${activeView.folder}` : activeView.type;
  const activeFolderCount =
    activeView.type === 'folder'
      ? (folders.find((f) => f.name === activeView.folder)?.count ?? 0)
      : 0;

  return (
    <div
      id="desktop-frame"
      className="relative flex h-screen w-screen overflow-hidden bg-[#0F0F11] p-3 text-[#F2F0EC]"
    >
      <GalaxyBackground
        zoomed={isFolderView}
        enabled={galaxyZoomEnabled}
        transitionDelay={0.16}
      />

      <Sidebar
        activeView={activeView}
        folders={folders}
        health={health}
        healthOffline={healthOffline}
        onNavigate={(view) => navigateTo(view)}
      />

      <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={selfChoreographedEntry ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            animate={
              selfChoreographedEntry
                ? { opacity: 1, y: 0 }
                : {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.34,
                      delay: lastTransitionWasZoom ? 0.48 : 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  }
            }
            exit={{
              opacity: 0,
              y: -8,
              transition: {
                duration: 0.18,
                ease: 'easeInOut',
              },
            }}
            className={`h-full w-full ${
              activeView.type === 'search' ? 'overflow-hidden' : 'mask-scroll-bottom overflow-y-auto'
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
                animateEntry={galaxyZoomEnabled}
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
        </AnimatePresence>
      </main>

      <PdfViewerModal target={pdfTarget} onClose={() => setPdfTarget(null)} />
    </div>
  );
}
