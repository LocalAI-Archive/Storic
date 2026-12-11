import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export function PdfPreview({ url, page = 1 }: { url: string; page?: number }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [number, setNumber] = useState(page);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let active = true;
    const task = getDocument({ url, isEvalSupported: false });
    task.promise.then(doc => {
      if (!active) return;
      setNumber(Math.max(1, Math.min(Math.floor(page) || 1, doc.numPages)));
      setPdf(doc);
    }).catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      void task.destroy();
    };
  }, [url, page]);

  useEffect(() => {
    if (!pdf) return;
    let active = true;
    let render: RenderTask | undefined;
    setReady(false);
    setError(false);
    pdf.getPage(number).then(async sheet => {
      const element = canvas.current;
      if (!active || !element) return;
      const { width, height } = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({ scale: Math.min(1800 / width, 3200 / height) });
      element.width = Math.ceil(viewport.width);
      element.height = Math.ceil(viewport.height);
      render = sheet.render({ canvas: element, viewport });
      await render.promise;
      if (active) {
        element.parentElement?.scrollTo(0, 0);
        setReady(true);
      }
    }).catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      render?.cancel();
    };
  }, [pdf, number]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#18181B] text-sm">
      {pdf && pdf.numPages > 1 && (
        <div className="flex items-center justify-center gap-5 py-2">
          <button disabled={number <= 1} className="disabled:opacity-40" onClick={() => setNumber(number - 1)}>Previous</button>
          <span>Page {number} of {pdf.numPages}</span>
          <button disabled={number >= pdf.numPages} className="disabled:opacity-40" onClick={() => setNumber(number + 1)}>Next</button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {error ? <p role="alert">Couldn’t open this PDF. Check that the archive is available and the file is readable.</p>
          : !ready && <p role="status">Loading PDF…</p>}
        <canvas ref={canvas} aria-label={`PDF page ${number}`} className={`mx-auto w-full max-w-5xl ${ready && !error ? 'block' : 'hidden'}`} />
      </div>
    </div>
  );
}
