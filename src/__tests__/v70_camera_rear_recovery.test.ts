import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openSmartphoneCameraStream, stopAllCameras, forgetRememberedRearDeviceId, prewarmSmartphoneCameraStream, getActiveCameraStreamsCount } from '../utils/qrCodeHelper';

// Simule une WebView qui IGNORE facingMode et renvoie toujours la caméra selfie,
// sauf quand un deviceId précis est demandé.
function makeStream(id: string, facing: string, label: string): any {
  let live = true;
  const track: any = {
    kind: 'video', label, readyState: 'live', enabled: true,
    getSettings: () => ({ deviceId: id, facingMode: facing }),
    getCapabilities: () => ({}),
    applyConstraints: async () => {},
    stop() { live = false; track.readyState = 'ended'; },
    addEventListener() {}, removeEventListener() {},
  };
  return { id: 's-' + id, active: true, getVideoTracks: () => [track], getTracks: () => [track], getAudioTracks: () => [], get _live() { return live; } };
}

describe('v5.25.0 — retour à la caméra arrière quand le navigateur ignore facingMode', () => {
  const g: any = globalThis;
  let saved: any;
  beforeEach(() => {
    forgetRememberedRearDeviceId();
    saved = Object.getOwnPropertyDescriptor(g, 'navigator');
    const devices = [
      { kind: 'videoinput', deviceId: 'front1', label: 'camera 1, facing front' },
      { kind: 'videoinput', deviceId: 'back0', label: 'camera 0, facing back' },
    ];
    const nav = {
      mediaDevices: {
        enumerateDevices: async () => devices,
        getUserMedia: async (c: any) => {
          const exact = c?.video?.deviceId?.exact;
          if (exact === 'back0') return makeStream('back0', 'environment', 'camera 0, facing back');
          if (exact === 'front1') return makeStream('front1', 'user', 'camera 1, facing front');
          return makeStream('front1', 'user', 'camera 1, facing front');
        },
      },
    };
    Object.defineProperty(g, 'navigator', { value: nav, configurable: true });
  });
  afterEach(() => {
    try { stopAllCameras(); } catch {}
    if (saved) Object.defineProperty(g, 'navigator', saved);
  });

  it('retourne la caméra arrière même si facingMode est ignoré', async () => {
    const stream = await openSmartphoneCameraStream();
    expect(stream.getVideoTracks()[0].getSettings().deviceId).toBe('back0');
  });

  it('ne renvoie jamais la caméra selfie, même si c\'est la seule disponible', async () => {
    g.navigator.mediaDevices.enumerateDevices = async () => [
      { kind: 'videoinput', deviceId: 'front1', label: 'camera 1, facing front' },
    ];
    await expect(openSmartphoneCameraStream()).rejects.toThrow('REAR_CAMERA_UNAVAILABLE');
  });

  it('mémorise la caméra arrière et la rouvre ensuite en un seul appel', async () => {
    const calls: any[] = [];
    const orig = g.navigator.mediaDevices.getUserMedia;
    g.navigator.mediaDevices.getUserMedia = async (c: any) => { calls.push(c); return orig(c); };
    const first = await openSmartphoneCameraStream();
    expect(first.getVideoTracks()[0].getSettings().deviceId).toBe('back0');
    stopAllCameras();
    calls.length = 0;
    const second = await openSmartphoneCameraStream();
    expect(second.getVideoTracks()[0].getSettings().deviceId).toBe('back0');
    expect(calls.length).toBe(1);
    expect(calls[0].video.deviceId.exact).toBe('back0');
  });

  it('libère une caméra préchauffée qui n\'est jamais utilisée', async () => {
    const realSetTimeout = g.setTimeout;
    const timers: Array<() => void> = [];
    g.setTimeout = ((fn: any, ms?: number) => { if (ms === 5000) { timers.push(fn); return 1 as any; } return realSetTimeout(fn, ms); }) as any;
    try {
      prewarmSmartphoneCameraStream();
      await new Promise((r) => realSetTimeout(r, 50));
      expect(getActiveCameraStreamsCount()).toBeGreaterThan(0);
      timers.forEach((t) => t());
      expect(getActiveCameraStreamsCount()).toBe(0);
    } finally {
      g.setTimeout = realSetTimeout;
    }
  });

  it('le démarrage rapide fonctionne même sans localStorage', async () => {
    const desc = Object.getOwnPropertyDescriptor(g, 'localStorage');
    Object.defineProperty(g, 'localStorage', { configurable: true, get() { throw new Error('indisponible'); } });
    try {
      const calls: any[] = [];
      const orig = g.navigator.mediaDevices.getUserMedia;
      g.navigator.mediaDevices.getUserMedia = async (c: any) => { calls.push(c); return orig(c); };
      await openSmartphoneCameraStream();
      stopAllCameras();
      calls.length = 0;
      const again = await openSmartphoneCameraStream();
      expect(again.getVideoTracks()[0].getSettings().deviceId).toBe('back0');
      expect(calls.length).toBe(1);
    } finally {
      if (desc) Object.defineProperty(g, 'localStorage', desc); else delete g.localStorage;
    }
  });
});
