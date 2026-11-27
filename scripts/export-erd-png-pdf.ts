import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SVG_PATH = path.resolve('docs/erd/JKLU-Connect-Chen-ERD.svg');
const PNG_PATH = path.resolve('docs/erd/JKLU-Connect-Chen-ERD.png');
const PDF_PATH = path.resolve('docs/erd/JKLU-Connect-Chen-ERD.pdf');
const ARTIFACT_DIR = 'C:/Users/techs/.gemini/antigravity/brain/3ed3be26-7c18-41a5-be31-37fdbbc595ed';

interface CdpMessage {
  id: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

class CdpConnection {
  private ws: WebSocket;
  private messageId = 1;
  private pending = new Map<number, { resolve: (val: unknown) => void; reject: (err: unknown) => void }>();

  constructor(wsUrl: string) {
    this.ws = new (globalThis as unknown as { WebSocket: new (url: string) => WebSocket }).WebSocket(wsUrl);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data.toString()) as CdpMessage;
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

  async send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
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

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runExport() {
  console.log('Reading SVG file...');
  const svgContent = fs.readFileSync(SVG_PATH, 'utf8');

  // Create an HTML wrapper for perfect rendering
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>JKLU CONNECT ERD</title>
  <style>
    body, html {
      margin: 0;
      padding: 0;
      background: #FAFAFA;
      width: 2800px;
      height: 1950px;
      overflow: hidden;
    }
    svg {
      display: block;
      width: 2800px;
      height: 1950px;
    }
  </style>
</head>
<body>
${svgContent}
</body>
</html>`;

  const htmlPath = path.resolve('docs/erd/preview.html');
  fs.writeFileSync(htmlPath, htmlContent);

  const tempProfileDir = path.resolve(process.cwd(), '.chrome-erd-profile');
  if (fs.existsSync(tempProfileDir)) {
    try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
  }

  console.log('Launching headless Chrome on port 9224...');
  const chromeProc: ChildProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=9224',
      '--disable-gpu',
      `--user-data-dir=${tempProfileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const newTabRes = await fetch('http://localhost:9224/json/new?about:blank', { method: 'PUT' });
    const tabData = await newTabRes.json();
    const cdp = new CdpConnection(tabData['webSocketDebuggerUrl']);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 2800,
      height: 1950,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
    console.log(`Navigating to ${fileUrl}...`);
    await cdp.send('Page.navigate', { url: fileUrl });
    await sleep(2000);

    // Capture PNG
    console.log('Capturing high-resolution PNG screenshot...');
    const shotRes = (await cdp.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 2800, height: 1950, scale: 1 },
    })) as { data: string };

    fs.writeFileSync(PNG_PATH, Buffer.from(shotRes.data, 'base64'));
    console.log(`Saved PNG: ${PNG_PATH} (${(fs.statSync(PNG_PATH).size / 1024).toFixed(1)} KB)`);

    // Capture PDF
    console.log('Rendering printable PDF...');
    const pdfRes = (await cdp.send('Page.printToPDF', {
      landscape: true,
      paperWidth: 29.17, // 2800px at 96 DPI
      paperHeight: 20.31, // 1950px at 96 DPI
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      printBackground: true,
      preferCSSPageSize: true,
    })) as { data: string };

    fs.writeFileSync(PDF_PATH, Buffer.from(pdfRes.data, 'base64'));
    console.log(`Saved PDF: ${PDF_PATH} (${(fs.statSync(PDF_PATH).size / 1024).toFixed(1)} KB)`);

    // Also mirror into brain artifacts directory
    const artifactPng = path.join(ARTIFACT_DIR, 'JKLU-Connect-Chen-ERD.png');
    const artifactPdf = path.join(ARTIFACT_DIR, 'JKLU-Connect-Chen-ERD.pdf');
    fs.copyFileSync(PNG_PATH, artifactPng);
    fs.copyFileSync(PDF_PATH, artifactPdf);
    console.log(`Mirrored PNG and PDF to brain artifacts directory.`);

    cdp.close();
  } finally {
    try { chromeProc.kill(); } catch {}
    if (fs.existsSync(htmlPath)) {
      try { fs.unlinkSync(htmlPath); } catch {}
    }
    if (fs.existsSync(tempProfileDir)) {
      try { fs.rmSync(tempProfileDir, { recursive: true, force: true }); } catch {}
    }
  }

  console.log('PNG and PDF exports completed successfully!');
}

runExport().catch(err => {
  console.error('Export failed:', err);
  process.exit(1);
});
