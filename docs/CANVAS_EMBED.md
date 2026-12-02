# Canvas embed: approach and first spike

### Decision
- **Use a free Canvas course (Canvas Lite, formerly Free-for-Teacher) with Health101 embedded as a frame.** No LTI.
- **Why not real LTI 1.3:** registering an LTI 1.3 developer key needs a Canvas admin account. Cornell's Canvas would need IT approval, and Free-for-Teacher accounts have no admin side. Self-hosting open-source Canvas would work but costs days for something viewers cannot see.
- **What to say in the pitch:** the demo shows the student experience. In production the school's Canvas admin installs Health101 as an LTI 1.3 tool, which adds single sign-on and completion passback.

### Who does what
- **Jovian:** created the free Canvas Lite account (done).
- **Planning session (Claude in the browser):** builds the course, modules and the embedded item.
- **Claude Code (you):** makes the app embeddable and tells Jovian the exact URL to embed.

### Two ways to embed (test both in the spike, keep whichever behaves)
- **External URL module item**
  - Modules, add item, External URL, paste the app URL, leave "Load in a new tab" unchecked.
  - Canvas shows the page inside its own layout with the course navigation around it. This looks most like a real tool launch.
  - Canvas has historically refused to frame plain `http` URLs and opened them in a new tab instead. Expect to need `https`.
- **Iframe in a Canvas Page**
  - Pages, new page, HTML editor, add an `iframe` with the app URL, a fixed height (about 800px) and `width="100%"`.
  - Add that page to the module. More control over size, slightly less "native" looking.

### How the page reaches the app (decided Dec 2)
- **Two machines.** The app and Claude Code run on this Windows laptop. Jovian presents from his Mac. The two are already on the same Tailscale network (tailnet).
- **Chosen approach: Tailscale Serve.** Expose the local app to the tailnet over HTTPS and embed that address in Canvas.
  - Typical form: `tailscale serve --bg PORT`, which publishes `https://<this-machine>.<tailnet-name>.ts.net/` to Jovian's own devices only. Check the current Tailscale docs for the exact command and flags.
  - Needs MagicDNS and HTTPS certificates enabled for the tailnet (admin console, DNS settings). Ask Jovian to switch them on if `serve` reports they are off.
  - **Do not use Tailscale Funnel.** Funnel makes the address public. The AI backend runs on Jovian's personal Claude plan and must stay reachable only from his devices.
  - Why this beats a public tunnel: the address is the same every run, so the Canvas item never needs updating, and nothing is exposed to the internet.
- **What the app must tolerate**
  - It is reached under the `ts.net` host name, not `localhost`. Do not hard-code `localhost` in API calls from the front end; use relative URLs.
  - If the dev server rejects unknown host names (Vite does this by default), allow the `ts.net` host.
  - Streaming (server-sent events) must work through the Serve proxy. Test it, since a buffered stream would make the Q&A look frozen.
- **Fallbacks, in order, if Serve cannot be made to work**
  1. Plain tailnet address over `http` (for example `http://<tailscale-ip>:PORT`) in a Page iframe. Likely blocked as mixed content, but quick to try.
  2. A public HTTPS quick tunnel, with a random path token the app requires, running only during the demo.
- **Live pitch checklist** (write this into `README.md`)
  - This laptop stays awake and online: sleep and lid-close sleep turned off, charger in.
  - App and `tailscale serve` started before Jovian leaves it. One command or script should start both.
  - The Mac is on the room's wifi or a phone hotspot, with Tailscale connected.
  - A screen recording of a clean run exists as the backup.

### App requirements for framing
- No `X-Frame-Options` header.
- `Content-Security-Policy: frame-ancestors 'self' https://canvas.instructure.com https://*.instructure.com`
- No reliance on cookies. Keep demo state in the URL, in local storage, or on the server keyed by a demo student id in config.
- Layout fits a frame about 1000px wide and 800px tall without a second scrollbar. The chat input must stay visible.
- Links that leave the app (plan PDFs, maps) open in a new tab with `target="_blank"` and `rel="noopener"`.

### First spike (do this before building UI)
1. Serve a one-line HTML page on a local port and publish it with Tailscale Serve.
2. Give Jovian the `https://...ts.net/` address. He, or the planning session, adds it to the Canvas course both ways: as an External URL item and as a Page iframe.
3. Jovian opens the course on his Mac. Record which of the two render, in which browser, and any prompt the browser shows.
4. Write the result and the final address at the top of `README.md` so the planning session knows what to embed.

### Canvas account (set up Dec 2)
- Instructure has replaced Free-for-Teacher with **Canvas Lite**. Jovian's account is at `https://canvaslite.instructure.com`.
- The course **Cornell Tech Pre-Arrival Checklist (Demo)** already exists there, unpublished.
- Everything in this file about embedding was written for Free-for-Teacher and is expected, not confirmed, to hold for Canvas Lite. The spike settles it.

### Completion and the "course hold" story
- Canvas module requirements can mark an item complete when the student views it. That is enough to show a checkmark in the module list for the demo.
- Real completion (module finished, quiz passed) lives in the Health101 app and shows in the staff view. Do not try to write it back to Canvas.

### Facts behind this page
- Admin-only developer keys and the Free-for-Teacher limitation: Instructure community answers, checked Dec 1, 2026.
- External URL and Page iframe behaviour on free accounts, and browser handling of localhost frames, were **not** verified by the planning session. That is what the spike is for.
