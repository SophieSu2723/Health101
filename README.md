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

- [ ] `npm run demo`, then `npm run golden -- --grade` in a second terminal. All 16 should pass.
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
   every page. The third box has two choices, "Home country" and "Language". Home country
   starts as "United States", where the school is. Pick China to add the home country notes to
   lessons 1 and 2. Pick "中文" to show the whole course in Chinese (see "Home country notes"
   and "The course in Chinese" below).
3. Lesson 1, "How your plan works" (facts): the plan in four numbers, copay, deductible and
   coinsurance with a "who pays" bar for each, how costs add up over a plan year, in-network
   next to out-of-network, cards to turn over, a quick check and a recap.
4. Lesson 2, "Where to go for care" (facts): the four ways to get care as cards, the emergency
   cards, a map of the emergency rooms with the closest one selected, a map of the urgent care
   clinics with travel times from campus, a quick check and a recap.
5. Lesson 3, "Put it into practice" (scenarios): a Saturday night fever, then three questions
   that apply the facts from lessons 1 and 2.
6. Quiz: six questions about the student's own plan. The last two are scenarios.
7. After the quiz the "Ask Health101" button appears at the bottom right of every page.
8. Plan card: costs for common visits, deductible, where to go, who to call.
9. Ask Health101: the button opens a chat over the page. The three starter buttons ask about a
   twisted ankle, a fever on Saturday night (in Chinese) and the cost of an ambulance. When
   an answer names places, a small map of them appears under it. To show what happens when
   the data has no answer, type "Which pharmacies near campus are in my network?".
   "Back to ..." returns to the exact page the student was on. Opening the chat again starts a
   new conversation.
10. Mobile app: the quiz result page links to it, or open `/app` directly (the same Tailscale
    address with `/app` on the end, which also works on a phone signed in to the same
    Tailscale account).

In a lesson, "Continue" stays off until every card on the screen has been turned over and
every quick check answered. A lesson that is already finished can be paged through freely.

To jump straight to the chat without doing the quiz, add `#/ask` to the address.

**Skipping ahead in the pitch.** This is a presenter shortcut, on for the demo only
(`"skip_ahead": true` in `config/demo.json`). The real product is not skippable.

- **Course outline (left rail, and the list on the overview page):** opening a later item marks
  everything before it as done. Opening "Your plan card" with the quiz not taken marks the quiz
  as passed over, with no score, so the "Ask Health101" button appears. The quiz can still be
  taken afterwards.
- **Progress dots at the top right of a lesson:** each dot opens that screen, forwards or
  backwards. "Continue" still waits for cards and quick checks on the screen you land on; use
  the next dot to pass it.
- **Progress dots at the top right of the quiz:** each dot opens that question. A question
  passed over is left out of the result, so skipping to the last question and answering it
  shows "1 of 1", not "1 of 6". The last question still has to be answered to finish.
- **To turn it off:** set `"skip_ahead"` to `false` and restart. The server then ignores skip
  requests and the dots are not clickable.

Progress is saved on the laptop in `var/state.json`, so it survives a restart. The home country
and language choices are saved with it. "Reset demo" on the overview page clears all of it.

### Home country notes

Picking a home country on the overview page adds one short note to six screens in lessons 1
and 2. Each note has one shape: "Instead of A, around Cornell Tech you do B". A is one sourced
fact about how care works in the home country. B is the local rule, with its numbers filled
from `data/` through the same `{{tokens}}` as the rest of the course.

- **Where the lines come from.** `data/bridges/china.json`, the only country file so far. The
  server loads every file in `data/bridges/`, so another country is another file.
- **What is shown.** Only the note line. It looks like every other note in the course and has
  no label and no country name on it, as the file's display rules ask. The file's records of
  where each home-country fact came from stay in the file and are never sent to the page.
- **Six of the seven lines are shown.** The ambulance fee line is marked `verified: false` in
  the file (its source covers one province), so the app leaves it out.
- **Language.** With "English" the notes are in English. With "中文" they are in Chinese, like
  the rest of the course, with plan figures such as "$25 copay per visit" left in English
  because they are copied from the data.
- **The Chinese text has not been read by a native speaker.** It was written by Claude. Have a
  Chinese-speaking student read the six lines before showing "中文" in the pitch.
  `npm run check:content` prints all six in both languages.
- **Other choices.** "United States" (the default) and "Another country" add no notes.
- **Not in the Q&A.** The chat is not given these lines and its instructions are unchanged.
- **One note moved.** The "where you start" note sits on the urgent care map screen. The
  "Four ways to get care" screen has no spare room at a 900px wide frame.

### The course in Chinese

Picking "中文" under "Language" on the overview page shows the whole course in Simplified
Chinese: the overview, the three lessons, the quiz, the plan card labels, the chat's own
wording and its starter questions. The choice is independent of the home country.

- **Where the text lives.** The lessons and quiz are in
  `content/course-cornell-tech-shp-2026-27.zh-CN.json`, a full copy of the course file. Button
  and label wording is the `"zh-CN"` block in `web/src/strings.js`. Another language is another
  course file with the language before `.json`, plus a block in `strings.js`.
- **What stays in English.** Everything read from `data/`: amounts such as "$25 copay per
  visit", plan and place names, addresses, travel times, source titles, and three sentences
  of plan rules (the emergency room note, the ambulance note and the benefits office hours).
  Plan facts are never retyped or translated by hand, so they appear exactly as the data
  files write them. The mobile app demo at `/app` also stays in English.
- **Definitions.** The short definitions of copay, deductible, coinsurance, in-network,
  out-of-network and out-of-pocket limit are translations of the English glossary lines,
  with the example figures left out. Terms follow `terms_zh` in `data/bridges/china.json`.
- **Kept in step by a check.** `npm run check:content` fails if the Chinese file has a
  different screen, answer or `{{token}}` from the English file, or if a "$", "%" or a number
  that is not in the English text has been typed into it. The server leaves out a translation
  that fails and the course falls back to English. The check cannot tell whether the wording
  is right: after editing an English sentence, edit the Chinese one too.
- **The Chinese has not been read by a native speaker.** It was written by Claude. Have a
  Chinese-speaking student read it before it is shown as final.
- **The Q&A** answers in the language of the question, as before. Its instructions are
  unchanged.
- **Measured.** All 21 pages and screens fit the 800px frame in Chinese with the notes on, at
  widths of 900, 1000, 1100 and 1280px, with cards turned and questions answered.

### The mobile app demo (`/app`)

- Opens on a new chat. The menu button lists chats: the ones asked in this visit under
  "Today", and three example conversations under "Earlier".
- The example conversations come from `content/mobile-sample-chats.json`. They are fixtures,
  written with the same `{{tokens}}` as the course, not anyone's real questions.
- Nothing asked in the app is saved. Chats live in the page's memory and are gone on reload.
  A real app would need a decision on storing chat history, since chats can describe health.
- "My plan" is the plan card. The avatar opens a settings sheet that shows the signed-in
  student. The settings rows do nothing.
- On a wide screen the app is one phone-sized screen (390 by 844, or the window height if
  that is less) centred on a plain page. On a phone it fills the screen.

### Sized for the Canvas page iframe

A Canvas page gives the embed a frame 800px tall. Every course page is laid out to fit that
frame with no scrollbar of its own, so the only scrollbar is the Canvas page's. This was
measured on all 96 screen states (cards turned, questions answered, each map pin selected) at frame widths from 900
to 1280px. With the home country notes on, lessons 1 and 2 and the overview were measured again
at the same widths in English and in Chinese. Below that a page can run a little long and scrolls inside the frame.
Only the chat scrolls by design, and only its message list.

## Rules the app follows

- **No invented plan facts.** Every amount, address and phone number on screen comes from
  `data/`. Lesson and quiz text uses `{{tokens}}` that the server fills from the data files, and
  `npm run check:content` fails if a token has no matching fact. Wrong answers in the quiz are
  other real values from the plan, never made-up numbers. The Q&A is given only the two
  data files and is told to say "Health101 does not have that yet" plus the Student Health
  Benefits contact when a fact is missing.
- **Most facts now have two sources.** `verified: false` means an entry has only one source.
  `docs/SOURCES.md` lists where each came from and what a person still needs to check. In demo mode the "check" notes are hidden. Set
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
npm run check:content          # every {{token}} in the course, its Chinese version and the home country notes resolves to a fact in data/, and the Chinese course matches the English one
npm run golden                 # the 16 questions from docs/QA_BEHAVIOR.md, answers printed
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
| `server/tiles.mjs` | Map background tiles: fetched from OpenStreetMap once, kept in `var/tiles/`, New York City only. |
| `server/state.mjs` | Progress for the demo student in `var/state.json`. |
| `web/src/` | React front end (Vite): `App` (rail and routes), `Welcome`, `Lesson`, `Quiz`, `PlanCard`, `Ask` (the help chat), `Chat` (the conversation both chats share), `PlaceMap` (the map, its list and its dialog), `Mobile` (the `/app` demo). |
| `scripts/` | `demo.mjs` (start), `check-content.mjs`, `golden.mjs`, `geocode.mjs` (looks up map coordinates). |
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

### Measured again on Dec 3, 2026 (larger data, maps, travel times)

- **Golden questions:** 16 questions now. The script checks pass on all 16. The second-model
  grade passed 16 of 16 in one full run and 14 of 16 in another. The two it marked down were
  correct answers that the checklist described in the old data's words, and both passed once
  the checklist in `docs/QA_BEHAVIOR.md` was brought in line with the data. A person should
  still read the answers before the pitch.
- **Q&A speed is slower than on Dec 2.** Over the 16 questions the first words appear after
  a median of about 2 s. Answers that list places (the twisted ankle question) usually start
  in 1.5 to 3.5 s, and about one time in three take 5 to 6 s. The model spends a variable
  amount of silent reasoning before the first word. Cutting the data sent to it from 50 KB to
  37 KB made no measurable difference, so nothing was cut. The chat shows "Checking your
  plan" during the wait.
- **Page fit:** 96 screen states fit the 800px frame at 900, 1000, 1100 and 1280px wide, with
  no scrolling inside the lesson maps.
- **Not checked on Dec 3:** the new build inside Canvas on the Mac, and the mobile demo on a
  real phone. The address through Tailscale answers and serves map tiles.

### Why answers can never show the model's working notes

At low effort the model sometimes writes working notes, or a draft, into its reply before the
real answer. In testing, about one reply in six to the long Chinese question did this. So the
model is told to put the marker `[[answer]]` in front of the answer, and the server only ever
sends the student what comes after that marker. If a reply ends with no marker, nothing from it
is shown and the server asks once more with a slower, more careful wording. The student just
sees "Checking your plan" a little longer (up to about 12 s in the worst case). If the second
reply fails too, the chat shows the fallback message with the Student Health Benefits contact.
`HEALTH101_FORCE_RETRY=1` forces that second attempt, to test it.

## Maps, travel times and distance

- **Where the pins come from.** `data/resources/cornell-tech-map.json` holds a coordinate for
  each place in the care locations file, looked up with OpenStreetMap's search by
  `node scripts/geocode.mjs`. A pin is kept only when the search matched the building. Three
  addresses the search does not know are drawn at a neighbouring address on the same block
  and marked `precision: "same block"`. The app drops a pin whose name or address no longer
  matches the care locations file.
- **Travel times.** For the four urgent care clinics and five emergency rooms,
  `travel_from_campus` was read from Google Maps transit directions once, on the evening of
  Dec 3, 2026, fastest option, rounded to 5 minutes. One source, so `verified: false`. They
  change with the time of day. Primary care travel notes are Cornell Tech's own, from the care
  locations file. Re-running the geocode script keeps travel times that are already there.
- **Distance** is a straight line from campus, worked out from the coordinates and always
  labelled "in a straight line". Roosevelt Island is across the river from most places, so the
  travel time is the number that matters.
- **Where maps appear.** Two screens in Lesson 2, any address in the course, the plan card or
  the mobile app (it opens a map of all places of that kind with that one selected), and under
  a chat answer that names places. Every place has an "Open in Google Maps" link.
- **The chat cannot invent a pin.** The server works out which places an answer named by
  finding their street addresses from `data/` in the answer text. The model never chooses
  what goes on the map.
- **Map background.** The browser asks this app for map tiles, and the server fetches each one
  from OpenStreetMap once and keeps it in `var/tiles/`. A student's browser never contacts a
  map company, and a tile that has been shown once works with no internet. Before the pitch,
  open each map once on the laptop so the tiles are already there. If a tile cannot be
  loaded, the map shows a blank square and the list beside it still works.
- **How soon you are seen.** The app shows what the data has: walk-in or not, hours where
  listed, how to book. It never states a waiting time or how soon an appointment is
  available, because no source for that exists yet.

## Not built

Still not built: a real "near me" (the demo measures everything from campus), a figure for how
many days ahead primary care usually books, the staff view, a native read of the Chinese course, Chinese versions of the facts in `data/`,
and home country notes in the Q&A.
