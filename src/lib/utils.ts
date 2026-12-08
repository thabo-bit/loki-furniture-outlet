export function formatZar(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `R ${safe.toLocaleString('en-ZA').replace(/,/g, ' ')}`;
}

export function formatDateZa(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeZa(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function normalizePhoneForHash(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('27') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function toWhatsAppIntl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `27${digits.slice(1)}`;
  }
  if (digits.startsWith('27')) {
    return digits;
  }
  return `27${digits}`;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const intl = toWhatsAppIntl(phone);
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSafeId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  return `${prefix}_${rand}`;
}

export function generateOrderRef(customerName?: string): string {
  const year = String(new Date().getFullYear()).slice(-2);
  const parts = (customerName || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`
      : parts.length === 1
        ? parts[0].slice(0, 2).padEnd(2, 'X')
        : 'ZA';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `LKF-${initials}-${year}${suffix}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export async function resizeImageFileToDataUrl(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process image canvas.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function prepareProofOfPaymentUpload(
  file: File
): Promise<{ dataUrl: string; type: 'image' | 'pdf'; fileName: string }> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    if (file.size > 320 * 1024) {
      throw new Error(
        'PDF proof files must be under 320 KB. Please upload a smaller PDF or a screenshot image (JPG/PNG).'
      );
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Unable to read PDF proof file.'));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    return { dataUrl, type: 'pdf', fileName: file.name };
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a JPG, PNG screenshot, or a PDF proof of payment.');
  }

  let dataUrl = await resizeImageFileToDataUrl(file, 1080);
  if (dataUrl.length > 440000) {
    dataUrl = await resizeImageFileToDataUrl(file, 760);
  }
  if (dataUrl.length > 460000) {
    throw new Error('Image is too large after compression. Please choose a clearer cropped screenshot.');
  }
  return { dataUrl, type: 'image', fileName: file.name };
}

export const SOUTH_AFRICAN_PROVINCES = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
];
