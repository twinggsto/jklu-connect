import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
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

async function run() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Verification of Route Denial & Role Security');
  console.log('================================================================');

  const port = 9336;
  const userDataDir = path.join(process.env.TEMP || 'C:\\Temp', `chrome_admin_security_${Date.now()}`);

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

    cdp.eventListeners.push((msg) => {
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params?.args?.map((a: any) => a.value || a.description || JSON.stringify(a)).join(' ');
        console.log('  [BROWSER CONSOLE]', text);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        console.log('  [BROWSER EXCEPTION]', msg.params?.exceptionDetails?.text, msg.params?.exceptionDetails?.exception?.description);
      } else if (msg.method === 'Network.responseReceived') {
        const status = msg.params?.response?.status;
        const url = msg.params?.response?.url;
        if (url.includes('/auth/v1/')) {
          console.log(`  [AUTH API HTTP ${status}]`, url);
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

    // TEST 1: Unauthenticated visitor accessing /admin -> Must redirect to /login
    console.log('\n[TEST 1] Unauthenticated user accessing /admin...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(2000);

    const test1Url = await cdp.send('Runtime.evaluate', {
      expression: 'window.location.pathname',
      returnByValue: true,
    });
    console.log('  Current path:', test1Url.result?.value);
    if (test1Url.result?.value !== '/login') {
      throw new Error(`TEST 1 FAILED: Expected redirect to /login, got ${test1Url.result?.value}`);
    }
    console.log('  PASSED: Unauthenticated visitor properly redirected to /login.');

    // TEST 2: Student accessing /admin -> Must receive 403 Access Denied
    console.log('\n[TEST 2] Student persona accessing /admin...');
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const studentBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Aarav Sharma'));
          if (studentBtn) studentBtn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `,
    });
    await sleep(2500);

    // Try navigating to /admin
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(2000);

    const test2Res = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const text = document.body.innerText;
          return {
            path: window.location.pathname,
            hasAccessDenied: text.includes('Access Denied (403)'),
            hasStudentRole: text.includes('STUDENT')
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Student /admin access check:', test2Res.result?.value);
    if (!test2Res.result?.value.hasAccessDenied || !test2Res.result?.value.hasStudentRole) {
      throw new Error(`TEST 2 FAILED: Student was not blocked with 403 Access Denied`);
    }
    console.log('  PASSED: Student correctly received 403 Access Denied on /admin.');

    // TEST 3: Alumni accessing /admin -> Must receive 403 Access Denied
    console.log('\n[TEST 3] Alumni persona accessing /admin...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const alumniBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Priya Sharma'));
          if (alumniBtn) alumniBtn.click();
          const form = document.querySelector('form');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        })()
      `,
    });
    await sleep(2500);

    // Try navigating to /admin
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(2000);

    const test3Res = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const text = document.body.innerText;
          return {
            path: window.location.pathname,
            hasAccessDenied: text.includes('Access Denied (403)'),
            hasAlumniRole: text.includes('ALUMNI')
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Alumni /admin access check:', test3Res.result?.value);
    if (!test3Res.result?.value.hasAccessDenied || !test3Res.result?.value.hasAlumniRole) {
      throw new Error(`TEST 3 FAILED: Alumni was not blocked with 403 Access Denied`);
    }
    console.log('  PASSED: Alumni correctly received 403 Access Denied on /admin.');

    // TEST 4: Admin without MFA -> Shows AAL2 elevation required
    console.log('\n[TEST 4] Admin without AAL2 elevation...');
    await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
    await sleep(1500);

    // Log in as admin, but DO NOT complete TOTP modal yet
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

    // Cancel / dismiss modal or navigate away to /admin directly while session is still AAL1
    await cdp.send('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(2000);

    const test4Res = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const text = document.body.innerText;
          return {
            path: window.location.pathname,
            hasAal2Required: text.includes('AAL2 Elevation Required'),
            hasTotpPrompt: text.includes('Enter Authenticator Code'),
            snippet: text.substring(0, 300)
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Admin AAL1 /admin access check:', test4Res.result?.value);
    if (!test4Res.result?.value.hasAal2Required) {
      throw new Error(`TEST 4 FAILED: Admin was not required to elevate to AAL2`);
    }
    console.log('  PASSED: Admin at AAL1 correctly prompted with AAL2 Elevation Required.');

    // TEST 5: Complete MFA -> Admin Dashboard renders fully
    console.log('\n[TEST 5] Elevating to AAL2 and opening Admin Console...');
    const clickModalRes = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Enter Authenticator Code'));
          if (btn) {
            btn.click();
            return { clicked: true, text: btn.textContent.trim() };
          }
          return { error: 'Enter Authenticator Code button not found' };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Enter Authenticator Code click:', clickModalRes.result?.value);
    await sleep(1500);

    const mfaElevateRes = await cdp.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `
        (async () => {
          const quickGenBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Quick-Generate Code'));
          if (!quickGenBtn) return { error: 'Quick-Generate Code button not found' };
          quickGenBtn.click();
          await new Promise(r => setTimeout(r, 1000));

          const input = document.querySelector('input[placeholder="000000"]');
          const codeVal = input ? input.value : null;

          const verifyBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Verify & Elevate Session'));
          if (!verifyBtn) return { error: 'Verify & Elevate Session button not found', codeVal };

          const isDisabled = verifyBtn.disabled;
          const btnText = verifyBtn.textContent;

          // Also let's check if form.requestSubmit is available
          const form = verifyBtn.closest('form');
          if (form) {
            form.requestSubmit(verifyBtn);
          } else {
            verifyBtn.click();
          }

          return { submitted: true, codeVal, isDisabled, btnText };
        })()
      `,
      returnByValue: true,
    });
    console.log('  MFA elevate eval result:', mfaElevateRes.result?.value);
    await sleep(6000);

    const modalError = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const errEl = document.querySelector('.bg-red-50, [class*="text-red"]');
          return errEl ? errEl.textContent : null;
        })()
      `,
      returnByValue: true,
    });
    console.log('  Modal error element text:', modalError.result?.value);

    const test5Res = await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          const text = document.body.innerText;
          return {
            url: window.location.href,
            hasHeading: text.includes('Consolidated Administrative Governance Console'),
            hasAal2Badge: text.includes('AAL2 Session Verified'),
            hasMetrics: text.includes('Total Enrolled Students') || text.includes('Registered Accounts'),
            snippet: text.substring(0, 300)
          };
        })()
      `,
      returnByValue: true,
    });
    console.log('  Admin AAL2 Console check:', test5Res.result?.value);
    if (!test5Res.result?.value.hasHeading || !test5Res.result?.value.hasAal2Badge) {
      throw new Error(`TEST 5 FAILED: Admin Console did not render after AAL2 elevation`);
    }
    console.log('  PASSED: Admin Console fully operational with AAL2 session verification.');

    console.log('\n================================================================');
    console.log('ALL 5 SECURITY & ROLE DENIAL ASSERTIONS PASSED PERFECTLY!');
    console.log('================================================================\n');

  } catch (err) {
    console.error('Security test failed:', err);
    process.exit(1);
  } finally {
    if (cdp) cdp.close();
    chromeProc.kill('SIGKILL');
  }
}

run();
