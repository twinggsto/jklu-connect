import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

  constructor(wsUrl: string) {
    this.ws = new (globalThis as any).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err: any) => reject(err);
      this.ws.onmessage = (event: any) => {
        try {
          const msg = JSON.parse(event.data.toString());
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id)!;
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(JSON.stringify(msg.error)));
            else resolve(msg.result);
          }
        } catch (err) {
          console.error('CDP parse error:', err);
        }
      };
    });
  }

  async send(method: string, params: Record<string, any> = {}): Promise<any> {
    const id = this.messageId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {}
  }
}

async function getWsUrl(port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/json`, res => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          const page = list.find((item: any) => item.type === 'page');
          if (page && page.webSocketDebuggerUrl) {
            resolve(page.webSocketDebuggerUrl);
          } else {
            reject(new Error('No page target found'));
          }
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function main() {
  const cdpPort = 9230;
  const tempDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_landing_${Date.now()}`);
  const chromeProc: ChildProcess = spawn(CHROME_PATH, [
    `--remote-debugging-port=${cdpPort}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${tempDir}`,
    '--window-size=1440,900',
    'about:blank',
  ]);

  await sleep(1500);
  const wsUrl = await getWsUrl(cdpPort);
  const cdp = new CdpConnection(wsUrl);
  await cdp.connect();

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, isMobile: false },
    { name: 'tablet', width: 768, height: 1024, isMobile: false },
    { name: 'mobile', width: 375, height: 812, isMobile: true },
  ];

  for (const vp of viewports) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: vp.isMobile,
    });

    console.log(`Navigating to Landing Page for ${vp.name}...`);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
    
    // Wait until preloader is completely gone and canvas has rendered
    for (let i = 0; i < 30; i++) {
      const state = await cdp.send('Runtime.evaluate', {
        expression: `
          (() => {
            const preloader = document.querySelector('[role="status"]');
            const h1 = document.querySelector('h1');
            const canvas = document.querySelector('canvas');
            return {
              hasPreloader: !!preloader,
              preloaderOpacity: preloader ? window.getComputedStyle(preloader).opacity : null,
              h1Text: h1 ? h1.textContent : null,
              hasCanvas: !!canvas,
              canvasWidth: canvas ? canvas.width : null,
              canvasHeight: canvas ? canvas.height : null
            };
          })()
        `,
        returnByValue: true
      });
      console.log(`  State at ${i * 300}ms:`, state.result?.value);
      if (state.result?.value?.h1Text && (!state.result?.value?.hasPreloader || state.result?.value?.preloaderOpacity === '0')) {
        console.log('  Page ready!');
        break;
      }
      await sleep(300);
    }

    await sleep(1500); // let Three.js animation run
    const screenshot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const filename = `landing-${vp.name}.png`;
    const filepath = path.join(OUTPUT_DIR, filename);
    fs.writeFileSync(filepath, Buffer.from(screenshot.data, 'base64'));
    const stats = fs.statSync(filepath);
    console.log(`[CAPTURED] ${filename} (${stats.size.toLocaleString()} bytes)`);
  }

  cdp.close();
  chromeProc.kill();
}

main().catch(console.error);
