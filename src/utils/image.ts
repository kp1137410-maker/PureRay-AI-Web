export interface PreparedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  thumbnailDataUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image.'));
    img.src = src;
  });
}

function resizeToDataUrl(img: HTMLImageElement, maxDimension: number, quality: number): string {
  let { naturalWidth: width, naturalHeight: height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function prepareImageFromDataUrl(rawDataUrl: string): Promise<PreparedImage> {
  const img = await loadImage(rawDataUrl);
  const fullDataUrl = resizeToDataUrl(img, 1440, 0.86);
  const thumbnailDataUrl = resizeToDataUrl(img, 360, 0.72);
  const commaIdx = fullDataUrl.indexOf(',');
  return {
    dataUrl: fullDataUrl,
    base64: commaIdx !== -1 ? fullDataUrl.slice(commaIdx + 1) : fullDataUrl,
    mimeType: 'image/jpeg',
    thumbnailDataUrl,
  };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
