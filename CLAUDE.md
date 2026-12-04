# Health101 demo

You are building a working demo of **Health101** for Jovian (Cornell Tech Product Studio, Team 203). This file is the entry point. Read the docs in the order below before writing code.

### What this is
- **Health101** is a school-specific "Health Insurance 101" for new international students: Week 1 onboarding modules inside the school's Canvas orientation course, then a plan-aware Q&A for the rest of the year.
- **This repo** is a click-through demo that Jovian runs on his own laptop and drives himself. It is not a production service and has no other users.
- **Deadline:** working demo by Friday Dec 4, 2026. This brief was written Tuesday Dec 1.

### Read in this order
1. `docs/BRIEF.md`: scope, screens, architecture, milestones, acceptance checks, open questions.
2. `docs/CANVAS_EMBED.md`: how the app shows up inside Canvas, and the first spike to run.
3. `docs/QA_BEHAVIOR.md`: how the plan-aware Q&A must behave, with a golden question set.
4. `docs/PRODUCT_CONTEXT.md`: who it is for and why, in case a design choice needs it.
5. `data/plans/cornell-shp-2026-27.json` and `data/resources/cornell-tech-care-locations.json`: the plan facts and places the app is grounded on. `data/resources/cornell-tech-map.json` adds map coordinates and looked-up travel times for those places (written by `scripts/geocode.mjs`, one source, unverified). `data/bridges/china.json` holds the home country notes shown in lessons 1 and 2 when China is picked on the Welcome page (see `docs/HOME_COUNTRY_BRIDGE.md`).
6. `content/course-cornell-tech-shp-2026-27.json`: content for the demo course (three lessons and a quiz). `content/course-cornell-tech-shp-2026-27.zh-CN.json` is the same course in Chinese and must be edited alongside it (`npm run check:content` fails if they fall out of step). `content/mobile-sample-chats.json` holds the mobile app demo's example chats.
7. `docs/SOURCES.md`: where every fact came from and what still needs a human check.

### Hard rules
- **Never invent plan facts.** Every dollar amount, phone number, address and rule shown in the UI or said by the Q&A must come from the files in `data/`. If a fact is missing, the UI says so and the Q&A says it does not know and gives the Student Health Benefits contact.
- **Navigation, not diagnosis.** The product tells students where to go and what it costs. It never says what illness someone has or whether they need treatment.
- **Emergencies first.** Any sign of a life-threatening situation gets "call 911" before anything else.
- **No personal medical data stored.** Do not persist chat content that describes a student's health beyond the running session.
- **AI runs on Jovian's Claude plan, locally.** Use the Claude Agent SDK signed in with his own Claude Code login. Do not add an API key, do not deploy the AI backend anywhere public, and do not share the running app with other people. The Canvas embed reaches the app through Tailscale Serve, which only his own devices can open. Never use Tailscale Funnel or any other public address unless the fallbacks in `docs/CANVAS_EMBED.md` are exhausted.
- **Check current docs before using the Agent SDK.** Its API and auth details change. Look up the current Agent SDK documentation instead of relying on memory, and confirm the package name and auth behaviour before you build on it.

### Working style Jovian expects
- Plain language in the UI, simple vocabulary, school-specific numbers instead of generic insurance terms.
- No em dashes in user-facing copy, and minimal emojis.
- Say "international student office" or "ISSS", never "ISO" (ISO Insurance is a competitor).
- Ask Jovian the open questions in `docs/BRIEF.md` early, in one batch, then keep building on the stated defaults if he is away.
- Initialise git in this folder and commit at each milestone.

### Environment
- Windows 11 laptop, x64. Check which of Node, Bun and Python are installed before choosing tooling. Bun and conda directories exist in the home folder.
- A separate Claude session (the one that wrote this) handles the Canvas course setup in the browser. Your job ends at "the app runs locally, is embeddable, and passes the checks in the brief".
