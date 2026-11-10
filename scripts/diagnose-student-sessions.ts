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
  const cdpPort = 9225;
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

  console.log('2. Clicking STUDENT demo persona button...');
  await evaluate(`
    (() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const studentBtn = btns.find(b => b.textContent && b.textContent.includes('STUDENT'));
      if (studentBtn) studentBtn.click();
    })()
  `);

  await new Promise(r => setTimeout(r, 2500));
  const currentUrl = await evaluate('window.location.href');
  console.log('Current URL after student demo click:', currentUrl);

  const dashInfo = await evaluate(`
    (() => {
      const h1 = document.querySelector('h1')?.textContent;
      const cards = Array.from(document.querySelectorAll('.font-mono')).map(c => c.textContent?.trim());
      return { h1, cards };
    })()
  `);
  console.log('Student Dashboard Info:', dashInfo);

  console.log('3. Navigating to /sessions...');
  await evaluate(`window.location.href = '/sessions'`);
  await new Promise(r => setTimeout(r, 1500));

  const sessInfo = await evaluate(`
    (() => {
      const syncText = Array.from(document.querySelectorAll('*')).find(el => el.textContent && el.textContent.includes('Synchronizing'));
      const tabs = Array.from(document.querySelectorAll('button')).map(b => b.textContent?.trim()).filter(Boolean);
      return {
        syncText: syncText ? syncText.textContent?.trim() : null,
        tabs: tabs.slice(0, 8),
      };
    })()
  `);
  console.log('Student /sessions Info:', sessInfo);

  cdp.close();
  chromeProc.kill();
}

main().catch(console.error);
