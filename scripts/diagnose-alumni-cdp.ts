import { spawn } from 'child_process';
import * as http from 'http';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = err => reject(err);
      this.ws.onmessage = event => {
        const msg = JSON.parse(event.data.toString());
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id)!;
          this.pending.delete(msg.id);
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        }
      };
    });
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = this.messageId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function getWsUrl(port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/json`, res => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        const list = JSON.parse(data);
        const page = list.find((item: any) => item.type === 'page');
        if (page && page.webSocketDebuggerUrl) {
          resolve(page.webSocketDebuggerUrl);
        } else {
          reject(new Error('No page target found'));
        }
      });
    }).on('error', reject);
  });
}

async function main() {
  const cdpPort = 9223;
  const chromeProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${cdpPort}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1440,900',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const wsUrl = await getWsUrl(cdpPort);
  const cdp = new CdpConnection(wsUrl);
  await cdp.connect();

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');

  const requests: { url: string; method: string }[] = [];
  const consoleMsgs: string[] = [];

  cdp.send('Console.enable');

  const evaluate = async (expr: string) => {
    const res = await cdp.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    return res?.result?.value;
  };

  console.log('1. Navigating to login...');
  await cdp.send('Page.navigate', { url: `${BASE_URL}/login` });
  await new Promise(r => setTimeout(r, 1500));

  console.log('2. Entering alumni credentials...');
  await evaluate(`
    (() => {
      const emailInput = document.querySelector('input[type="email"]');
      const passInput = document.querySelector('input[type="password"]');
      const submitBtn = document.querySelector('button[type="submit"]');
      if (emailInput) {
        emailInput.value = 'alumni.demo@jklu.edu.in';
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (passInput) {
        passInput.value = 'AlumniDemo123!';
        passInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (submitBtn) submitBtn.click();
    })()
  `);

  await new Promise(r => setTimeout(r, 2500));
  const currentUrl = await evaluate('window.location.href');
  console.log('Current URL after login:', currentUrl);

  console.log('3. Navigating to /sessions...');
  await cdp.send('Page.navigate', { url: `${BASE_URL}/sessions` });
  await new Promise(r => setTimeout(r, 1000));

  // Check state on /sessions over 5 seconds
  for (let i = 1; i <= 5; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const state = await evaluate(`
      (() => {
        const syncText = Array.from(document.querySelectorAll('*')).find(el => el.textContent && el.textContent.includes('Synchronizing mentorship'));
        const tabs = Array.from(document.querySelectorAll('button')).map(b => b.textContent?.trim()).filter(Boolean);
        const cardHeaders = Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(h => h.textContent?.trim());
        return {
          syncTextVisible: !!syncText,
          syncText: syncText ? syncText.textContent?.trim() : null,
          tabs: tabs.slice(0, 8),
          headers: cardHeaders.slice(0, 8)
        };
      })()
    `);
    console.log(`Second ${i} on /sessions:`, state);
  }

  cdp.close();
  chromeProc.kill();
}

main().catch(console.error);
