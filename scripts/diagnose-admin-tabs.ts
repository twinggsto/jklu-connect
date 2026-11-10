import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();
  public eventListeners: ((msg: any) => void)[] = [];

  constructor(wsUrl: string) {
    this.ws = new (globalThis as any).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data.toString());
          for (const listener of this.eventListeners) {
            listener(msg);
          }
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

  async send(method: string, params: Record<string, any> = {}): Promise<any> {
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
  console.log('JKLU CONNECT — Deep Diagnosis of Admin Dashboard & All Tabs');
  console.log('================================================================');

  const port = 9335;
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_admin_tabs_${Date.now()}`);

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

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();

    const consoleLogs: string[] = [];
    const networkFailures: string[] = [];

    cdp.eventListeners.push((msg) => {
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params?.args?.map((a: any) => a.value || a.description || JSON.stringify(a)).join(' ');
        consoleLogs.push(`[${msg.params?.type?.toUpperCase()}] ${text}`);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const text = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text;
        consoleLogs.push(`[EXCEPTION] ${text}`);
      } else if (msg.method === 'Network.responseReceived') {
        const status = msg.params?.response?.status;
        const url = msg.params?.response?.url;
        if (status >= 400) {
          networkFailures.push(`[HTTP ${status}] ${url}`);
        }
      }
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Network.enable');

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log('[1/4] Signing in as Admin with AAL2 elevation...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    // Select admin and submit
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const adminBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Dr. Sunita Mehta'));
          if (adminBtn) adminBtn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `,
    });
    await sleep(2000);

    // Click quick-generate and verify
    await cdp.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `
        (async () => {
          const quickGenBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Quick-Generate Code'));
          if (quickGenBtn) {
            quickGenBtn.click();
            await new Promise(r => setTimeout(r, 600));
          }
          const verifyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Verify & Elevate Session'));
          if (verifyBtn) verifyBtn.click();
        })()
      `,
    });
    await sleep(3500);

    // Navigate to /admin
    console.log('[2/4] Navigating to http://localhost:4173/admin...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(2500);

    // Capture initial overview screenshot
    const shot1 = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    fs.writeFileSync(path.join(OUTPUT_DIR, 'admin-tab-overview.png'), Buffer.from(shot1.data, 'base64'));
    console.log('  [CAPTURED] admin-tab-overview.png');

    // Test clicking each tab
    const tabs = [
      { name: 'User Management', file: 'admin-tab-users.png' },
      { name: 'Alumni Verifications', file: 'admin-tab-verifications.png' },
      { name: 'Opportunity Moderation', file: 'admin-tab-opportunities.png' },
      { name: 'Institutional Roster', file: 'admin-tab-institutional.png' },
      { name: 'Audit Trail', file: 'admin-tab-audit.png' },
    ];

    console.log('[3/4] Clicking through each Admin module tab...');
    for (const tab of tabs) {
      console.log(`  Testing tab: "${tab.name}"...`);
      const clickRes = await cdp.send('Runtime.evaluate', {
        expression: `
          (() => {
            const btns = Array.from(document.querySelectorAll('button'));
            const targetBtn = btns.find(b => b.textContent && b.textContent.toLowerCase().includes('${tab.name.toLowerCase()}'));
            if (targetBtn) {
              targetBtn.click();
              return { clicked: true, text: targetBtn.textContent.trim() };
            }
            return { error: 'Tab button not found for ${tab.name}' };
          })()
        `,
        returnByValue: true,
      });
      console.log('    Click result:', clickRes.result?.value);
      await sleep(2000);

      const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
      fs.writeFileSync(path.join(OUTPUT_DIR, tab.file), Buffer.from(shot.data, 'base64'));
      console.log(`    [CAPTURED] ${tab.file}`);
    }

    // Now test BROWSER REFRESH on /admin
    console.log('[4/4] Testing browser refresh on /admin...');
    await cdp.send('Page.reload');
    await sleep(3500);

    const refreshState = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          return {
            url: window.location.href,
            heading: document.querySelector('h1')?.textContent,
            hasAdminHeading: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('Consolidated Administrative Governance Console')),
            hasAccessDenied: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('Access Denied')),
            hasAal2Required: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('AAL2 Elevation Required')),
            hasPreloader: !!document.querySelector('.jklu-preloader, [class*="preloader"]'),
            bodyText: document.body.innerText.substring(0, 400)
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Refresh state on /admin:', refreshState.result?.value);

    const shotRefresh = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    fs.writeFileSync(path.join(OUTPUT_DIR, 'admin-after-refresh.png'), Buffer.from(shotRefresh.data, 'base64'));
    console.log('  [CAPTURED] admin-after-refresh.png');

    console.log('\n--- Console Logs Captured during run ---');
    consoleLogs.forEach(l => console.log(' ', l));

    console.log('\n--- Network Failures Captured (HTTP >= 400) ---');
    networkFailures.forEach(f => console.log(' ', f));

  } catch (err) {
    console.error('Diagnosis error:', err);
  } finally {
    if (cdp) cdp.close();
    chromeProc.kill('SIGKILL');
  }
}

main();
