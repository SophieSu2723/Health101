# Health101

A school-specific "Health Insurance 101" for new international students. This branch
(`jovian/canvas-demo`) adds the live demo app: onboarding module, plan card and a plan-aware
Q&A, embedded in a Canvas course. Sophie's phone prototype is unchanged in `health101-web-demo/`.

## Embed address and spike results (M0, Dec 2, 2026)

- **Address to embed in Canvas:** see `LOCAL.md` in this folder on the demo laptop. It is a
  Tailscale Serve address on HTTPS port 8443 that only Jovian's own devices can open, so it is
  kept out of git. Port 443 on the same machine belongs to another app and must not be changed.
- **Embed result on the Mac (Dec 2):** both methods work, the External URL module item and the
  Page iframe. The test page rendered inside Canvas Lite, streaming was not buffered, and local
  storage was available inside the frame.
- **Agent SDK with the Claude plan login:** works. `@anthropic-ai/claude-agent-sdk` 0.3.334,
  no API key in the environment, `apiKeySource=none`, tools and MCP servers off.

  | Model | Cold start, first token | Pre-warmed, first token |
  |---|---|---|
  | Sonnet 5.5 | 1.8 s | 1.0 s |
  | Haiku 5.5 | 2.5 s | 1.6 s |
  | Fable 5.2 (plan default) | 3.8 s | 1.7 s |

  One run each on Dec 2, with both data files in the prompt (about 8,200 tokens). Target was under 4 s.
- **Streaming through Tailscale Serve:** not buffered. Five events sent one second apart arrived
  one second apart over the `ts.net` address.

## Run the spikes

```
npm install
npm run spike:sdk                       # one question, streamed, with timings
node spikes/sdk-stream.mjs --mode warm --model sonnet
npm run spike:page                      # test page on http://127.0.0.1:5180/
tailscale serve --bg --https=8443 http://127.0.0.1:5180
```

Never use `tailscale funnel` for this app. The Q&A runs on a personal Claude plan and must stay
reachable only from Jovian's devices.

If the Q&A reports an auth error: run `claude auth status` in a terminal, sign in again with
`claude` if it says logged out, and make sure `ANTHROPIC_API_KEY` is not set.
