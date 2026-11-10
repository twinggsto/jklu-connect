import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:4173';

async function main() {
  const alumniClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: alumniAuth } = await alumniClient.auth.signInWithPassword({
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
  });
  const alumniSessionJson = JSON.stringify(alumniAuth.session);

  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9224',
      '--disable-gpu',
      '--user-data-dir=' + path.resolve(process.cwd(), '.chrome-debug-profile'),
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await new Promise(r => setTimeout(r, 2000));

  try {
    const newTabRes = await fetch('http://localhost:9224/json/new?about:blank', { method: 'PUT' });
    const tabData = await newTabRes.json();
    const ws = new (globalThis as any).WebSocket(tabData['webSocketDebuggerUrl']);

    await new Promise(r => { ws.onopen = r; });

    let id = 1;
    const send = (method: string, params: any = {}) => {
      const msgId = id++;
      ws.send(JSON.stringify({ id: msgId, method, params }));
      return new Promise(res => {
        const handler = (ev: any) => {
          const data = JSON.parse(ev.data.toString());
          if (data.id === msgId) {
            ws.removeEventListener('message', handler);
            res(data.result);
          }
        };
        ws.addEventListener('message', handler);
      });
    };

    ws.addEventListener('message', (ev: any) => {
      const data = JSON.parse(ev.data.toString());
      if (data.method === 'Runtime.consoleAPICalled') {
        console.log('[BROWSER CONSOLE]', data.params.type, data.params.args?.map((a: any) => a.value || a.description));
      }
      if (data.method === 'Runtime.exceptionThrown') {
        console.error('[BROWSER EXCEPTION]', data.params.exceptionDetails?.text, data.params.exceptionDetails?.exception?.description);
      }
    });

    await send('Runtime.enable');
    await send('Page.enable');

    await send('Page.navigate', { url: `${BASE_URL}/login` });
    await new Promise(r => setTimeout(r, 1000));

    await send('Runtime.evaluate', {
      expression: `
        localStorage.setItem('sb-uyqjpvqsqvipjkajigvn-auth-token', ${JSON.stringify(alumniSessionJson)});
        localStorage.setItem('sb-127-auth-token', ${JSON.stringify(alumniSessionJson)});
      `,
    });

    await send('Page.navigate', { url: `${BASE_URL}/sessions` });
    await new Promise(r => setTimeout(r, 3000));

    const htmlRes: any = await send('Runtime.evaluate', {
      expression: `document.body.innerHTML`,
    });
    console.log('[PAGE HTML PREVIEW]', htmlRes?.result?.value?.substring(0, 500));

    const urlRes: any = await send('Runtime.evaluate', {
      expression: `window.location.href`,
    });
    console.log('[CURRENT URL]', urlRes?.result?.value);
  } finally {
    try { chromeProc.kill(); } catch {}
  }
}

main().catch(console.error);
