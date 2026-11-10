import * as fs from 'fs';
import * as path from 'path';

const distDir = path.resolve('dist');
const notFoundPath = path.join(distDir, '404.html');

// In Cloudflare Pages, single-page application (SPA) mode serves index.html with HTTP 200
// when 404.html is absent. Having a 404.html causes Cloudflare to return HTTP 404 status.
if (fs.existsSync(notFoundPath)) {
  fs.unlinkSync(notFoundPath);
  console.log('[POST-BUILD] Cleaned up dist/404.html for native Cloudflare Pages 200 OK SPA routing.');
} else {
  console.log('[POST-BUILD] dist/ ready for native Cloudflare Pages 200 OK SPA routing.');
}

