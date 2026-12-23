// Reads the text of a screenshot on the device with Tesseract.js. The image is never uploaded.
// The library and its two languages (about 5 MB) are downloaded on first use only, once the user has agreed.
const CDN = "https://cdn.jsdelivr.net/npm";
const TESSERACT = `${CDN}/tesseract.js@7.0.0/dist`;

// Remembers that the reader was downloaded, so the user is asked only once.
const READY_KEY = "stopphi-reader";
export function readerReady() {
  try { return localStorage.getItem(READY_KEY) === "1"; } catch { return false; }
}
function rememberReader() {
  try { localStorage.setItem(READY_KEY, "1"); } catch { /* the user will be asked again */ }
}

// kind: "image" (cannot be opened), "download" (library unavailable) or "unreadable" (no text found).
export class OcrError extends Error {
  constructor(kind) { super(`Screenshot: ${kind}`); this.kind = kind; }
}

// Turns recognised lines back into a message: wrapped lines are joined, clock-only and symbol-only lines go.
export function cleanText(raw) {
  return raw.split(/\n\s*\n/)
    .map((block) => block.split("\n")
      .map((line) => line.trim())
      .filter((line) => /[\p{L}\p{N}]{2}/u.test(line) && !/^\W*\d{1,2}[:.]\d{2}(\s?[ap]m)?\W*$/i.test(line))
      .join(" "))
    .filter(Boolean)
    .join("\n");
}

// Tesseract reads dark text on a light background best, with letters neither tiny nor huge.
async function prepare(file) {
  const image = await createImageBitmap(file).catch(() => { throw new OcrError("image"); });
  const longest = Math.max(image.width, image.height);
  const scale = longest > 2600 ? 2600 / longest : image.width < 700 ? 2 : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) light += data[i] + data[i + 1] + data[i + 2];
  if (light / (data.length / 4) / 3 < 110) { // dark mode: use the negative
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = 255 - data[i + c];
    context.putImageData(pixels, 0, 0);
  }
  return canvas;
}

// onProgress receives the share of the image already read, from 0 to 1.
export async function readScreenshot(file, { onProgress, signal }) {
  const canvas = await prepare(file);
  let worker;
  const cancelled = new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const start = async () => {
    const { default: Tesseract } = await import(`${TESSERACT}/tesseract.esm.min.js`);
    worker = await Tesseract.createWorker(["eng", "fra"], 1, {
      workerPath: `${TESSERACT}/worker.min.js`,
      corePath: `${CDN}/tesseract.js-core@7.0.0`,
      logger: ({ status, progress }) => { if (status === "recognizing text") onProgress(progress); },
      errorHandler: () => {}, // failures are reported by the promises below
    });
    if (signal.aborted) worker.terminate();
  };
  try {
    signal.throwIfAborted();
    await Promise.race([start().catch(() => { throw new OcrError("download"); }), cancelled]);
    rememberReader();
    const { data } = await Promise.race([worker.recognize(canvas), cancelled]);
    const text = cleanText(data.text);
    if (data.confidence < 40 || !/\p{L}{3}/u.test(text)) throw new OcrError("unreadable");
    return text;
  } finally {
    worker?.terminate();
  }
}
