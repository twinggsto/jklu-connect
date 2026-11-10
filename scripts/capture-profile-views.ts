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
  const port = 9336;
  const userDataDir = path.join(process.env.TEMP || 'C:\\TEMP', 'cdp_profile_test_v2');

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

    // 1. Set viewport to 1440x900
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // 2. Navigate to login
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    // 3. Fill in student login credentials using React native value setter
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          function setVal(input, val) {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(input, val);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }

          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput && passInput) {
            setVal(emailInput, 'student.demo@jklu.edu.in');
            setVal(passInput, 'StudentDemo123!');
            setTimeout(() => {
              const btn = document.querySelector('button[type="submit"]');
              if (btn) btn.click();
            }, 300);
          }
        })();
      `
    });

    // Wait for login to complete and navigate to dashboard
    await sleep(4000);

    // 4. Capture student dashboard
    const { data: studentDashData } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-student-dashboard-1440.png'), Buffer.from(studentDashData, 'base64'));
    console.log('Saved: stabilization-student-dashboard-1440.png');

    // 5. Open notification drawer
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const bellBtn = document.querySelector('button[aria-label*="Notification"]') || 
                          document.querySelector('header button');
          if (bellBtn) bellBtn.click();
        })();
      `
    });
    await sleep(800);

    const { data: drawer1440 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-notifications-drawer-1440.png'), Buffer.from(drawer1440, 'base64'));
    console.log('Saved: stabilization-notifications-drawer-1440.png');

    // 6. Mobile 375 Drawer
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await sleep(800);

    const { data: drawer375 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-notifications-drawer-375.png'), Buffer.from(drawer375, 'base64'));
    console.log('Saved: stabilization-notifications-drawer-375.png');

    // 7. Desktop 1440 Profile Page
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.navigate', { url: `${BASE_URL}/profile` });
    await sleep(2500);

    const { data: profile1440 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-profile-1440.png'), Buffer.from(profile1440, 'base64'));
    console.log('Saved: stabilization-profile-1440.png');

    // 8. Mobile 375 Profile Page
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await sleep(1000);

    const { data: profile375 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-profile-375.png'), Buffer.from(profile375, 'base64'));
    console.log('Saved: stabilization-profile-375.png');

    // 9. Sign in as Vikram (Alumni) and capture Alumni Dashboard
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
          function setVal(input, val) {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(input, val);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }

          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput && passInput) {
            setVal(emailInput, 'alumni.demo@jklu.edu.in');
            setVal(passInput, 'JkluAlumni#2026!SysArch');
            setTimeout(() => {
              const btn = document.querySelector('button[type="submit"]');
              if (btn) btn.click();
            }, 300);
          }
        })();
      `
    });

    await sleep(4000);

    const { data: alumniDashData } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'stabilization-alumni-dashboard-1440.png'), Buffer.from(alumniDashData, 'base64'));
    console.log('Saved: stabilization-alumni-dashboard-1440.png');

  } finally {
    if (cdp) cdp.close();
    chromeProc.kill();
  }
}

main().catch(console.error);
