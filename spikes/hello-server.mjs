// M0 spike B: a one-line test page for the Canvas embed, plus a streaming check.
//
//   node spikes/hello-server.mjs            listens on 127.0.0.1:5180
//   tailscale serve --bg --https=8443 http://127.0.0.1:5180
//
// Bound to 127.0.0.1 only. The page is reachable from other devices solely through
// Tailscale Serve (tailnet only). Never use Tailscale Funnel for this.

import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 5180);

// Framing rules from docs/CANVAS_EMBED.md: no X-Frame-Options, and a CSP that lets Canvas frame us.
const FRAME_HEADERS = {
  "Content-Security-Policy":
    "frame-ancestors 'self' https://canvas.instructure.com https://*.instructure.com",
};

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Health101 embed test</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:24px;color:#212e38}h1{color:#134f91;margin:0 0 8px}
code{background:#f0f2f5;padding:2px 6px;border-radius:4px}li{margin:4px 0}</style></head>
<body>
<h1>Health101 embed test: it works</h1>
<ul>
  <li>Served from <code id="host"></code></li>
  <li>Inside a frame: <code id="framed"></code></li>
  <li>Streaming check (should count 1 to 5, one per second): <code id="sse">waiting</code></li>
  <li>Local storage: <code id="ls"></code></li>
</ul>
<script>
host.textContent = location.origin;
framed.textContent = window.self !== window.top ? "yes" : "no (opened directly)";
try { localStorage.setItem("h101-test", "1"); ls.textContent = "available"; } catch (e) { ls.textContent = "blocked: " + e.name; }
const t0 = performance.now(); const seen = [];
const es = new EventSource("sse");
es.onmessage = (e) => { seen.push(e.data + " at " + ((performance.now() - t0) / 1000).toFixed(1) + "s"); sse.textContent = seen.join(", "); if (e.data === "5") es.close(); };
es.onerror = () => { if (seen.length < 5) sse.textContent = (seen.join(", ") || "no events") + " (stream error)"; es.close(); };
</script>
</body></html>`;

createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  if (path === "/sse") {
    res.writeHead(200, {
      ...FRAME_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    let n = 0;
    const tick = () => {
      n += 1;
      res.write(`data: ${n}\n\n`);
      if (n >= 5) return res.end();
      timer = setTimeout(tick, 1000);
    };
    let timer = setTimeout(tick, 0);
    req.on("close", () => clearTimeout(timer));
    return;
  }
  if (path === "/") {
    res.writeHead(200, { ...FRAME_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(page);
  }
  res.writeHead(404, { ...FRAME_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Health101 embed test page on http://127.0.0.1:${PORT}/`);
});
