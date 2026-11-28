/**
 * Client-side media processing utility for MorGharCG:
 * - Validates file type and raw file size limit
 * - Re-encodes images through HTML5 Canvas to strip EXIF GPS / camera location metadata (Prompt 06 rule)
 * - Compresses large phone photos cleanly for fast rendering and reliable persistence
 */

export interface ProcessedImageResult {
  dataUrl: string;
  fileName: string;
  fileSizeLabel: string;
  mimeType: string;
  metadataStripped: boolean;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function processUploadedImage(
  file: File,
  options: { maxWidth?: number; quality?: number; maxRawSizeMb?: number } = {}
): Promise<ProcessedImageResult> {
  const { maxWidth = 1200, quality = 0.78, maxRawSizeMb = 10 } = options;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Only image files (JPG, PNG, WEBP) are supported here.'));
      return;
    }

    if (file.size > maxRawSizeMb * 1024 * 1024) {
      reject(new Error(`File "${file.name}" exceeds the ${maxRawSizeMb} MB limit.`));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));

    reader.onload = () => {
      const src = reader.result;
      if (typeof src !== 'string') {
        reject(new Error('Invalid file data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error(`"${file.name}" is not a valid image.`));
      img.onload = () => {
        let targetW = img.naturalWidth || img.width;
        let targetH = img.naturalHeight || img.height;

        if (targetW > maxWidth) {
          const ratio = maxWidth / targetW;
          targetW = Math.round(targetW * ratio);
          targetH = Math.round(targetH * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Browser canvas unavailable for metadata stripping.'));
          return;
        }

        // Drawing onto a fresh canvas automatically removes all EXIF/GPS location metadata
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        // Approximate decoded byte size of JPEG data URL
        const approxBytes = Math.round(((dataUrl.length - 'data:image/jpeg;base64,'.length) * 3) / 4);

        resolve({
          dataUrl,
          fileName: file.name,
          fileSizeLabel: formatBytes(Math.max(approxBytes, 1024)),
          mimeType: 'image/jpeg',
          metadataStripped: true,
        });
      };

      img.src = src;
    };

    reader.readAsDataURL(file);
  });
}
