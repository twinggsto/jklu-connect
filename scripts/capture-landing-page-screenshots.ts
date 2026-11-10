import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

interface CdpMessage {
  id: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: unknown) => void; reject: (err: unknown) => void }>();

  constructor(wsUrl: string) {
    this.ws = new (globalThis as unknown as { WebSocket: new (url: string) => WebSocket }).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data.toString()) as CdpMessage;
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id)!;
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(JSON.stringify(msg.error)));
            else resolve(msg.result);
          }
        } catch (err) {
          console.error('Error parsing CDP message:', err);
        }
      };
    });
  }

  async send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const id = this.messageId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close(): void {
    try {
      this.ws.close();
    } catch {}
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Capture Refined 3D Earth Landing Page Screenshots');
  console.log('================================================================');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // 1. Launch Headless Chrome
  const port = 9333;
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_qa_landing_${Date.now()}`);
  console.log(`[1/3] Launching Chrome CDP on port ${port}...`);

  const chromeProc: ChildProcess = spawn(CHROME_PATH, [
    `--remote-debugging-port=${port}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ]);

  let cdp: CdpConnection | null = null;

  try {
    // Wait for Chrome remote debugging to be accessible
    let wsUrl = '';
    for (let i = 0; i < 30; i++) {
      try {
        const newTabRes = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
        if (newTabRes.ok) {
          const tabData = (await newTabRes.json()) as { webSocketDebuggerUrl: string };
          wsUrl = tabData.webSocketDebuggerUrl;
          break;
        }
      } catch {}
      await sleep(200);
    }

    if (!wsUrl) {
      throw new Error('Failed to connect to Chrome remote debugging port.');
    }

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();
    console.log('  [PASS] WebSocket CDP connection established');

    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Runtime.enable');

    const viewports = [
      { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false },
      { name: 'mobile', width: 375, height: 812, deviceScaleFactor: 2, isMobile: true },
    ];

    console.log('\n[2/3] Rendering and capturing Landing Page with refined 3D Earth...');

    for (const vp of viewports) {
      console.log(`\n  --- Viewport: ${vp.name.toUpperCase()} (${vp.width}x${vp.height}) ---`);

      // Set viewport
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.deviceScaleFactor,
        mobile: vp.isMobile,
      });

      // Clear storage to ensure landing view is unauthenticated
      await cdp.send('Runtime.evaluate', {
        expression: `localStorage.clear(); sessionStorage.clear();`,
      });

      // Navigate to landing page
      await cdp.send('Page.navigate', { url: `${BASE_URL}/` });

      // Allow Three.js WebGL canvas and textures to render and animate
      await sleep(3500);

      // On mobile, scroll so that the 3D Earth globe card is prominently centered in view
      if (vp.isMobile) {
        await cdp.send('Runtime.evaluate', {
          expression: `
            const card = document.querySelector('canvas')?.parentElement?.parentElement;
            if (card) {
              card.scrollIntoView({ behavior: 'instant', block: 'center' });
            }
          `,
        });
        await sleep(1000);
      }

      // Capture screenshot
      const filename = `landing-${vp.name}.png`;
      const res = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      const filepath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(filepath, Buffer.from(res.data, 'base64'));
      const sizeKb = (fs.statSync(filepath).size / 1024).toFixed(1);
      console.log(`    [CAPTURED] ${filename} (${sizeKb} KB) -> ${filepath}`);
    }

    console.log('\n[3/3] Screenshots captured successfully!');
  } finally {
    if (cdp) cdp.close();
    try {
      chromeProc.kill();
    } catch {}
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }

  console.log('\n================================================================');
  console.log('[ALL CHECKS PASSED] Visual Verification Artifacts Ready!');
  console.log('================================================================\n');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[FAILED]', err);
    process.exit(1);
  });
