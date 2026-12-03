// All calls use relative URLs, so the app works on localhost and under the ts.net address alike.

async function json(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

const post = (path, body) =>
  json(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });

export const getBootstrap = () => json("api/bootstrap");
export const saveProgress = (patch) => post("api/progress", patch);
export const resetDemo = () => post("api/reset");
export const getProgress = () => json("api/progress");
export const getHealth = () => json("api/health");

// Sends one question and reads the answer as it streams back.
// The question travels in the request body, never in the URL.
export async function askHealth101(question, history, { onDelta, onDone, onError, signal }) {
  const res = await fetch("api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history }),
    signal, // closing the chat stops the answer
  });
  if (!res.ok || !res.body) {
    let message = null;
    try {
      message = (await res.json()).error;
    } catch {}
    return onError(message);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      const event = /^event: (.*)$/m.exec(block)?.[1];
      const data = /^data: (.*)$/m.exec(block)?.[1];
      if (!event || !data) continue;
      const payload = JSON.parse(data);
      if (event === "delta") onDelta(payload.text);
      else if (event === "done") {
        finished = true;
        onDone(payload);
      } else if (event === "error") {
        finished = true;
        onError(payload.message);
      }
    }
  }
  if (!finished) onError(null);
}
