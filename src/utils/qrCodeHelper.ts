import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import jsQR from 'jsqr';
import {
  MultiFormatReader,
  HTMLCanvasElementLuminanceSource,
  BinaryBitmap,
  HybridBinarizer,
} from '@zxing/library';

export interface QrCodeOptions {
  size?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  /** Niveau de correction d'erreurs (défaut 'H'). 'M' = moins de modules, donc plus facile à scanner pour les QR denses. */
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  /** Affiche l'encadré TOT au centre (défaut true). À désactiver pour les QR très denses. */
  withLogo?: boolean;
}

/**
 * Draws a rounded rectangle path on a 2D canvas context.
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws JUST the text "TOT" in orange inside a clean framed box (encadré) at the center of the QR code.
 * Replaces any graphical logo with a crisp white box, orange border, and bold orange "TOT" text.
 * Error correction level 'H' ensures 100% readability.
 */
function drawTotFramedText(
  ctx: CanvasRenderingContext2D,
  canvasSize: number
) {
  const center = canvasSize / 2;

  // Sizing: tailored for the 3-letter word "TOT" (~24% width, ~16% height)
  const boxWidth = Math.round(canvasSize * 0.25);
  const boxHeight = Math.round(canvasSize * 0.16);
  const cornerRadius = Math.round(boxHeight * 0.22); // subtle clean corners

  const x = Math.round(center - boxWidth / 2);
  const y = Math.round(center - boxHeight / 2);

  // 1. Outer white safety zone (to clear surrounding QR code pixels cleanly)
  const pad = 3;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(
    ctx,
    x - pad,
    y - pad,
    boxWidth + pad * 2,
    boxHeight + pad * 2,
    cornerRadius + 2
  );
  ctx.fill();
  ctx.restore();

  // 2. White background for the frame
  ctx.save();
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, x, y, boxWidth, boxHeight, cornerRadius);
  ctx.fill();

  // 3. Orange border ("l'encadré")
  ctx.strokeStyle = '#ea580c'; // Vibrant orange (Orange 600)
  ctx.lineWidth = Math.max(2, Math.round(canvasSize * 0.009));
  drawRoundedRect(ctx, x, y, boxWidth, boxHeight, cornerRadius);
  ctx.stroke();

  // 4. Pure orange text "TOT" inside the frame
  const fontSize = Math.round(boxHeight * 0.64);
  ctx.fillStyle = '#ea580c'; // Vibrant orange text
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  try {
    (ctx as any).letterSpacing = '1px';
  } catch {
    // fallback if letterSpacing not supported on canvas
  }

  ctx.fillText('TOT', center, center + Math.round(fontSize * 0.04));
  ctx.restore();
}

/**
 * Renders a QR code onto an existing HTMLCanvasElement with the orange text "TOT" in a box at the center.
 */
export async function renderQrCodeWithTotLogo(
  canvas: HTMLCanvasElement,
  text: string,
  options: QrCodeOptions = {}
): Promise<void> {
  const size = options.size || 240;
  const margin = options.margin !== undefined ? options.margin : 2;
  const darkColor = options.darkColor || '#0f172a';
  const lightColor = options.lightColor || '#ffffff';

  // Make sure canvas dimensions match size
  canvas.width = size;
  canvas.height = size;

  // Render QR code with Error Correction Level 'H' (High - 30% recovery tolerance)
  await QRCode.toCanvas(canvas, text, {
    width: size,
    margin,
    errorCorrectionLevel: options.errorCorrectionLevel || 'H',
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });

  const ctx = canvas.getContext('2d');
  if (ctx && options.withLogo !== false) {
    drawTotFramedText(ctx, size);
  }
}

/**
 * Generates a PNG data URL of a QR code with the orange text "TOT" in an encadré at the center.
 */
export async function generateQrCodeDataUrlWithTotLogo(
  text: string,
  options: QrCodeOptions = {}
): Promise<string> {
  const size = options.size || 280;
  const offscreenCanvas = document.createElement('canvas');
  offscreenCanvas.width = size;
  offscreenCanvas.height = size;

  await renderQrCodeWithTotLogo(offscreenCanvas, text, options);
  return offscreenCanvas.toDataURL('image/png');
}

/**
 * Generates a PNG data URL of a 1D barcode (CODE128, EAN13, etc.) using JsBarcode.
 */
export function generateBarcode1DDataUrl(
  value: string,
  options: { format?: string; width?: number; height?: number; displayValue?: boolean } = {}
): string | null {
  if (!value || !value.trim()) return null;
  const clean = value.trim();
  try {
    const canvas = document.createElement('canvas');
    let format = options.format;
    if (!format) {
      if (/^\d{13}$/.test(clean)) format = 'EAN13';
      else if (/^\d{8}$/.test(clean)) format = 'EAN8';
      else if (/^\d{12}$/.test(clean)) format = 'UPC';
      else format = 'CODE128';
    }

    JsBarcode(canvas, clean, {
      format,
      width: options.width || 1.6,
      height: options.height || 45,
      displayValue: options.displayValue !== false,
      fontSize: 12,
      margin: 4,
      background: '#ffffff',
      lineColor: '#000000',
    });
    return canvas.toDataURL('image/png');
  } catch (err) {
    // If format validation fails (e.g. invalid checksum for EAN), retry with CODE128
    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, clean, {
        format: 'CODE128',
        width: options.width || 1.6,
        height: options.height || 45,
        displayValue: options.displayValue !== false,
        fontSize: 12,
        margin: 4,
        background: '#ffffff',
        lineColor: '#000000',
      });
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }
}

/**
 * Decodes 1D barcodes or 2D codes from a HTMLCanvasElement using ZXing MultiFormatReader.
 */
let sharedZxingReader: MultiFormatReader | null = null;
function getSharedZxingReader(): MultiFormatReader {
  if (!sharedZxingReader) sharedZxingReader = new MultiFormatReader();
  return sharedZxingReader;
}

export function decodeBarcodeFromCanvas(canvas: HTMLCanvasElement): string | null {
  try {
    const lumSource = new HTMLCanvasElementLuminanceSource(canvas);
    const bitmap = new BinaryBitmap(new HybridBinarizer(lumSource));
    const reader = getSharedZxingReader();
    const result = reader.decode(bitmap);
    return result ? result.getText() : null;
  } catch {
    return null;
  }
}

// ============================================================================
// DÉCODEUR DE FRAMES STABLE (partagé par tous les scanners)
// - cadence limitée (évite de saturer le CPU en Full HD → saccades/gel de l'interface)
// - lecteur ZXing mis en cache (au lieu d'en recréer un à chaque image)
// - jsQR en alternant normal / inversé (QR clairs sur fond sombre)
// - codes 1D confirmés par 2 lectures identiques (supprime les fausses lectures)
// ============================================================================

const DECODE_INTERVAL_MS = 130;
const DECODE_MAX_WIDTH = 1600;
const ONE_D_CONFIRM_WINDOW_MS = 1600;

export interface FrameDecoder {
  decode(video: HTMLVideoElement, canvas: HTMLCanvasElement): Promise<string | null>;
  reset(): void;
}

export function createFrameDecoder(nativeDetector?: any): FrameDecoder {
  let lastRun = -Infinity;
  let busy = false;
  let frame = 0;
  let lastOneD = '';
  let lastOneDAt = 0;

  const confirmOneD = (code: string): string | null => {
    const now = Date.now();
    if (code === lastOneD && now - lastOneDAt <= ONE_D_CONFIRM_WINDOW_MS) {
      lastOneD = '';
      return code;
    }
    lastOneD = code;
    lastOneDAt = now;
    return null;
  };

  return {
    reset() {
      lastOneD = '';
      lastOneDAt = 0;
    },
    async decode(video, canvas) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (busy || now - lastRun < DECODE_INTERVAL_MS) return null;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
      busy = true;
      lastRun = now;
      frame += 1;
      try {
        if (nativeDetector) {
          try {
            const found = await nativeDetector.detect(video);
            if (found && found.length > 0 && found[0].rawValue) {
              const code = String(found[0].rawValue);
              return found[0].format === 'qr_code' ? code : confirmOneD(code);
            }
          } catch {
            // détecteur natif indisponible sur cette image : repli canvas
          }
        }

        const scale = Math.min(1, DECODE_MAX_WIDTH / video.videoWidth);
        const w = Math.max(1, Math.round(video.videoWidth * scale));
        const h = Math.max(1, Math.round(video.videoHeight * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(video, 0, 0, w, h);
        const img = ctx.getImageData(0, 0, w, h);

        const qr = jsQR(img.data, w, h, {
          inversionAttempts: frame % 3 === 0 ? 'attemptBoth' : 'dontInvert',
        });
        if (qr && qr.data) return qr.data;

        // ZXing (1D / QR difficiles) : une image sur deux pour préserver le CPU
        if (frame % 2 === 0) {
          const text = decodeBarcodeFromCanvas(canvas);
          if (text) return confirmOneD(text);
        }
        return null;
      } finally {
        busy = false;
      }
    },
  };
}

// ============================================================================
// SINGLETON SMARTPHONE CAMERA STREAM COORDINATOR & GLOBAL CAMERA REGISTRY
// Prevents concurrent getUserMedia() hardware lock collisions (NotReadableError),
// preserves synchronous user-gesture activation on Android & iOS, and guarantees
// all camera tracks + WakeLocks are stopped on forced inactivity logout.
// ============================================================================

let inFlightCameraPromise: Promise<MediaStream> | null = null;
let currentActiveStream: MediaStream | null = null;
let prewarmedTimestamp = 0;

const globalActiveCameraStreams = new Set<MediaStream>();
const globalActiveWakeLocks = new Set<{ release?: () => Promise<void> | void }>();

export function registerCameraStream(stream?: MediaStream | null): MediaStream | null {
  if (!stream) return null;
  globalActiveCameraStreams.add(stream);
  return stream;
}

export function unregisterCameraStream(stream?: MediaStream | null): void {
  if (!stream) return;
  globalActiveCameraStreams.delete(stream);
}

export function getActiveCameraStreamsCount(): number {
  return globalActiveCameraStreams.size;
}

export function registerWakeLock(sentinel?: { release?: () => Promise<void> | void } | null): void {
  if (!sentinel) return;
  globalActiveWakeLocks.add(sentinel);
}

export function releaseAllWakeLocks(): number {
  let released = 0;
  for (const sentinel of Array.from(globalActiveWakeLocks)) {
    try {
      if (sentinel && typeof sentinel.release === 'function') {
        sentinel.release();
        released += 1;
      }
    } catch {}
    globalActiveWakeLocks.delete(sentinel);
  }
  return released;
}

/**
 * Arrête immédiatement toutes les pistes caméra (`MediaStreamTrack.stop()`) enregistrées
 * dans l'application (scanner, préparation, photo de preuve, QR) ainsi que tout élément `<video>` actif,
 * et libère les WakeLocks associés. Retourne le nombre de pistes arrêtées.
 */
export function stopAllCameras(): number {
  let stoppedTracksCount = 0;

  const stopStreamTracks = (stream?: MediaStream | null) => {
    if (!stream) return;
    try {
      const tracks =
        typeof stream.getTracks === 'function'
          ? stream.getTracks()
          : typeof stream.getVideoTracks === 'function'
          ? stream.getVideoTracks()
          : [];
      for (const track of tracks) {
        if (track && typeof track.stop === 'function') {
          try {
            track.stop();
            stoppedTracksCount += 1;
          } catch {}
        }
      }
    } catch {}
  };

  for (const stream of Array.from(globalActiveCameraStreams)) {
    stopStreamTracks(stream);
    globalActiveCameraStreams.delete(stream);
  }

  if (currentActiveStream) {
    stopStreamTracks(currentActiveStream);
    currentActiveStream = null;
  }

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    try {
      const videos = document.querySelectorAll('video');
      videos.forEach((video) => {
        const srcObj = (video as HTMLVideoElement).srcObject as MediaStream | null;
        if (srcObj) {
          stopStreamTracks(srcObj);
          try {
            (video as HTMLVideoElement).srcObject = null;
          } catch {}
        }
      });
    } catch {}
  }

  releaseAllWakeLocks();
  return stoppedTracksCount;
}

const REAR_DEVICE_KEY = 'tot.camera.rearDeviceId.v1';
// Copie en mémoire : le démarrage rapide fonctionne même si localStorage est indisponible (mode privé, tests…)
let memRearDeviceId: string | null = null;

function readRememberedRearDeviceId(): string | null {
  if (memRearDeviceId) return memRearDeviceId;
  try {
    const stored = (typeof localStorage !== 'undefined' && localStorage.getItem(REAR_DEVICE_KEY)) || null;
    if (stored) memRearDeviceId = stored;
    return stored;
  } catch {
    return null;
  }
}

/** Oublie la caméra arrière mémorisée (mémoire + stockage local). */
export function forgetRememberedRearDeviceId(): void {
  memRearDeviceId = null;
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(REAR_DEVICE_KEY);
  } catch {
    // ignoré
  }
}

function rememberRearDevice(stream: MediaStream | null | undefined): void {
  try {
    const id = stream?.getVideoTracks?.()[0]?.getSettings?.().deviceId;
    if (!id || isFrontFacingStream(stream)) return;
    memRearDeviceId = id;
    if (typeof localStorage !== 'undefined') localStorage.setItem(REAR_DEVICE_KEY, id);
  } catch {
    // ignoré
  }
}

function isStreamLive(stream: MediaStream | null): stream is MediaStream {
  if (!stream) return false;
  const tracks = typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks() : [];
  return tracks.length > 0 && tracks.some((t) => t.readyState === 'live' && t.enabled);
}

/**
 * Stops a camera stream safely without killing a fresh stream that was just prewarmed
 * within the last 400ms by a user tap gesture.
 */
// Libellés de caméras frontales selon les fabricants / langues (Samsung, Xiaomi, Huawei, Oppo, Vivo, Pixel, Fairphone…)
const FRONT_CAMERA_LABEL =
  /front|user|selfie|facetime|face\s*cam|\bavant\b|frontal|frontale|frontkamera|vorne|voorzijde|voorkant|anteriore|delantera|frontal|前置|自拍|전면|フロント|передн|ön\s*kamera|aan de voorkant/i;

/** Vrai si le libellé d'un périphérique vidéo désigne une caméra frontale (selfie). */
export function isFrontCameraLabel(label?: string | null): boolean {
  return Boolean(label && FRONT_CAMERA_LABEL.test(label));
}

/** Vrai si la piste vidéo du flux est une caméra frontale (selfie). Combine settings, capacités et libellé. */
export function isFrontFacingStream(stream?: MediaStream | null): boolean {
  try {
    const track = stream?.getVideoTracks?.()[0];
    if (!track) return false;
    const facing = track.getSettings?.().facingMode;
    if (facing === 'user') return true;
    if (facing === 'environment') return false;
    // facingMode absent des réglages (certaines WebView Android) : on regarde les capacités puis le libellé
    const caps: any = typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
    const capFacing: unknown = caps?.facingMode;
    if (Array.isArray(capFacing) && capFacing.length > 0) {
      if (capFacing.includes('user') && !capFacing.includes('environment')) return true;
      if (capFacing.includes('environment')) return false;
    }
    return isFrontCameraLabel(track.label);
  } catch {
    return false;
  }
}

export function stopSmartphoneCameraStream(
  streamToStop?: MediaStream | null,
  forceEvenIfPrewarmed: boolean = false
): void {
  if (!forceEvenIfPrewarmed && Date.now() - prewarmedTimestamp < 400 && !streamToStop) {
    return;
  }
  if (streamToStop) {
    try {
      streamToStop.getTracks().forEach((t) => t.stop());
    } catch {}
    globalActiveCameraStreams.delete(streamToStop);
    if (currentActiveStream === streamToStop) {
      currentActiveStream = null;
    }
  } else if (currentActiveStream) {
    try {
      currentActiveStream.getTracks().forEach((t) => t.stop());
    } catch {}
    globalActiveCameraStreams.delete(currentActiveStream);
    currentActiveStream = null;
  }
}

/**
 * Synchronously kicks off camera stream acquisition inside a button's `onClick` handler
 * so mobile browsers (iOS Safari, Android Chrome, Samsung Internet, Capacitor WebView)
 * execute `navigator.mediaDevices.getUserMedia` with active transient user activation.
 */
// La caméra ne doit jamais rester ouverte quand l'application quitte l'écran (fermeture de l'onglet / de la vue)
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pagehide', () => {
    try {
      stopAllCameras();
    } catch {
      // ignoré
    }
  });
}

let prewarmClaimed = true;
let prewarmReleaseTimer: ReturnType<typeof setTimeout> | null = null;
const PREWARM_UNCLAIMED_RELEASE_MS = 5000;

export function prewarmSmartphoneCameraStream(): void {
  prewarmedTimestamp = Date.now();
  prewarmClaimed = false;
  if (prewarmReleaseTimer) clearTimeout(prewarmReleaseTimer);
  openSmartphoneCameraStream(undefined, true).catch(() => {});
  // Caméra préchauffée mais jamais utilisée (écran fermé entre-temps) : on la libère, le voyant doit s'éteindre.
  prewarmReleaseTimer = setTimeout(() => {
    prewarmReleaseTimer = null;
    if (!prewarmClaimed) {
      stopSmartphoneCameraStream(null, true);
    }
  }, PREWARM_UNCLAIMED_RELEASE_MS);
}

/**
 * Progressive smartphone camera stream opener with singleton concurrency protection,
 * multi-constraint fallback, and Android permission warm-up retry.
 */
export async function openSmartphoneCameraStream(
  preferredDeviceId?: string,
  fromPrewarm: boolean = false
): Promise<MediaStream> {
  // Un écran réel demande la caméra : le préchauffage est « réclamé », on ne le libère plus
  if (!fromPrewarm) prewarmClaimed = true;
  if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('CAMERA_API_UNAVAILABLE');
  }

  // 1. If a stream is already live and no specific new device was requested, reuse it immediately
  //    (sauf si c'est la caméra frontale/selfie : on repart alors sur la caméra arrière)
  if (!preferredDeviceId && isStreamLive(currentActiveStream) && !isFrontFacingStream(currentActiveStream)) {
    return currentActiveStream;
  }

  // 2. If a getUserMedia request is already in flight, await it instead of colliding on the camera HAL
  if (!preferredDeviceId && inFlightCameraPromise) {
    return inFlightCameraPromise;
  }

  const acquire = async (): Promise<MediaStream> => {
    // Ensure any dead previous stream is stopped before requesting hardware access
    if (currentActiveStream) {
      try {
        currentActiveStream.getTracks().forEach((t) => t.stop());
      } catch {}
      currentActiveStream = null;
      // Laisse le matériel libérer l'ancienne caméra avant d'en ouvrir une autre (changement d'objectif)
      await new Promise((r) => setTimeout(r, 100));
    }

    // Démarrage rapide : la caméra arrière trouvée la dernière fois est rouverte directement (1 seul appel système)
    if (!preferredDeviceId) {
      const cachedId = readRememberedRearDeviceId();
      if (cachedId) {
        try {
          const quick = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { deviceId: { exact: cachedId }, width: { ideal: 1280 }, height: { ideal: 720 } },
          });
          if (isStreamLive(quick) && !isFrontFacingStream(quick)) {
            currentActiveStream = quick;
            registerCameraStream(quick);
            void optimizeCameraFocus(quick);
            return quick;
          }
          quick.getTracks().forEach((t) => t.stop());
        } catch {
          // périphérique changé / indisponible : on oublie et on repart sur la détection complète
        }
        forgetRememberedRearDeviceId();
      }
    }

    const constraintCandidates: MediaStreamConstraints[] = [];

    if (preferredDeviceId) {
      constraintCandidates.push({
        audio: false,
        video: { deviceId: { exact: preferredDeviceId } },
      });
    }

    // Orientation demandée explicitement (bouton selfie/arrière) ou arrière par défaut : « exact » d'abord,
    // pour que le navigateur ne choisisse jamais la mauvaise caméra à notre place.
    // Politique TOT Stock : caméras ARRIÈRE uniquement. La caméra selfie est toujours refusée.
    const wantedFacing = 'environment';
    // 1280x720 « ideal » sur une caméra arrière imposée : démarrage rapide, image suffisante pour le décodage,
    // et aucun risque que la résolution fasse choisir une autre caméra (facingMode exact).
    constraintCandidates.push(
      {
        audio: false,
        video: {
          facingMode: { exact: wantedFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      },
      { audio: false, video: { facingMode: { exact: wantedFacing } } }
    );

    // Most reliable mobile-first constraints in order (avoid rigid 1280x720 first which fails on some portrait Android sensors)
    constraintCandidates.push(
      {
        audio: false,
        video: {
          facingMode: { ideal: wantedFacing },
        },
      },
      {
        audio: false,
        video: {
          facingMode: wantedFacing,
        },
      },
      {
        audio: false,
        video: {
          facingMode: { ideal: wantedFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      },
    );

    let lastError: any = null;

    // Mémorise une éventuelle caméra selfie renvoyée à tort (WebView / navigateurs qui ignorent facingMode)
    let sawFront = false;
    let frontDeviceId: string | undefined;

    for (const constraints of constraintCandidates) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (isStreamLive(stream)) {
          if (isFrontFacingStream(stream)) {
            sawFront = true;
            frontDeviceId = stream.getVideoTracks()[0]?.getSettings?.().deviceId || frontDeviceId;
            stream.getTracks().forEach((t) => t.stop());
            // facingMode est ignoré par ce navigateur : inutile d'essayer les autres variantes, on passe
            // directement à la recherche explicite d'une caméra arrière par deviceId.
            break;
          }
          currentActiveStream = stream;
          registerCameraStream(stream);
          void optimizeCameraFocus(stream);
          return stream;
        }
      } catch (err: any) {
        lastError = err;
        // If hardware was briefly busy releasing a previous stream, wait 120ms before next candidate
        if (err?.name === 'NotReadableError' || err?.name === 'AbortError') {
          await new Promise((r) => setTimeout(r, 120));
        }
      }
    }

    // Le navigateur n'a donné que la caméra selfie : on cherche explicitement une caméra arrière par deviceId
    if (sawFront && navigator.mediaDevices.enumerateDevices) {
      try {
        const devs = (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === 'videoinput' && d.deviceId && d.deviceId !== frontDeviceId && !isFrontCameraLabel(d.label)
        );
        devs.sort((a, b) => {
          const r = (d: MediaDeviceInfo) => (/back|rear|environment|arrière|arriere/i.test(d.label) ? 0 : 1);
          return r(a) - r(b);
        });
        for (const dev of devs) {
          try {
            const rear = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { deviceId: { exact: dev.deviceId } },
            });
            if (isStreamLive(rear) && !isFrontFacingStream(rear)) {
              currentActiveStream = rear;
              registerCameraStream(rear);
              void optimizeCameraFocus(rear);
              return rear;
            }
            rear.getTracks().forEach((t) => t.stop());
          } catch (err: any) {
            lastError = err;
          }
        }
      } catch (err) {
        lastError = err;
      }
    }

    // Try enumerating video input devices (useful on multi-lens Android phones / WebViews)
    try {
      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput' && d.deviceId && !isFrontCameraLabel(d.label));
        // Sort rear/back cameras first
        const rank = (d: MediaDeviceInfo) =>
          isFrontCameraLabel(d.label) ? 2 : /back|rear|environment|arrière|arriere/i.test(d.label) ? 0 : 1;
        const sortedDevices = [...videoDevices].sort((a, b) => rank(a) - rank(b));

        for (const dev of sortedDevices) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { deviceId: { exact: dev.deviceId } },
            });
            if (isStreamLive(stream)) {
              if (isFrontFacingStream(stream)) {
                sawFront = true;
                stream.getTracks().forEach((t) => t.stop());
                continue;
              }
              currentActiveStream = stream;
              registerCameraStream(stream);
              return stream;
            }
          } catch (err: any) {
            lastError = err;
          }
        }
      }
    } catch (err) {
      lastError = err;
    }

    // Final Android WebView permission dialog warm-up retry (after 300ms)
    await new Promise((r) => setTimeout(r, 300));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      if (isStreamLive(stream)) {
        if (isFrontFacingStream(stream)) {
          sawFront = true;
          stream.getTracks().forEach((t) => t.stop());
        } else {
          currentActiveStream = stream;
          registerCameraStream(stream);
          return stream;
        }
      }
    } catch (finalErr) {
      lastError = finalErr;
    }

    if (sawFront) throw new Error('REAR_CAMERA_UNAVAILABLE');
    throw lastError || new Error('CAMERA_STREAM_FAILED');
  };

  const promise = acquire().then((st) => {
    rememberRearDevice(st);
    return st;
  }).finally(() => {
    if (inFlightCameraPromise === promise) {
      inFlightCameraPromise = null;
    }
  });

  inFlightCameraPromise = promise;
  return promise;
}

/**
 * Améliore la netteté de la caméra pour le scan : autofocus continu, exposition et balance des blancs
 * automatiques, et zoom léger (si supporté) pour que les codes-barres tenus à distance de lecture restent nets.
 * Best-effort : ne lève jamais d'erreur (contraintes non supportées ignorées).
 */
export function getFocusAdvancedConstraints(track: MediaStreamTrack | null | undefined): Record<string, unknown> {
  const adv: Record<string, unknown> = {};
  try {
    if (!track || typeof track.getCapabilities !== 'function') return adv;
    const caps: any = track.getCapabilities();
    if (Array.isArray(caps.focusMode)) {
      if (caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
      else if (caps.focusMode.includes('single-shot')) adv.focusMode = 'single-shot';
    }
    if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) adv.exposureMode = 'continuous';
    if (Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.includes('continuous')) adv.whiteBalanceMode = 'continuous';
  } catch {
    // ignoré
  }
  return adv;
}

export async function optimizeCameraFocus(stream: MediaStream | null | undefined): Promise<void> {
  const track = stream?.getVideoTracks?.()[0];
  const adv = getFocusAdvancedConstraints(track);
  if (!track) return;
  // Chaque réglage est appliqué séparément : un réglage non supporté ne doit pas annuler les autres
  // (un jeu « advanced » est ignoré en entier si un seul de ses membres est refusé).
  for (const [key, value] of Object.entries(adv)) {
    try {
      await track.applyConstraints({ advanced: [{ [key]: value }] } as any);
    } catch {
      // non supporté : on conserve le comportement par défaut
    }
  }
}

const tapFocusBound = new WeakSet<HTMLVideoElement>();

/**
 * Appuyer sur l'aperçu vidéo force une mise au point sur le point touché (puis revient à l'autofocus continu).
 */
export function enableTapToFocus(video: HTMLVideoElement): void {
  if (tapFocusBound.has(video)) return;
  tapFocusBound.add(video);
  video.addEventListener('click', async (ev: MouseEvent) => {
    try {
      const stream = video.srcObject as MediaStream | null;
      const track = stream?.getVideoTracks?.()[0];
      if (!track || typeof track.getCapabilities !== 'function') return;
      const caps: any = track.getCapabilities();
      if (!Array.isArray(caps.focusMode)) return;
      const rect = video.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));
      const oneShot: any = { pointsOfInterest: [{ x, y }] };
      if (caps.focusMode.includes('single-shot')) oneShot.focusMode = 'single-shot';
      await track.applyConstraints({ advanced: [oneShot] } as any);
      setTimeout(() => { void optimizeCameraFocus(stream); }, 1500);
    } catch {
      // ignoré
    }
  });
}

// ============================================================================
// ZOOM (petites étiquettes) : boutons, curseur et pincement à deux doigts
// ============================================================================

export interface ZoomInfo {
  min: number;
  max: number;
  step: number;
  value: number;
}

/** Plage de zoom optique/numérique supportée par la caméra du flux, ou null si non supporté. */
export function getZoomInfo(stream?: MediaStream | null): ZoomInfo | null {
  try {
    const track = stream?.getVideoTracks?.()[0];
    if (!track || typeof track.getCapabilities !== 'function') return null;
    const zoom: any = (track.getCapabilities() as any).zoom;
    if (!zoom || typeof zoom.min !== 'number' || typeof zoom.max !== 'number' || zoom.max <= zoom.min) return null;
    const value = Number((track.getSettings() as any).zoom);
    return {
      min: zoom.min,
      max: zoom.max,
      step: typeof zoom.step === 'number' && zoom.step > 0 ? zoom.step : 0.1,
      value: Number.isFinite(value) ? value : zoom.min,
    };
  } catch {
    return null;
  }
}

/** Applique un zoom (borné à la plage supportée) en conservant la lampe torche si elle est allumée. */
export async function setCameraZoom(stream: MediaStream | null | undefined, value: number): Promise<number | null> {
  try {
    const info = getZoomInfo(stream);
    const track = stream?.getVideoTracks?.()[0];
    if (!info || !track) return null;
    const clamped = Math.min(info.max, Math.max(info.min, value));
    const adv: Record<string, unknown> = { zoom: clamped };
    if ((track.getSettings() as any).torch) adv.torch = true;
    await track.applyConstraints({ advanced: [adv] } as any);
    return clamped;
  } catch {
    return null;
  }
}

const pinchBound = new WeakSet<HTMLVideoElement>();

/** Pincement à deux doigts sur l'aperçu vidéo pour zoomer. */
export function enablePinchZoom(video: HTMLVideoElement): void {
  if (pinchBound.has(video)) return;
  pinchBound.add(video);
  video.style.touchAction = 'none';
  let startDist = 0;
  let startZoom = 1;
  let pending = false;
  const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  video.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 2) return;
    startDist = dist(e.touches);
    startZoom = getZoomInfo(video.srcObject as MediaStream | null)?.value ?? 1;
  }, { passive: true });
  video.addEventListener('touchmove', (e: TouchEvent) => {
    if (e.touches.length !== 2 || !startDist || pending) return;
    const ratio = dist(e.touches) / startDist;
    pending = true;
    void setCameraZoom(video.srcObject as MediaStream | null, startZoom * ratio).finally(() => {
      pending = false;
    });
  }, { passive: true });
}

/**
 * Safely attaches a MediaStream to a <video> element and starts playback on mobile WebViews & iOS/Android browsers
 * without throwing false-positive AbortError/NotAllowedError exceptions.
 */
export async function attachStreamToVideoElement(
  video: HTMLVideoElement,
  stream: MediaStream
): Promise<void> {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute('playsinline', 'true');
  video.setAttribute('webkit-playsinline', 'true');
  video.setAttribute('muted', 'true');
  video.setAttribute('autoplay', 'true');

  if (video.srcObject !== stream) {
    video.srcObject = stream;
  }
  enableTapToFocus(video);
  enablePinchZoom(video);
  void optimizeCameraFocus(stream);

  // If video is already playing with ready metadata, nothing more needed
  if (!video.paused && video.readyState >= 2) {
    return;
  }

  try {
    await video.play();
  } catch {
    // Wait for loadedmetadata if play() was called before stream metadata was ready
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('canplay', onLoaded);
        video.play().catch(() => {}).finally(() => resolve());
      };
      const onLoaded = () => finish();
      const timer = setTimeout(finish, 350);
      video.addEventListener('loadedmetadata', onLoaded, { once: true });
      video.addEventListener('canplay', onLoaded, { once: true });
    });
  }
}

/**
 * Decodes a QR code or 1D barcode from an image File (e.g. captured via native smartphone camera <input capture="environment">).
 */
export async function decodeCodeFromImageFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      try {
        // 1. Try native BarcodeDetector first if available
        if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
          try {
            const detector = new (window as any).BarcodeDetector({
              formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'itf'],
            });
            const results = await detector.detect(img);
            if (results && results.length > 0 && results[0].rawValue) {
              URL.revokeObjectURL(objectUrl);
              resolve(results[0].rawValue.trim());
              return;
            }
          } catch {}
        }

        // 2. Draw onto canvas (scaled to reasonable max dimension for sharp decoding)
        const maxDim = 1280;
        let w = img.naturalWidth || img.width || 640;
        let h = img.naturalHeight || img.height || 480;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);

          const qr = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (qr && qr.data) {
            URL.revokeObjectURL(objectUrl);
            resolve(qr.data.trim());
            return;
          }

          const barcode = decodeBarcodeFromCanvas(canvas);
          if (barcode) {
            URL.revokeObjectURL(objectUrl);
            resolve(barcode.trim());
            return;
          }
        }
      } catch {}
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.src = objectUrl;
  });
}
