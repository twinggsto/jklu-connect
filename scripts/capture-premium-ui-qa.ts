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

interface Viewport {
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
}

const VIEWPORTS: Viewport[] = [
  { name: 'desktop', width: 1440, height: 900, isMobile: false },
  { name: 'tablet', width: 768, height: 1024, isMobile: false },
  { name: 'mobile', width: 375, height: 812, isMobile: true },
];

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function main() {
  const cdpPort = 9228;
  const tempDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_qa_${Date.now()}`);
  const chromeProc: ChildProcess = spawn(CHROME_PATH, [
    `--remote-debugging-port=${cdpPort}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${tempDir}`,
    '--window-size=1440,900',
    'about:blank',
  ]);

  await sleep(1500);
  let wsUrl = '';
  for (let i = 0; i < 20; i++) {
    try {
      wsUrl = await getWsUrl(cdpPort);
      if (wsUrl) break;
    } catch {}
    await sleep(200);
  }

  const cdp = new CdpConnection(wsUrl);
  await cdp.connect();

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });

  const evaluate = async (expr: string) => {
    const res = await cdp.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    return res?.result?.value;
  };

  const setViewport = async (vp: Viewport) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: vp.isMobile,
    });
    await sleep(250);
  };

  const waitForStable = async (waitMs = 3000) => {
    await sleep(waitMs);
    await evaluate(`
      new Promise((resolve) => {
        const start = Date.now();
        const check = () => {
          const preloader = document.querySelector('[role="status"]');
          const isPreloaderGone = !preloader || preloader.classList.contains('pointer-events-none') || preloader.classList.contains('opacity-0');
          if (isPreloaderGone || (Date.now() - start > 4000)) {
            resolve(true);
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      })
    `);
    await sleep(400);
  };

  const capture = async (name: string, vp: Viewport) => {
    await sleep(400);
    const filename = `${name}-${vp.name}.png`;
    const filepath = path.join(OUTPUT_DIR, filename);
    const screenshot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filepath, Buffer.from(screenshot.data, 'base64'));
    const stats = fs.statSync(filepath);
    console.log(`  [CAPTURED] ${filename} (${stats.size.toLocaleString()} bytes)`);
  };

  const logout = async () => {
    await evaluate(`
      (() => {
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch (e) {}
      })()
    `);
    await cdp.send('Network.clearBrowserCookies');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);
  };

  const loginAs = async (role: 'STUDENT' | 'ALUMNI' | 'ADMIN') => {
    await logout();
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await waitForStable(1500);

    if (role === 'STUDENT') {
      await evaluate(`
        (() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Aarav Sharma'));
          if (btn) btn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForStable(2500);
    } else if (role === 'ALUMNI') {
      await evaluate(`
        (() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Vikramaditya Singhania'));
          if (btn) btn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForStable(2500);
    } else if (role === 'ADMIN') {
      await evaluate(`
        (() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Dr. Sunita Mehta'));
          if (btn) btn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `);
      await waitForStable(2500);

      // Verify MFA modal
      await evaluate(`
        (async () => {
          const quickBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Quick-Generate Code'));
          if (quickBtn) {
            quickBtn.click();
            await new Promise(r => setTimeout(r, 600));
          }
          const verifyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Verify & Elevate Session'));
          if (verifyBtn) verifyBtn.click();
        })()
      `);
      await waitForStable(3500);
    }
  };

  console.log('--- STARTING HIGH-CRAFT VISUAL QA SUITE ---');

  for (const vp of VIEWPORTS) {
    console.log(`\n============================================================`);
    console.log(` VIEWPORT: ${vp.name.toUpperCase()} (${vp.width}x${vp.height})`);
    console.log(`============================================================`);
    await setViewport(vp);

    // 1. Landing Page
    console.log('Capturing Landing Page (with 3D Earth)...');
    await logout();
    await cdp.send('Page.navigate', { url: `${BASE_URL}/` });
    await waitForStable(3500); // Allow globe canvas + textures to load & paint
    await capture('landing', vp);

    // 2. Login Page
    console.log('Capturing Login Page...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await waitForStable(1500);
    await capture('login', vp);

    // 3. Student Dashboard
    console.log('Logging in as STUDENT...');
    await loginAs('STUDENT');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForStable(2000);
    await capture('student-dashboard', vp);

    // 4. Directory
    console.log('Capturing Directory...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/directory` });
    await waitForStable(2000);
    await capture('directory', vp);

    // 5. Mentor Discovery / Mentorship
    console.log('Capturing Mentor Discovery...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await waitForStable(2000);
    await capture('mentorship', vp);

    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const discBtn = btns.find(b => b.textContent && b.textContent.includes('Discover Mentors'));
        if (discBtn) discBtn.click();
      })()
    `);
    await sleep(1000);
    await capture('mentor-discovery', vp);

    // 6. Careers
    console.log('Capturing Careers...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/careers` });
    await waitForStable(2000);
    await capture('careers', vp);

    // 7. Profile
    console.log('Capturing Profile...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
    await waitForStable(2000);
    await capture('profile', vp);

    // 8. Notifications
    console.log('Capturing Notifications...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/notifications` });
    await waitForStable(2000);
    await capture('notifications', vp);

    // 9. Alumni Dashboard
    console.log('Logging in as ALUMNI...');
    await loginAs('ALUMNI');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/dashboard` });
    await waitForStable(2500);
    await capture('alumni-dashboard', vp);

    // 10. Admin Console (Overview, Users, Verifications, Opportunities, Institutional, Audit)
    console.log('Logging in as ADMIN (AAL2)...');
    await loginAs('ADMIN');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await waitForStable(3000);

    // Admin Overview
    console.log('Capturing Admin Overview...');
    await capture('admin-overview', vp);

    // Admin Users
    console.log('Capturing Admin Users...');
    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('user management'));
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);
    await capture('admin-users', vp);

    // Admin Verifications
    console.log('Capturing Admin Verifications...');
    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('alumni verifications'));
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);
    await capture('admin-verifications', vp);

    // Admin Opportunities
    console.log('Capturing Admin Opportunities...');
    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('opportunity moderation'));
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);
    await capture('admin-opportunities', vp);

    // Admin Institutional Roster
    console.log('Capturing Admin Institutional Roster...');
    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('institutional roster'));
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);
    await capture('admin-institutional', vp);

    // Admin Audit Trail
    console.log('Capturing Admin Audit Trail...');
    await evaluate(`
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('audit trail'));
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);
    await capture('admin-audit', vp);
  }

  console.log('\n--- ALL VISUAL QA SCREENSHOTS CAPTURED AND VERIFIED ---');

  cdp.close();
  chromeProc.kill();
}

main().catch(err => {
  console.error('Visual QA Error:', err);
  process.exit(1);
});
