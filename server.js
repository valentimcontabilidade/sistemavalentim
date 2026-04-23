const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = 3001;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.ico':  'image/x-icon',
};

http.createServer((req, res) => {
  let p = req.url.split('?')[0];
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(__dirname, p), (err, data) => {
    if (err) {
      fs.readFile(path.join(__dirname, 'index.html'), (e, html) => {
        res.writeHead(e ? 404 : 200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(e ? 'Not found' : html);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/plain' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`🚀 http://localhost:${PORT}`));