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
