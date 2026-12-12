import { useEffect, useState } from 'react';

export const isImageFile = (filename: string) => /\.(jpe?g|png)$/i.test(filename);

// Photos filed from the phone. The CSP allows images only from blob: and data:, so the photo is
// fetched like the PDFs (connect-src) and shown from a blob URL.
export function ImagePreview({ url, filename }: { url: string; filename: string }) {
  const [src, setSrc] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error(String(response.status));
        return response.blob();
      })
      .then(blob => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setSrc(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return (
    <div className="h-full min-h-0 overflow-auto bg-[#18181B] p-3 text-sm">
      {error ? <p role="alert">Couldn’t open this photo. Check that the archive is available and the file is readable.</p>
        : !src ? <p role="status">Loading photo…</p>
          // EXIF orientation is applied by the browser (image-orientation: from-image).
          : <img src={src} alt={filename} className="mx-auto block h-auto w-full max-w-5xl" />}
    </div>
  );
}
