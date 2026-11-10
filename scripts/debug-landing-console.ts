import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  const cdpPort = 9231;
  const proc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${cdpPort}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1200));

  const wsUrl = await new Promise<string>((resolve, reject) => {
    http.get(`http://127.0.0.1:${cdpPort}/json`, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)[0].webSocketDebuggerUrl));
    }).on('error', reject);
  });

  const ws = new (globalThis as any).WebSocket(wsUrl);
  await new Promise<void>(res => ws.onopen = () => res());

  ws.onmessage = (evt: any) => {
    const msg = JSON.parse(evt.data.toString());
    if (msg.method === 'Runtime.consoleAPICalled') {
      console.log('CONSOLE:', msg.params.type, msg.params.args.map((a: any) => a.value || a.description));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      console.log('EXCEPTION:', msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    }
    if (msg.method === 'Network.responseReceived') {
      const resp = msg.params.response;
      if (resp.status >= 400) {
        console.log('HTTP ERROR:', resp.status, resp.url);
      }
    }
  };

  const send = (method: string, params: any = {}) => {
    ws.send(JSON.stringify({ id: Date.now() + Math.random(), method, params }));
  };

  send('Page.enable');
  send('Runtime.enable');
  send('Network.enable');

  console.log('Navigating to http://localhost:4173/ ...');
  send('Page.navigate', { url: 'http://localhost:4173/' });

  await new Promise(r => setTimeout(r, 4000));

  send('Runtime.evaluate', {
    expression: 'document.body.innerHTML',
    returnByValue: true
  });

  await new Promise(r => setTimeout(r, 1000));
  ws.close();
  proc.kill();
  process.exit(0);
}

main().catch(console.error);
