// reçoit des images en dataURL (POST /nom.jpg) et les écrit dans le dossier donné
import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
const dir = process.argv[2];
createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*');
  if (q.method !== 'POST') { r.end('ok'); return; }
  let b = ''; q.on('data', (c) => b += c); q.on('end', () => {
    const name = decodeURIComponent(q.url.slice(1)).replace(/[^\w.\-]/g, '_');
    const data = b.startsWith('data:') ? Buffer.from(b.split(',')[1], 'base64') : Buffer.from(b);
    writeFileSync(dir + '/' + name, data); r.end('ok'); console.log('écrit', name, data.length);
  });
}).listen(5372, '127.0.0.1');
