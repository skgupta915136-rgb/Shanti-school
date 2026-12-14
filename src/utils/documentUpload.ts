import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

const MAX_DATA_URL_LENGTH = 230_000;
const MAX_DIMENSION_PX = 1200;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image file.'));
    img.src = src;
  });
}

function compressCanvasToDataUrl(canvas: HTMLCanvasElement): string {
  for (const quality of [0.78, 0.65, 0.52, 0.4]) {
    const out = canvas.toDataURL('image/jpeg', quality);
    if (out.length <= MAX_DATA_URL_LENGTH) {
      return out;
    }
  }
  // Downscale once more if image is extremely dense
  const small = document.createElement('canvas');
  small.width = Math.max(400, Math.round(canvas.width * 0.65));
  small.height = Math.max(300, Math.round(canvas.height * 0.65));
  const sCtx = small.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = '#FFFFFF';
    sCtx.fillRect(0, 0, small.width, small.height);
    sCtx.drawImage(canvas, 0, 0, small.width, small.height);
    return small.toDataURL('image/jpeg', 0.52);
  }
  return canvas.toDataURL('image/jpeg', 0.4);
}

async function compressImageFile(file: File): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawUrl);

  const scale = Math.min(
    1,
    MAX_DIMENSION_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
  );
  const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const result = compressCanvasToDataUrl(canvas);
  if (result.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Document image is too large even after compression.');
  }
  return result;
}

async function renderPdfFirstPageToJpeg(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  if (pdf.numPages < 1) {
    throw new Error('Uploaded PDF has no readable pages.');
  }
  const page = await pdf.getPage(1);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(2, MAX_DIMENSION_PX / Math.max(baseViewport.width, baseViewport.height));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas not available to render PDF document.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  const result = compressCanvasToDataUrl(canvas);
  if (result.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Uploaded PDF document is too large.');
  }
  return result;
}

export async function processAdmissionDocumentFile(
  file: File
): Promise<{ fileName: string; dataUrl: string }> {
  const cleanName = file.name.trim().slice(0, 140) || 'document.jpg';
  const lower = cleanName.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
  const isImage =
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|bmp|gif)$/i.test(lower);

  if (!isPdf && !isImage) {
    throw new Error('Only JPG, PNG, WEBP images or PDF files are supported.');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File must be smaller than 10 MB.');
  }

  const dataUrl = isPdf
    ? await renderPdfFirstPageToJpeg(file)
    : await compressImageFile(file);

  return {
    fileName: cleanName,
    dataUrl,
  };
}
