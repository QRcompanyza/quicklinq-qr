// Checks that the rendered code actually decodes back to its content.
// Uses the browser's own barcode reader where there is one, then jsQR.

let detector;

async function getDetector() {
  if (detector !== undefined) return detector;
  detector = null;
  try {
    if ('BarcodeDetector' in window) {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (formats.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    }
  } catch {
    detector = null;
  }
  return detector;
}

async function read(cv) {
  const d = await getDetector();
  if (d) {
    try {
      const found = await d.detect(cv);
      if (found[0]) return found[0].rawValue;
    } catch {
      // fall through to jsQR
    }
  }
  if (window.jsQR) {
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const id = ctx.getImageData(0, 0, cv.width, cv.height);
    const r = window.jsQR(id.data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' });
    if (r) return r.data;
  }
  return null;
}

// renderAt(px) returns a canvas of the code at that size on an opaque background.
// Resolves to 'ok', 'mismatch' (reads, but different text) or 'unknown'.
export async function verify(renderAt, expected) {
  for (const px of [600, 900, 420]) {
    const text = await read(renderAt(px));
    if (text != null) return text === expected ? 'ok' : 'mismatch';
  }
  return 'unknown';
}
