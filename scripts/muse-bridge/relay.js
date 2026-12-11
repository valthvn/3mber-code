// Local relay: HTTP (OpenCode) -> TLS via Tor -> opencode.ai/zen/v1
// Node built-ins only. Listens on 127.0.0.1:8788 (zen) or 8789 (go).
// Short timeouts while connecting (SOCKS/TLS), but a LONG upstream idle
// timeout (600s default): a thinking model can stay silent for minutes
// before the first token.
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

const ts = () => new Date().toISOString();
function log(...args) { console.log(ts(), ...args); }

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
      else if (atyp === 0x03) { if (buf.length < 5) return; need = 4 + 1 + buf[4] + 2; }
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
  // The Agent callback must fire exactly once. A TLS socket can still emit
  // 'error' long after connect (pooled keep-alive socket reset by Tor), so
  // the handler stays attached but only forwards the first, pre-connect
  // failure to the Agent; later errors are pooled-socket noise, logged once.
  let settled = false;
  let loggedAfterConnect = false;
  const done = (err, sock) => {
    if (settled) return;
    settled = true;
    cb(err, sock);
  };
  socks5Connect(UPSTREAM, 443, (err, sock) => {
    if (err) return done(err);
    let t;
    try {
      t = tls.connect({ socket: sock, servername: UPSTREAM });
    } catch (e) {
      sock.destroy();
      return done(e);
    }
    t.setTimeout(SOCKS_TIMEOUT_MS, () => t.destroy(new Error('tls connect timeout')));
    t.on('error', (e) => {
      if (!settled) return done(e);
      if (!loggedAfterConnect) {
        loggedAfterConnect = true;
        log('[SOCK] upstream socket error after connect:', e.message);
      }
    });
    t.once('secureConnect', () => { t.setTimeout(0); done(null, t); });
  });
};

const server = http.createServer((req, res) => {
  const started = Date.now();
  const path = PREFIX + req.url;
  let proxyReq = null;
  let proxyResRef = null;
  let downstreamGone = false;

  const dropUpstream = () => {
    if (proxyResRef) proxyResRef.destroy();
    else if (proxyReq) proxyReq.destroy();
  };
  const noteDownstreamGone = (what, e) => {
    if (downstreamGone) return;
    downstreamGone = true;
    log(`[ERR] ${what} ${req.method} ${path} -> ${e && e.message ? e.message : e}`);
  };

  try {
    const headers = { ...req.headers, host: UPSTREAM };
    delete headers['proxy-connection'];
    proxyReq = http.request({ host: UPSTREAM, port: 443, path, method: req.method, headers, agent }, (proxyRes) => {
      proxyResRef = proxyRes;
      try {
        log(`[${proxyRes.statusCode}] ${req.method} ${path} (${Date.now() - started}ms to headers)`);
        if (downstreamGone || res.destroyed || res.writableEnded) { proxyRes.destroy(); return; }
        res.writeHead(proxyRes.statusCode, proxyRes.headers);
      } catch (e) {
        log(`[ERR] ${req.method} ${path} -> ${e.message}`);
        proxyRes.destroy();
        res.destroy();
        return;
      }
      // Upstream dying mid-stream (Tor circuit reset) must end the client
      // response instead of leaving it hanging: 'aborted'/'error' on the
      // response stream have no default handling, and pipe() only ends
      // the destination on a clean 'end'.
      proxyRes.on('error', (e) => { noteDownstreamGone('upstream response', e); res.destroy(); });
      proxyRes.on('aborted', () => { noteDownstreamGone('upstream response aborted', new Error('aborted')); res.destroy(); });
      proxyRes.pipe(res);
    });
  } catch (e) {
    log(`[ERR] ${req.method} ${path} -> ${e.message}`);
    if (!res.headersSent && !res.destroyed) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ type: 'error', error: { type: 'relay', message: e.message } }));
    } else {
      res.destroy();
    }
    return;
  }

  // Upstream socket idle too long (dead Tor circuit, stale pooled socket):
  // abort into a clean 502 instead of a request blocked forever. The
  // threshold is deliberately long: model thinking is silent.
  proxyReq.setTimeout(UPSTREAM_TIMEOUT_MS, () => {
    log(`[TIMEOUT] ${req.method} ${path} after ${UPSTREAM_TIMEOUT_MS}ms`);
    proxyReq.destroy(new Error('upstream timeout'));
  });
  proxyReq.on('error', (e) => {
    if (downstreamGone) return; // we destroyed it because the client left
    log(`[ERR] ${req.method} ${path} -> ${e.message}`);
    try {
      if (!res.headersSent && !res.destroyed && !res.writableEnded) {
        res.writeHead(502, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ type: 'error', error: { type: 'relay', message: e.message } }));
      } else {
        res.destroy();
      }
    } catch {
      res.destroy();
    }
  });
  // Client aborts are routine (cancelled turns, retried tool calls). Every
  // stream on this path gets an 'error' listener: an unhandled 'error'
  // event on req/res/proxyRes would kill the whole relay process, and
  // with it the port every other OpenCode serve is pointing at.
  req.on('error', (e) => { noteDownstreamGone('client request', e); dropUpstream(); });
  res.on('error', (e) => { noteDownstreamGone('client response', e); dropUpstream(); });
  res.on('close', () => {
    if (!res.writableEnded) { downstreamGone = true; dropUpstream(); }
  });
  req.pipe(proxyReq);
});

// A reset client socket must never surface as an unhandled error.
server.on('connection', (socket) => { socket.on('error', () => {}); });
server.on('clientError', (err, socket) => {
  log('[CLIENT]', err.code || err.message);
  socket.destroy();
});

// No global server timeout: streamed OpenCode responses can be long. Only
// the upstream idle timeout above bounds a request.
server.timeout = 0;
server.headersTimeout = 30000;

let attempts = 0;
function listen() {
  server.listen(LPORT, '127.0.0.1', () => {
    log(`[relay] http://127.0.0.1:${LPORT}  ->  https://${UPSTREAM}${PREFIX}  via Tor ${SHOST}:${SPORT}`);
  });
}
server.on('error', (e) => {
  // Classic wrapper race (two starts at once): let the other instance take
  // the port, then exit cleanly. The supervisor only respawns when the
  // port is actually closed, so this loser does not loop.
  if (e.code === 'EADDRINUSE' && attempts < 20) {
    attempts++;
    log(`[relay] port ${LPORT} busy, retry in 500ms (${attempts}/20)`);
    setTimeout(listen, 500);
  } else {
    console.error(ts(), e);
    process.exit(1);
  }
});

// Last resort: log and exit. The supervisor owns respawn with backoff, and
// a process that swallowed an exception may be wedged-but-listening (the
// ECONNREFUSED failure mode this guards against) -- fail fast instead.
process.on('uncaughtException', (e) => { console.error(ts(), '[FATAL] exiting for supervisor restart:', (e && e.stack) || e); process.exit(1); });
process.on('unhandledRejection', (e) => { console.error(ts(), '[FATAL] unhandled rejection, exiting for supervisor restart:', (e && e.stack) || e); process.exit(1); });

listen();
