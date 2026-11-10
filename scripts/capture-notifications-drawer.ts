import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';

class CdpConnection {
  private ws: any;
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
          const targets = JSON.parse(data);
          const pageTarget = targets.find((t: any) => t.type === 'page');
          if (pageTarget && pageTarget.webSocketDebuggerUrl) {
            resolve(pageTarget.webSocketDebuggerUrl);
          } else if (targets[0] && targets[0].webSocketDebuggerUrl) {
            resolve(targets[0].webSocketDebuggerUrl);
          } else {
            reject(new Error('No valid WebSocket debug URL found'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const port = 9334;
  const userDataDir = path.join(process.env.TEMP || 'C:\\TEMP', 'cdp_drawer_profile');

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp: CdpConnection | null = null;
  try {
    let wsUrl = '';
    for (let i = 0; i < 20; i++) {
      try {
        wsUrl = await getWsUrl(port);
        break;
      } catch {
        await sleep(300);
      }
    }

    if (!wsUrl) throw new Error('Chrome remote debug port unreachable');

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');

    // 1. Set Desktop 1440
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // 2. Navigate to Login & sign in as Aarav (Student)
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput && passInput) {
            emailInput.value = 'student.demo@jklu.edu.in';
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
            passInput.value = 'StudentDemo123!';
            passInput.dispatchEvent(new Event('input', { bubbles: true }));
            const btn = document.querySelector('button[type="submit"]');
            if (btn) btn.click();
          }
        })();
      `
    });

    await sleep(2500);

    // 3. Capture Student Dashboard
    const { data: dashData } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-student-dashboard-1440.png'), Buffer.from(dashData, 'base64'));
    console.log('Saved: stabilization-student-dashboard-1440.png');

    // 4. Click Notification Bell
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const bellBtn = document.querySelector('button[aria-label*="Notifications"]') || document.querySelector('header button');
          if (bellBtn) bellBtn.click();
        })();
      `
    });
    await sleep(600);

    const { data: drawerData1440 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-notifications-drawer-1440.png'), Buffer.from(drawerData1440, 'base64'));
    console.log('Saved: stabilization-notifications-drawer-1440.png');

    // 5. Mobile 375 Drawer
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await sleep(500);

    const { data: drawerData375 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-notifications-drawer-375.png'), Buffer.from(drawerData375, 'base64'));
    console.log('Saved: stabilization-notifications-drawer-375.png');

    // 6. Sign in as Vikram (Alumni) and capture Alumni Dashboard
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput && passInput) {
            emailInput.value = 'alumni.demo@jklu.edu.in';
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
            passInput.value = 'JkluAlumni#2026!SysArch';
            passInput.dispatchEvent(new Event('input', { bubbles: true }));
            const btn = document.querySelector('button[type="submit"]');
            if (btn) btn.click();
          }
        })();
      `
    });

    await sleep(2500);

    const { data: alumniDashData } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-alumni-dashboard-1440.png'), Buffer.from(alumniDashData, 'base64'));
    console.log('Saved: stabilization-alumni-dashboard-1440.png');

  } finally {
    if (cdp) cdp.close();
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error('[Error]:', err);
  process.exit(1);
});
