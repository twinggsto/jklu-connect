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
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const cdpPort = 9244;
  const tempDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_batch2_${Date.now()}`);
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
    { name: '1440', width: 1440, height: 900, isMobile: false },
    { name: '768', width: 768, height: 1024, isMobile: false },
    { name: '390', width: 390, height: 844, isMobile: true },
    { name: '375', width: 375, height: 667, isMobile: true },
  ];

  for (const vp of viewports) {
    console.log(`\n--- Capturing Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: vp.isMobile,
    });

    await cdp.send('Page.navigate', { url: `${BASE_URL}/` });

    // Wait for preloader to vanish and globe canvas to mount
    for (let i = 0; i < 30; i++) {
      const state = await cdp.send('Runtime.evaluate', {
        expression: `
          (() => {
            const preloader = document.querySelector('[role="status"]');
            const canvas = document.querySelector('canvas');
            return {
              hasPreloader: !!preloader,
              opacity: preloader ? window.getComputedStyle(preloader).opacity : null,
              hasCanvas: !!canvas,
            };
          })()
        `,
        returnByValue: true,
      });
      if (state.result?.value?.hasCanvas && (!state.result?.value?.hasPreloader || state.result?.value?.opacity === '0')) {
        break;
      }
      await sleep(250);
    }

    await sleep(1500); // Allow Three.js rendering cycle

    // 1. Top of page / Hero screenshot
    const heroShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const heroPath = path.join(OUTPUT_DIR, `batch2-landing-${vp.name}.png`);
    fs.writeFileSync(heroPath, Buffer.from(heroShot.data, 'base64'));
    console.log(`[CAPTURED] batch2-landing-${vp.name}.png (${fs.statSync(heroPath).size.toLocaleString()} bytes)`);

    // 2. Scroll globe container into center of viewport
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const canvas = document.querySelector('canvas');
          const container = canvas?.parentElement?.parentElement;
          if (container) {
            container.scrollIntoView({ behavior: 'instant', block: 'center' });
          }
        })()
      `,
    });
    await sleep(800);

    const globeViewShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const globeViewPath = path.join(OUTPUT_DIR, `batch2-globe-view-${vp.name}.png`);
    fs.writeFileSync(globeViewPath, Buffer.from(globeViewShot.data, 'base64'));
    console.log(`[CAPTURED] batch2-globe-view-${vp.name}.png (${fs.statSync(globeViewPath).size.toLocaleString()} bytes)`);
  }

  // Capture Community Preview section via hash scroll
  console.log('\n--- Capturing Smooth Hash Navigation to #community-preview ---');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await cdp.send('Page.navigate', { url: `${BASE_URL}/#community-preview` });
  await sleep(1500);
  const previewShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const previewPath = path.join(OUTPUT_DIR, 'batch2-community-preview-1440.png');
  fs.writeFileSync(previewPath, Buffer.from(previewShot.data, 'base64'));
  console.log(`[CAPTURED] batch2-community-preview-1440.png (${fs.statSync(previewPath).size.toLocaleString()} bytes)`);

  // Capture Footer with Governance links
  await cdp.send('Runtime.evaluate', {
    expression: `
      (() => {
        const footer = document.querySelector('footer');
        if (footer) footer.scrollIntoView({ behavior: 'instant', block: 'end' });
      })()
    `,
  });
  await sleep(600);
  const footerShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const footerPath = path.join(OUTPUT_DIR, 'batch2-footer-1440.png');
  fs.writeFileSync(footerPath, Buffer.from(footerShot.data, 'base64'));
  console.log(`[CAPTURED] batch2-footer-1440.png (${fs.statSync(footerPath).size.toLocaleString()} bytes)`);

  // Also capture Signup with Official Logo & IET Academic Category
  console.log('\n--- Capturing Registration Form Views ---');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });

  // Student registration
  await cdp.send('Page.navigate', { url: `${BASE_URL}/signup` });
  await sleep(1200);
  const studentSignupShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const studentSignupPath = path.join(OUTPUT_DIR, 'batch2-signup-student-1440.png');
  fs.writeFileSync(studentSignupPath, Buffer.from(studentSignupShot.data, 'base64'));
  console.log(`[CAPTURED] batch2-signup-student-1440.png (${fs.statSync(studentSignupPath).size.toLocaleString()} bytes)`);

  // Switch to Alumni registration tab
  await cdp.send('Runtime.evaluate', {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const alumniBtn = buttons.find(b => b.textContent?.includes('Alumni Registration'));
        if (alumniBtn) alumniBtn.click();
      })()
    `,
  });
  await sleep(600);
  const alumniSignupShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const alumniSignupPath = path.join(OUTPUT_DIR, 'batch2-signup-alumni-1440.png');
  fs.writeFileSync(alumniSignupPath, Buffer.from(alumniSignupShot.data, 'base64'));
  console.log(`[CAPTURED] batch2-signup-alumni-1440.png (${fs.statSync(alumniSignupPath).size.toLocaleString()} bytes)`);

  // Capture Login with Official Logo
  await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
  await sleep(1200);
  const loginShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const loginPath = path.join(OUTPUT_DIR, 'batch2-login-1440.png');
  fs.writeFileSync(loginPath, Buffer.from(loginShot.data, 'base64'));
  console.log(`[CAPTURED] batch2-login-1440.png (${fs.statSync(loginPath).size.toLocaleString()} bytes)`);

  cdp.close();
  chromeProc.kill();
  console.log('\nAll QA screenshots captured successfully!');
}

main().catch(err => {
  console.error('[FATAL]:', err);
  process.exit(1);
});
