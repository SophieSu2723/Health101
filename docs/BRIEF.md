# Health101 demo: build brief (2026-12-01)

Purpose: everything needed to build the Health101 demo end to end by Friday Dec 4, 2026. Written by the planning session from the team's project notes, pitch deck and public Cornell plan documents.

### Goal
- **One sentence:** a student opens a Canvas orientation course, clicks the Health101 task, completes a short scenario module, sees their plan card, and asks the plan-aware Q&A a cost question that gets a specific, sourced answer.
- **Audience:** a **live pitch**. Jovian drives it himself from his Mac while the app runs on this Windows laptop, reached over his Tailscale network (see `CANVAS_EMBED.md`). Viewers watch his screen. Nobody else logs in.
- **What a live pitch changes:** reliability beats features. Fast first response in the Q&A, no dead ends in the click path, and a one-command start matter more than any P1 item.
- **What it has to prove:** the pitch deck's four mockup claims are real enough to click:
  1. Mandatory Canvas course task
  2. 90-second multilingual video and flip cards
  3. 24/7 plan-aware chat and nudges
  4. International student office completion tracking

### Demo script (the path that must work)
1. Canvas course "Cornell Tech Pre-Arrival Checklist (Demo)" shows a module list. One item is **Health101: Your Health Plan in 10 Minutes**.
2. Clicking it loads the Health101 app inside the Canvas page.
3. **Welcome screen:** greets the demo student by name, shows the school and plan year, language switch, and a Start button.
4. **Scenario module:** "It is Saturday night and you have a fever." Flip cards walk through the options, then a 3-question quiz with instant feedback.
5. **Plan card:** copays for the common visits, the deductible, the nearest urgent care and emergency room, and the phone numbers to call.
6. **Ask Health101:** Jovian types "How much is an ambulance?" and "I twisted my ankle, where should I go and what will it cost?" The answers stream in with exact numbers, a place, a phone number, and a source line.
7. **Staff view** (separate route, opened in a second tab): completion count and the top questions students asked.

### Scope
- **P0, must work by Friday**
  - App embeddable in Canvas (see `CANVAS_EMBED.md`)
  - Welcome, scenario module (flip cards and quiz), plan card
  - Plan-aware Q&A through the Agent SDK, streaming, grounded only on `data/`
  - Completion state for the demo student (local storage or a local file is fine)
- **P1, if time allows**
  - Staff view: completion table with seeded fake students plus the real demo student, and a "top questions" list fed by the Q&A log
  - Language switch for the module and plan card: English, Simplified Chinese, Hindi. Q&A answers in the language of the question.
  - A video slot on the first card. Use a placeholder player with a poster frame unless Jovian supplies a clip.
- **P2, only as static UI**
  - Calendar nudges (waiver deadline, flu season, OPT transition): a "Coming up" strip with two example nudges, no scheduling logic.
- **Out of scope**
  - Real LTI 1.3 launch, grade passback, or any Canvas API call
  - Accounts, auth, a database, deployment
  - More than one school or more than one module
  - Mobile app. A narrow responsive layout is enough to show the phone view.

### Screens

> **Changed on Dec 3, 2026 at Jovian's direction.** The list below is the original brief. The app is now an online course sized for the 800px Canvas page iframe: an overview, three lessons (plan facts, places, then scenarios), a quiz about the student's own plan, the plan card, and a help chat that opens from an "Ask Health101" button after the quiz. A mobile app demo is at `/app`. Places are shown on an in-app map with travel times from campus (lessons, plan card, and under chat answers). The content file is `content/course-cornell-tech-shp-2026-27.json`. `README.md` has the current demo path.

- **Welcome**
  - Demo student name and school from config, not from Canvas
  - Progress indicator: Module, Plan card, Ask
- **Scenario module** (content in `content/module-01-fever-saturday-night.json`)
  - Flip cards: front is a question a student would ask, back is the answer with the plan number
  - Compare view: four options side by side (phone or video visit, urgent care, primary care on Monday, emergency room) with cost, when to use it, and where
  - Quiz: 3 questions, feedback explains the right answer with the number
- **Plan card**
  - Rendered from `data/plans/cornell-shp-2026-27.json` and `data/resources/cornell-tech-care-locations.json`
  - Any fact whose `verified` flag is false shows a small "check with Student Health Benefits" note in dev mode. See open question 4 for demo mode.
- **Ask Health101**
  - Chat with streaming answers, three suggested starter questions
  - Every answer ends with a short source line (document name) and a contact for anything unanswered
  - Behaviour and test set in `QA_BEHAVIOR.md`
- **Staff view** (`/staff`)
  - Completion: N of M students done, list with status
  - Top questions: grouped from the Q&A log, plus an "unanswered" list. This is the pitch's "what students keep asking" claim.

### Architecture (recommended default, change it if the environment argues otherwise)
- **One local web app** with a small server and a browser front end. Keep it boring: a single dev command starts everything.
  - Suggested: Vite + React front end, small Node server (Express or Hono) for the Q&A endpoint. Bun is fine if it is the healthier runtime on this laptop.
- **Data as files.** The plan and location JSON are loaded at server start. No database.
- **Q&A endpoint**
  - Server calls the Claude Agent SDK, authenticated by Jovian's existing Claude Code login on this machine.
  - System prompt is assembled from `QA_BEHAVIOR.md` rules plus the full plan and location JSON. The data is small enough to include whole, so no retrieval layer is needed.
  - All tools disabled for the Q&A call. It should only produce text.
  - Stream tokens to the browser (server-sent events).
  - Append each question, the answer, and an "answered or not" flag to a local JSON lines file for the staff view. Do not log anything else.
- **Latency:** the Agent SDK can take a few seconds to start a session. Keep a session warm or reuse one where the SDK allows it, show a typing state at once, and measure time to first token. Target under 4 seconds.
- **Auth gotchas to confirm in the current docs before coding**
  - Signed-in plan usage is what the Agent SDK draws on when no API key is present.
  - A set `ANTHROPIC_API_KEY` environment variable reportedly takes precedence over the plan login. Make sure it is unset for this app.
  - If the SDK cannot be made to work in the time available, the fallback is shelling out to `claude -p` from the server. Same account, same rules.
- **Embeddability**
  - Do not send `X-Frame-Options`. Send a `Content-Security-Policy` with `frame-ancestors` that allows the Canvas host.
  - Do not depend on cookies. In an embedded frame they are third-party and may be blocked.
  - Details in `CANVAS_EMBED.md`.

### Milestones
- **M0, first hour: spikes.** Do these before any UI work, because each can change the plan.
  1. Agent SDK call from a local script using the plan login returns streamed text.
  2. A hello-world page published with Tailscale Serve loads inside a Canvas Page iframe and as an External URL module item when opened on Jovian's Mac. If it does not, work down the fallbacks in `CANVAS_EMBED.md`.
- **M1:** static app with Welcome, module and plan card rendered from the JSON files.
- **M2:** Q&A endpoint and chat UI, passing the golden set in `QA_BEHAVIOR.md`.
- **M3:** embed polish inside Canvas (sizing, scroll, no double scrollbars), completion state.
- **M4:** P1 items in the order listed.

### Acceptance checks
- The demo script above runs start to finish inside Canvas without opening dev tools.
- Every number on screen can be traced to a field in `data/`.
- All golden questions in `QA_BEHAVIOR.md` pass, including the refusal and emergency cases.
- Restarting the app keeps the demo student's completion state, and a "reset demo" control clears it.
- `README.md` explains how to start the app and what to do if the Q&A returns an auth error.

### Open questions for Jovian (ask once, in one batch)
1. **Answered Dec 2: it is a live pitch.** Still open: the exact date and time, and how many minutes the demo gets.
2. **Mockup screens.** Slide 4 of the pitch deck has a desktop and a phone mockup as images. Can he export them into `design/`? Until then, design from the screen list above and keep the layout easy to restyle.
3. **The team's own module content.** The M5 experiment used a 10-card module in a Google Form built from the Cornell plan. If it exists, it should replace the draft in `content/`.
4. **Unverified facts in demo mode.** Hide the "check with Student Health Benefits" notes for the demo, or keep them? Default: hide in demo mode, show in dev mode.
5. **Languages.** The deck says three languages. Default: English, Simplified Chinese, Hindi. Machine-translated copy needs a native reader before it is shown to anyone as final.
6. **Demo student identity.** Default: "Mei Chen, MEng CS, Cornell Tech, arriving August 2026". Fictional.

### Known corrections to earlier team notes
- Earlier notes describe the wedge as "one plan, one clinic (Cornell Health)". For Cornell Tech students this is not accurate: Cornell Health is in Ithaca. Cornell Tech's own medical resources page points students to Weill Cornell Medicine practices in Manhattan for primary care, plus named urgent care centres and hospitals. The demo should reflect the Cornell Tech reality, which is also a stronger story: the generic Cornell materials do not answer "where do I go from Roosevelt Island".
