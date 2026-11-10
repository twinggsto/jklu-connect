import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots';
const BASE_URL = 'http://localhost:4173';

interface CdpMessage {
  id: number;
  method?: string;
  params?: Record<string, any>;
  result?: Record<string, any>;
  error?: Record<string, any>;
}

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();
  public eventListeners: ((msg: CdpMessage) => void)[] = [];

  constructor(wsUrl: string) {
    this.ws = new (globalThis as any).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data.toString()) as CdpMessage;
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
  console.log('JKLU CONNECT — Admin Panel Failure Reproduction & Diagnosis');
  console.log('================================================================');

  const port = 9334;
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_admin_repro_${Date.now()}`);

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

    if (!wsUrl) throw new Error('Failed to connect to Chrome CDP.');

    cdp = new CdpConnection(wsUrl);
    await cdp.connect();
    console.log('[1/5] Connected to Chrome CDP.');

    cdp.eventListeners.push((msg) => {
      if (msg.method === 'Runtime.consoleAPICalled') {
        const args = msg.params?.args?.map((a: any) => a.value || a.description).join(' ');
        console.log(`  [BROWSER CONSOLE ${msg.params?.type?.toUpperCase()}]:`, args);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        console.error('  [BROWSER EXCEPTION]:', msg.params?.exceptionDetails);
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

    console.log('[2/5] Navigating to http://localhost:4173/login...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(2000);

    // Evaluate login form
    console.log('[3/5] Selecting Admin evaluation account and submitting login...');
    const loginEvalRes = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          // Find buttons in DemoAccountSelector
          const buttons = Array.from(document.querySelectorAll('button'));
          const adminBtn = buttons.find(b => b.textContent && b.textContent.includes('Dr. Sunita Mehta'));
          if (adminBtn) {
            adminBtn.click();
            return { foundAdminBtn: true };
          }
          // Fallback: fill inputs directly
          const inputs = Array.from(document.querySelectorAll('input'));
          const emailInput = inputs.find(i => i.type === 'email');
          const passInput = inputs.find(i => i.type === 'password');
          if (emailInput && passInput) {
            emailInput.value = 'admin.demo@jklu.edu.in';
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
            passInput.value = 'AdminDemo123!';
            passInput.dispatchEvent(new Event('input', { bubbles: true }));
            return { filledInputs: true };
          }
          return { error: 'Could not find inputs or demo button' };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Admin select result:', loginEvalRes.result?.value);
    await sleep(500);

    // Click Sign In button
    const submitRes = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const form = document.querySelector('form');
          if (form) {
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            return { submittedForm: true };
          }
          const buttons = Array.from(document.querySelectorAll('button'));
          const signInBtn = buttons.find(b => b.textContent && b.textContent.trim().toLowerCase() === 'sign in');
          if (signInBtn) {
            signInBtn.click();
            return { clickedSignInBtn: true };
          }
          return { error: 'No submit button found' };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Submit result:', submitRes.result?.value);
    await sleep(2500);

    // Check if TOTP modal is displayed
    console.log('[4/5] Checking for TOTP MFA modal and completing verification...');
    const mfaModalCheck = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const modalHeading = Array.from(document.querySelectorAll('h2, [role="dialog"] *')).find(el => el.textContent && el.textContent.includes('Two-Factor Authentication'));
          const quickFillBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Quick-Fill Demo Code'));
          const input = document.querySelector('input[placeholder="000000"]');
          return {
            hasModal: !!modalHeading,
            hasQuickFill: !!quickFillBtn,
            hasInput: !!input,
            bodyText: document.body.innerText.substring(0, 300)
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  MFA Modal state:', mfaModalCheck.result?.value);

    // Click Quick-Generate Code and submit
    const mfaSubmitRes = await cdp.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `
        (async () => {
          const quickGenBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Quick-Generate Code'));
          if (quickGenBtn) {
            quickGenBtn.click();
            await new Promise(r => setTimeout(r, 600));
          } else {
            return { error: 'Quick-Generate Code button not found' };
          }

          const verifyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Verify & Elevate Session'));
          if (verifyBtn) {
            verifyBtn.click();
            return { clickedVerify: true };
          }
          return { error: 'Verify & Elevate Session button not found' };
        })()
      `,
      returnByValue: true,
    });
    console.log('  MFA Submit result:', mfaSubmitRes.result?.value);
    await sleep(4000);

    // Now navigate to /admin or check if it already navigated
    console.log('[4.5/5] Navigating to http://localhost:4173/admin...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(3000);

    // Inspect current location and DOM
    console.log('[5/5] Inspecting state after MFA verification...');
    const postLoginState = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          return {
            url: window.location.href,
            pathname: window.location.pathname,
            title: document.title,
            bodyHeading: document.querySelector('h1')?.textContent,
            bodyTextPreview: document.body.innerText.substring(0, 600),
            hasPreloader: !!document.querySelector('.jklu-preloader, [class*="preloader"]'),
            adminConsoleHeading: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('Consolidated Administrative Governance Console')),
            accessDenied: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('Access Denied')),
            aal2Required: !!Array.from(document.querySelectorAll('h1, h2')).find(el => el.textContent && el.textContent.includes('AAL2 Elevation Required')),
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Post-login state:', postLoginState.result?.value);

    // Capture screenshot
    const screenshotRes = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    const screenshotPath = path.join(OUTPUT_DIR, 'admin-reproduce.png');
    fs.writeFileSync(screenshotPath, Buffer.from(screenshotRes.data, 'base64'));
    console.log(`  [CAPTURED] admin-reproduce.png -> ${screenshotPath}`);

  } catch (err) {
    console.error('Reproduction script error:', err);
  } finally {
    if (cdp) cdp.close();
    chromeProc.kill('SIGKILL');
  }
}

main();
