import fs from 'fs';
import http from 'http';
import https from 'https';

import {
  HTTPS_PORT,
  TLS_HAS_PFX,
  PFX_PATH,
  PFX_PASSPHRASE
} from '../config.js';

export function startHttpOrHttpsServer(app) {
  if (!TLS_HAS_PFX) {
    http.createServer(app).listen(HTTPS_PORT, () => {
      console.warn(`[TLS] certs/server.pfx not found. Falling back to HTTP on http://localhost:${HTTPS_PORT}`);
    });
    return;
  }

  const tlsOptions = {
    pfx: fs.readFileSync(PFX_PATH),
    passphrase: PFX_PASSPHRASE
  };

  https.createServer(tlsOptions, app).listen(HTTPS_PORT, () => {
    console.log(`HTTPS server running on https://localhost:${HTTPS_PORT}`);
  });
}
