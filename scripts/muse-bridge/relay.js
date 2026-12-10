// Relais local: HTTP (OpenCode) -> TLS via Tor -> opencode.ai/zen/v1
// Node built-ins uniquement. Ecoute 127.0.0.1:8788 (zen) ou 8789 (go).
// Robustesse apres reboot/idle: timeouts courts sur la phase de connexion
// (socks/TLS), mais timeout d'inactivite upstream LONG (600s): un modele en
// reflexion peut rester silencieux plusieurs minutes avant le 1er token.
const http = require('http');
const tls = require('tls');
const net = require('net');

const SHOST = '127.0.0.1';
const SPORT = parseInt(process.env.TOR_PORT || '9050', 10);
const UPSTREAM = process.env.UPSTREAM_HOST || 'opencode.ai';
const PREFIX = process.env.UPSTREAM_PREFIX || '/zen/v1';
const LPORT = parseInt(process.env.LISTEN_PORT || '8788', 10);
const UPSTREAM_TIMEOUT_MS = parseInt(process.env.UPSTREAM_TIMEOUT_MS || '600000', 10);
const SOCKS_TIMEOUT_MS = 20000;

function socks5Connect(destHost, destPort, cb) {
  let done = false;
  const finish = (err, sock, extra) => {
    if (done) return;
    done = true;
    cb(err, sock, extra);
  };
  const s = net.connect(SPORT, SHOST, () => s.write(Buffer.from([0x05, 0x01, 0x00])));
  s.setTimeout(SOCKS_TIMEOUT_MS, () => {
    s.destroy();
    finish(new Error('socks connect timeout'));
  });
  let buf = Buffer.alloc(0), stage = 0;
  const onData = (d) => {
    buf = Buffer.concat([buf, d]);
    if (stage === 0) {
      if (buf.length < 2) return;
      if (buf[1] !== 0x00) { s.destroy(); return finish(new Error('socks auth')); }
      buf = buf.slice(2); stage = 1;
      const h = Buffer.from(destHost, 'utf8');
      const p = Buffer.alloc(2); p.writeUInt16BE(destPort);
      s.write(Buffer.concat([Buffer.from([0x05, 0x01, 0x00, 0x03, h.length]), h, p]));
    }
    if (stage === 1) {
      if (buf.length < 4) return;
      const rep = buf[1], atyp = buf[3];
      let need;
      if (atyp === 0x01) need = 10;
      else if (atyp === 0x03) need = 4 + 1 + buf[4] + 2;
      else need = 4 + 16 + 2;
      if (buf.length < need) return;
      s.removeListener('data', onData);
      s.setTimeout(0);
      if (rep !== 0x00) { s.destroy(); return finish(new Error('socks rep=' + rep)); }
      finish(null, s, buf.slice(need));
    }
  };
  s.on('data', onData);
  s.on('error', (e) => { s.removeListener('data', onData); finish(e); });
}

const agent = new http.Agent({ keepAlive: true, timeout: UPSTREAM_TIMEOUT_MS, maxSockets: 32 });
agent.createConnection = (opts, cb) => {
  socks5Connect(UPSTREAM, 443, (err, sock) => {
    if (err) return cb(err);
    const t = tls.connect({ socket: sock, servername: UPSTREAM });
    t.setTimeout(SOCKS_TIMEOUT_MS, () => t.destroy(new Error('tls connect timeout')));
    t.once('secureConnect', () => { t.setTimeout(0); cb(null, t); });
    t.once('error', (e) => cb(e));
  });
};

const server = http.createServer((req, res) => {
  const started = Date.now();
  const path = PREFIX + req.url;
  const headers = { ...req.headers, host: UPSTREAM };
  delete headers['proxy-connection'];
  const proxyReq = http.request({ host: UPSTREAM, port: 443, path, method: req.method, headers, agent }, (proxyRes) => {
    console.log(`[${res.statusCode || ''}<-${proxyRes.statusCode}] ${req.method} ${path} (${Date.now()-started}ms)`);
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });
  // Socket upstream inactif trop longtemps (circuit Tor mort, socket poolé
  // perimé) : abort -> 502 propre au lieu d'une requete bloquee a vie.
  // Seuil volontairement long: la reflexion du modele est silencieuse.
  proxyReq.setTimeout(UPSTREAM_TIMEOUT_MS, () => {
    console.log(`[TIMEOUT] ${req.method} ${path} apres ${UPSTREAM_TIMEOUT_MS}ms`);
    proxyReq.destroy(new Error('upstream timeout'));
  });
  proxyReq.on('error', (e) => {
    console.log(`[ERR] ${req.method} ${path} -> ${e.message}`);
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ type: 'error', error: { type: 'relay', message: e.message } }));
    } else {
      res.destroy();
    }
  });
  req.pipe(proxyReq);
});

// Pas de timeout global cote serveur: les reponses streamees d'OpenCode
// peuvent etre longues. Seul le timeout d'inactivite upstream ci-dessus borne.
server.timeout = 0;
server.headersTimeout = 30000;

let attempts = 0;
function listen() {
  server.listen(LPORT, '127.0.0.1', () => {
    console.log(`[relay] http://127.0.0.1:${LPORT}  ->  https://${UPSTREAM}${PREFIX}  via Tor ${SHOST}:${SPORT}`);
  });
}
server.on('error', (e) => {
  // Course classique des wrappers (deux demarrages simultanes) : laisser
  // l'autre instance prendre le port, puis abandonner proprement.
  if (e.code === 'EADDRINUSE' && attempts < 20) {
    attempts++;
    console.log(`[relay] port ${LPORT} occupe, nouvel essai dans 500ms (${attempts}/20)`);
    setTimeout(listen, 500);
  } else {
    console.error(e);
    process.exit(1);
  }
});
listen();
