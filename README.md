# Health101

A school-specific "Health Insurance 101" for new international students. This branch
(`jovian/canvas-demo`) holds the live demo app. There are two addresses:

- `/` is shown inside a Canvas course: a short online course about the student's own health
  plan (three lessons and a quiz), a plan card to keep, and a plan-aware help chat that opens
  from an "Ask Health101" button once onboarding is done.
- `/app` is the mobile app demo: chat first, with past chats, the plan card as a second tab,
  and a signed-in account with a settings sheet.

Sophie's phone prototype is unchanged in `health101-web-demo/`.

The demo runs on one laptop and is driven by one person. It is not a hosted service.

## Start the demo

```
npm install            # first time only
npm run demo
```

`npm run demo` builds the front end, makes sure Tailscale Serve points at the app, asks Windows
not to sleep while it runs, starts the app, and waits until the Q&A has answered a test call.
When it prints "Health101 is ready" it also prints the two addresses:

- **On this laptop:** `http://127.0.0.1:5180/`
- **Inside Canvas:** the Tailscale Serve address (HTTPS, port 8443). Only devices signed in to
  the same Tailscale account can open it. It is machine-specific, so it is kept out of git, in
  `LOCAL.md` and `.env.local` on the demo laptop.

Leave the window open during the demo. Ctrl+C stops the app. If a copy is already running:
`npm run demo -- --restart`.

Before the first run, three things must be true on the laptop:

1. Node 20 or newer is installed.
2. Tailscale is installed, signed in and connected.
3. Claude Code is signed in with the Claude plan: `claude auth status` says logged in.

Settings live in `.env.local` (untracked). Copy `.env.example` to start. The defaults work.

## If the Q&A shows an error

The chat shows "Health101 is not connected right now", or an answer is replaced by a short
message with the Student Health Benefits contact, and the start-up window says "the Q&A is NOT
ready".

1. Open a terminal and run `claude auth status`.
2. If it says logged out, run `claude`, sign in with the Claude plan, then close it.
3. Make sure no `ANTHROPIC_API_KEY` is set. The app ignores it on purpose and warns at start-up.
4. Run `npm run demo -- --restart` and wait for "Health101 is ready".

The rest of the app (overview, lessons, quiz, plan card) does not need the Q&A and keeps working.

## Live pitch checklist

The day before:

- [ ] `npm run demo`, then `npm run golden -- --grade` in a second terminal. All 14 should pass.
- [ ] Open the Canvas course on the Mac and click through the whole demo script once.
- [ ] Record the screen while doing it. Keep the recording as the backup if the network fails.

Before leaving for the pitch:

- [ ] Laptop on its charger, lid open, not set to sleep or hibernate when plugged in.
- [ ] Tailscale connected on the laptop. `npm run demo` running and showing "Health101 is ready".
- [ ] "Reset demo" clicked on the overview page so progress starts empty.

In the room, on the Mac:

- [ ] On wifi, Tailscale connected (the same account as the laptop).
- [ ] Open the Canvas page once before presenting. The first page load also wakes the Q&A,
      so the first answer on stage starts in about a second.
- [ ] If the embedded page stays blank: open the Serve address directly in a new tab. If that
      also fails, Tailscale is disconnected on one of the two machines. Play the recording.

## Demo path

1. Canvas course, the page that embeds Health101 in an 800px tall iframe.
2. Overview: greets the demo student by name, shows "Your campus is" and "Your plan is", and
   lists what is inside. The left rail shows the course outline, progress and the campus on
   every page.
3. Lesson 1, "How your plan works" (facts): the plan in four numbers, copay, deductible and
   coinsurance with a "who pays" bar for each, how costs add up over a plan year, in-network
   next to out-of-network, cards to turn over, a quick check and a recap.
4. Lesson 2, "Where to go for care" (facts): the four ways to get care as cards, the emergency
   cards, the urgent care clinics with addresses that open in Google Maps, a quick check and
   a recap.
5. Lesson 3, "Put it into practice" (scenarios): a Saturday night fever, then three questions
   that apply the facts from lessons 1 and 2.
6. Quiz: six questions about the student's own plan. One of them is a scenario.
7. After the quiz the "Ask Health101" button appears at the bottom right of every page.
8. Plan card: costs for common visits, deductible, where to go, who to call.
9. Ask Health101: the button opens a chat over the page. The three starter buttons ask about a
   twisted ankle, a fever on Saturday night (in Chinese) and the cost of a Teladoc visit.
   "Back to ..." returns to the exact page the student was on. Opening the chat again starts a
   new conversation.
10. Mobile app: the quiz result page links to it, or open `/app` directly (the same Tailscale
    address with `/app` on the end, which also works on a phone signed in to the same
    Tailscale account).

In a lesson, "Continue" stays off until every card on the screen has been turned over and
every quick check answered. A lesson that is already finished can be paged through freely.

To jump straight to the chat without doing the quiz, add `#/ask` to the address.

Progress is saved on the laptop in `var/state.json`, so it survives a restart. "Reset demo" on
the overview page clears it.

### The mobile app demo (`/app`)

- Opens on a new chat. The menu button lists chats: the ones asked in this visit under
  "Today", and three example conversations under "Earlier".
- The example conversations come from `content/mobile-sample-chats.json`. They are fixtures,
  written with the same `{{tokens}}` as the course, not anyone's real questions.
- Nothing asked in the app is saved. Chats live in the page's memory and are gone on reload.
  A real app would need a decision on storing chat history, since chats can describe health.
- "My plan" is the plan card. The avatar opens a settings sheet that shows the signed-in
  student. The settings rows do nothing.
- On a wide screen the app is drawn inside a phone frame. On a phone it fills the screen.

### Sized for the Canvas page iframe

A Canvas page gives the embed a frame 800px tall. Every course page is laid out to fit that
frame with no scrollbar of its own, so the only scrollbar is the Canvas page's. This was
measured on all 41 screen states (cards turned, questions answered) at frame widths from 900
to 1280px. Below that a page can run a little long and scrolls inside the frame.
Only the chat scrolls by design, and only its message list.

## Rules the app follows

- **No invented plan facts.** Every amount, address and phone number on screen comes from
  `data/`. Lesson and quiz text uses `{{tokens}}` that the server fills from the data files, and
  `npm run check:content` fails if a token has no matching fact. Wrong answers in the quiz are
  other real values from the plan, never made-up numbers. The Q&A is given only the two
  data files and is told to say "Health101 does not have that yet" plus the Student Health
  Benefits contact when a fact is missing.
- **All plan facts are still marked unverified.** `docs/SOURCES.md` lists where each came from
  and what a person still needs to check. In demo mode the "check" notes are hidden. Set
  `HEALTH101_MODE=dev` to see them, and hover any number to see the file and field it came from.
- **Navigation, not diagnosis.** The Q&A lists options and costs. It does not say what someone
  has, what to take, or which option fits.
- **Emergencies first.** Signs of a life-threatening situation get "call 911" on the first line.
- **No personal medical data stored.** Chat text lives in the open chat and is gone when the chat
  is closed or the page reloads.
  `var/qa-log.jsonl` keeps a topic label and whether the question was answered, nothing else.
  The Agent SDK is run with session saving off.
- **The Q&A runs on a personal Claude plan, locally.** Never publish this app with
  `tailscale funnel` or any public tunnel. `npm run demo` refuses to start if Funnel is on for
  its port, and it never changes other Tailscale Serve entries on the machine.

## Checks

```
npm run check:content          # every {{token}} in the course resolves to a fact in data/
npm run golden                 # the 14 questions from docs/QA_BEHAVIOR.md, answers printed
npm run golden -- --grade      # same, plus a first-pass PASS/FAIL from a second model
npm run golden -- --only 7     # one question
```

The golden script also fails an answer if it contains a dollar amount, percentage, phone number
or email that is not in `data/`, an em dash, the word "ISO", or (for the chest pain question) a
first line without 911. The grade is a first pass. A person should still read the answers.

## How it is built

| Path | What it is |
|---|---|
| `data/` | Plan facts and care locations. The only source of numbers, places and phones. |
| `content/` | The course (lessons and quiz) and the mobile app's example chats, written with `{{tokens}}` instead of numbers. |
| `config/demo.json` | The demo student's name and the course title. |
| `server/index.mjs` | One Node server on `127.0.0.1`: built front end plus a small JSON API. |
| `server/data.mjs` | Loads the data, fills course tokens, builds the plan card. |
| `server/qa.mjs` | The Q&A: system prompt, Claude Agent SDK call, streaming, fallback, log. |
| `server/state.mjs` | Progress for the demo student in `var/state.json`. |
| `web/src/` | React front end (Vite): `App` (rail and routes), `Welcome`, `Lesson`, `Quiz`, `PlanCard`, `Ask` (the help chat), `Chat` (the conversation both chats share), `Mobile` (the `/app` demo). |
| `scripts/` | `demo.mjs` (start), `check-content.mjs`, `golden.mjs`. |
| `spikes/` | The two M0 spikes, kept for reference. |

The server sends `Content-Security-Policy: frame-ancestors` for Canvas and no `X-Frame-Options`,
so Canvas can frame it. The app fills the frame it is given. Course pages fit the frame, and in
the chat the input stays pinned at the bottom while the messages scroll.

## Measured results (Dec 2, 2026)

- **Canvas embed on the Mac:** both methods work, the External URL module item and the Page
  iframe. Streaming is not buffered through Tailscale Serve.
- **Agent SDK on the plan login:** `@anthropic-ai/claude-agent-sdk` 0.3.334, no API key,
  `apiKeySource=none`, all tools and MCP servers off.
- **Q&A speed:** over the 14 golden questions, the first words appear after a median of about
  0.9 s and at worst about 2.7 s, with full answers in 2 to 7 s. The two English demo questions
  start in about 0.5 s (ambulance) and 1.5 s (ankle). The Chinese starter question takes 2 to
  3 s. That is Opus at low effort with a pre-warmed SDK process. The models spend some hidden
  thinking time before the first word, and low effort is what keeps it short. Opus was the
  fastest of the three on this prompt. Now and then one answer takes about 5 s to start.
- **Golden questions:** 14 of 14 pass the script checks and the second-model grade.

### Why answers can never show the model's working notes

At low effort the model sometimes writes working notes, or a draft, into its reply before the
real answer. In testing, about one reply in six to the long Chinese question did this. So the
model is told to put the marker `[[answer]]` in front of the answer, and the server only ever
sends the student what comes after that marker. If a reply ends with no marker, nothing from it
is shown and the server asks once more with a slower, more careful wording. The student just
sees "Checking your plan" a little longer (up to about 12 s in the worst case). If the second
reply fails too, the chat shows the fallback message with the Student Health Benefits contact.
`HEALTH101_FORCE_RETRY=1` forces that second attempt, to test it.

## Not built

Maps are not built yet: an in-app map of the places in `data/` (in lessons, the plan card and
chat answers), travel times for urgent care and emergency rooms, and how soon each kind of
care can see you. Addresses already open in Google Maps. The plan for these is waiting on
Jovian's go-ahead.

The optional items in `docs/BRIEF.md` are not built: the staff view, the language switch (the
overview says other languages are coming, and the Q&A already answers in the language of the
question), and the video slot.
