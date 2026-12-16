import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'newtab.html'));
});

app.use(express.static(__dirname, {
  index: 'newtab.html',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.mjs')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    } else if (filePath.endsWith('.wasm')) {
      res.setHeader('Content-Type', 'application/wasm');
    }
  },
}));

app.listen(PORT, HOST, () => {
  console.log(`BetterTab running at http://${HOST}:${PORT}`);
});
