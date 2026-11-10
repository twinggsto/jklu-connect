import { spawn } from 'child_process';
import * as fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--remote-debugging-port=9272',
  '--headless=new',
  '--user-data-dir=C:\\Temp\\test_logo_side',
  'about:blank',
]);

setTimeout(async () => {
  const res = await fetch('http://127.0.0.1:9272/json');
  const tabs = (await res.json()) as any;
  const ws = new WebSocket(tabs[0].webSocketDebuggerUrl);

  ws.onopen = () => {
    const b64 = (f: string) =>
      'data:image/png;base64,' +
      fs.readFileSync('C:/Users/techs/.gemini/antigravity/scratch/Alumini/' + f).toString('base64');

    const html = `
      <!DOCTYPE html>
      <html>
      <body style="font-family:sans-serif; padding:20px; background:#f4f4f5;">
        <h2>Logo Options Side-by-Side</h2>
        <div style="display:flex; gap:20px; margin-bottom:20px;">
          <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ddd;">
            <h4>jklu-emblem.png (light bg)</h4>
            <img src="${b64('jklu-emblem.png')}" style="height:60px;" />
          </div>
          <div style="background:#18181b; padding:15px; border-radius:8px; color:white;">
            <h4>jklu-emblem.png (dark bg)</h4>
            <img src="${b64('jklu-emblem.png')}" style="height:60px;" />
          </div>
          <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ddd;">
            <h4>jklu-crest.png</h4>
            <img src="${b64('jklu-crest.png')}" style="height:60px;" />
          </div>
          <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ddd;">
            <h4>jklu-logo-dark.png</h4>
            <img src="${b64('jklu-logo-dark.png')}" style="height:60px;" />
          </div>
        </div>
      </body>
      </html>
    `;

    ws.send(JSON.stringify({ id: 1, method: 'Page.navigate', params: { url: 'data:text/html,' + encodeURIComponent(html) } }));
    setTimeout(() => {
      ws.send(JSON.stringify({ id: 2, method: 'Page.captureScreenshot' }));
    }, 1000);
  };

  ws.onmessage = (m: any) => {
    const d = JSON.parse(m.data.toString());
    if (d.id === 2 && d.result?.data) {
      fs.writeFileSync(
        'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed/screenshots/logo-options-preview.png',
        Buffer.from(d.result.data, 'base64')
      );
      console.log('Saved logo options preview to screenshots/logo-options-preview.png');
      chrome.kill();
      process.exit(0);
    }
  };
}, 1000);
