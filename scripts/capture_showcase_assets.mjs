import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const IMAGES_DIR = path.join(REPO_ROOT, 'docs', 'images');
const DEMOS_DIR = path.join(REPO_ROOT, 'docs', 'demos');

const PREVIEW_PORT = 4179;
const CDP_PORT = 9239;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function startDistServer(port) {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const relPath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
    let filePath = path.join(DIST_DIR, relPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

const SCREENSHOT_SHOTS = [
  { targetId: 'facility_isometric', file: '01-facility-isometric.png', waitMs: 1400 },
  { targetId: 'master_layout_top', file: '02-master-layout-top.png', waitMs: 1200 },
  { targetId: 'exploded_floors', file: '03-exploded-floor-architecture.png', waitMs: 1400 },
  { targetId: 'level_l00', file: '04-level-l00-pallet.png', waitMs: 1200 },
  { targetId: 'level_l01', file: '05-level-l01-case.png', waitMs: 1200 },
  { targetId: 'level_l02', file: '06-level-l02-each.png', waitMs: 1200 },
  { targetId: 'structural_steel', file: '07-structural-steel-framework.png', waitMs: 1200 },
  { targetId: 'automation_equipment', file: '08-automation-equipment-racks.png', waitMs: 1200 },
  { targetId: 'inbound_zone', file: '09-inbound-operations-z01.png', waitMs: 1200 },
  { targetId: 'outbound_zone', file: '10-outbound-operations-z03.png', waitMs: 1200 },
  { targetId: 'reserve_storage', file: '11-reserve-storage-z04.png', waitMs: 1200 },
  { targetId: 'amr_highways', file: '12-amr-highways-navigation.png', waitMs: 1200 },
  { targetId: 'equipment_inspection', file: '13-equipment-lab-inspection.png', waitMs: 1200 },
  { targetId: 'walk_street_view', file: '14-trident-walk-street-view.png', waitMs: 1400 },
  { targetId: 'walk_fly_mode', file: '15-trident-walk-fly-mode.png', waitMs: 1300 },
  { targetId: 'open_plan_interior', file: '16-open-plan-facility-interior.png', waitMs: 1400 },
  { targetId: 'walk_minimap', file: '17-interactive-minimap-routing.png', waitMs: 1400 },
];

const WALK_SEQUENCE_FRAMES = [
  { mode: 'street_view', x: 0, y: 5.5, z: -485, yawRad: Math.PI, pitchRad: 0.04, floorId: 'L00', nodeId: 'TRD-WLK-EXT-NORTH' },
  { mode: 'walk', x: 0, y: 5.5, z: -430, yawRad: Math.PI, pitchRad: 0.05, floorId: 'L00', nodeId: null },
  { mode: 'walk', x: 0, y: 5.5, z: -340, yawRad: Math.PI, pitchRad: 0.05, floorId: 'L00', nodeId: 'TRD-WLK-Z01-QA' },
  { mode: 'walk', x: -50, y: 7.0, z: -265, yawRad: Math.PI, pitchRad: 0.07, floorId: 'L00', nodeId: 'TRD-WLK-Z01-PORTAL' },
  { mode: 'street_view', x: 0, y: 5.5, z: 0, yawRad: -Math.PI / 2, pitchRad: 0.05, floorId: 'L00', nodeId: 'TRD-WLK-Z02-L00-R1-C2' },
  { mode: 'walk', x: 180, y: 5.5, z: 0, yawRad: -Math.PI / 2, pitchRad: 0.04, floorId: 'L00', nodeId: null },
  { mode: 'street_view', x: 0, y: 32.5, z: 0, yawRad: -Math.PI / 2, pitchRad: 0.03, floorId: 'L01', nodeId: 'TRD-WLK-Z02-L01-R1-C2' },
  { mode: 'street_view', x: 0, y: 59.5, z: 0, yawRad: -Math.PI / 2, pitchRad: 0.02, floorId: 'L02', nodeId: 'TRD-WLK-Z02-L02-R1-C2' },
  { mode: 'fly', x: -420, y: 115, z: -480, yawRad: -2.42, pitchRad: -0.24, floorId: 'L00', nodeId: null },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  fs.mkdirSync(DEMOS_DIR, { recursive: true });
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'trident-showcase-'));
  const profileDir = path.join(tempRoot, 'chrome-profile');
  const walkFramesDir = path.join(tempRoot, 'walk-frames');
  fs.mkdirSync(profileDir, { recursive: true });
  fs.mkdirSync(walkFramesDir, { recursive: true });

  const server = await startDistServer(PREVIEW_PORT);
  let chromeProc = null;
  let cdp = null;

  try {
    chromeProc = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        '--window-size=1600,900',
        '--force-device-scale-factor=1',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-gpu-sandbox',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${profileDir}`,
        `http://127.0.0.1:${PREVIEW_PORT}/`,
      ],
      { stdio: 'ignore' }
    );

    const targetsRes = await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json`, 20000);
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find Chrome page target for CDP');
    }

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1600,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for React + WebGL canvas + window.__TRIDENT_CAPTURE_API__
    for (let i = 0; i < 60; i += 1) {
      const check = await cdp.send('Runtime.evaluate', {
        expression: `Boolean(window.__TRIDENT_CAPTURE_API__ && document.querySelector('canvas'))`,
        returnByValue: true,
      });
      if (check?.result?.value === true) break;
      await sleep(300);
    }
    await sleep(1800);

    const waitFrames = async (ms) => {
      await cdp.send('Runtime.evaluate', {
        expression: `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ${ms}))))`,
        awaitPromise: true,
      });
    };

    const isPresentationOnly = process.argv.includes('--presentation');
    if (isPresentationOnly) {
      const presentationShots = [
        { dotIndex: 0, file: '18-presentation-mode-hero.png' },
        { dotIndex: 2, file: '19-presentation-mode-levels.png' },
        { dotIndex: 6, file: '20-presentation-mode-operations.png' },
        { dotIndex: 7, file: '21-presentation-mode-walk.png' },
      ];

      await cdp.send('Runtime.evaluate', {
        expression: `window.__TRIDENT_CAPTURE_API__.openShowcase('presentation')`,
      });
      await waitFrames(800);

      for (const pShot of presentationShots) {
        await cdp.send('Runtime.evaluate', {
          expression: `(() => {
            const dots = document.querySelectorAll('.tsp-dots button[role="tab"]');
            if (dots[${pShot.dotIndex}]) dots[${pShot.dotIndex}].click();
          })()`,
        });
        await waitFrames(600);
        await cdp.send('Runtime.evaluate', {
          expression: `Promise.all(Array.from(document.querySelectorAll('.tsp-overlay img')).map(img => img.complete ? Promise.resolve() : new Promise(res => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); })))`,
          awaitPromise: true,
        });
        await waitFrames(350);
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const outPath = path.join(IMAGES_DIR, pShot.file);
        fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
        console.log(`Captured ${pShot.file}`);
      }
      return;
    }

    const onlyArg = process.argv.find((arg) => arg.startsWith('--only='));
    const onlyTargets = onlyArg
      ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
      : null;

    const shotsToRun = onlyTargets
      ? SCREENSHOT_SHOTS.filter((s) => onlyTargets.has(s.targetId))
      : SCREENSHOT_SHOTS;

    for (const shot of shotsToRun) {
      await cdp.send('Runtime.evaluate', {
        expression: `window.__TRIDENT_CAPTURE_API__.applyPreset(${JSON.stringify(shot.targetId)})`,
      });
      await waitFrames(shot.waitMs);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(IMAGES_DIR, shot.file);
      fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
      console.log(`Captured ${shot.file}`);
    }

    if (!onlyTargets) {
      // Capture smooth TRIDENT Walk animation frames
      for (let i = 0; i < WALK_SEQUENCE_FRAMES.length; i += 1) {
        const wf = WALK_SEQUENCE_FRAMES[i];
        await cdp.send('Runtime.evaluate', {
          expression: `window.__TRIDENT_CAPTURE_API__.setWalkPose(${JSON.stringify(wf)})`,
        });
        await waitFrames(900);
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(
          path.join(walkFramesDir, `wf_${String(i).padStart(2, '0')}.png`),
          Buffer.from(data, 'base64')
        );
      }
    }

    // Assemble optimized GIF demos using Python + Pillow from genuine captured frames
    const rebuildWalkGif = !onlyTargets;
    const pyScript = `
import os
from PIL import Image

images_dir = ${JSON.stringify(IMAGES_DIR)}
demos_dir = ${JSON.stringify(DEMOS_DIR)}
walk_dir = ${JSON.stringify(walkFramesDir)}
rebuild_walk_gif = ${rebuildWalkGif ? 'True' : 'False'}

def build_gif(paths, out_path, duration_ms):
    frames = []
    for p in paths:
        im = Image.open(p).convert('RGB').resize((960, 540), Image.Resampling.LANCZOS)
        frames.append(im.quantize(colors=256, method=Image.Quantize.MEDIANCUT))
    frames[0].save(
        out_path,
        save_all=True,
        append_images=frames[1:],
        duration=duration_ms,
        loop=0,
        optimize=True,
    )

overview_files = [
    '01-facility-isometric.png',
    '02-master-layout-top.png',
    '03-exploded-floor-architecture.png',
    '04-level-l00-pallet.png',
    '05-level-l01-case.png',
    '06-level-l02-each.png',
    '07-structural-steel-framework.png',
    '08-automation-equipment-racks.png',
    '09-inbound-operations-z01.png',
    '11-reserve-storage-z04.png',
    '10-outbound-operations-z03.png',
    '13-equipment-lab-inspection.png',
]
build_gif([os.path.join(images_dir, f) for f in overview_files], os.path.join(demos_dir, 'trident-facility-overview.gif'), 1100)

if rebuild_walk_gif:
    walk_files = sorted(f for f in os.listdir(walk_dir) if f.endswith('.png'))
    walk_paths = [os.path.join(walk_dir, f) for f in walk_files] + [os.path.join(images_dir, '17-interactive-minimap-routing.png')]
    build_gif(walk_paths, os.path.join(demos_dir, 'trident-walk-navigation.gif'), 900)
print('GIFs built successfully')
`;
    execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });
  } finally {
    if (cdp) cdp.close();
    if (chromeProc) {
      try {
        chromeProc.kill();
      } catch {
        // ignore
      }
    }
    try {
      server.close();
    } catch {
      // ignore
    }
    try {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    } catch {
      // Chrome on Windows can release profile lock slightly after process exit
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
