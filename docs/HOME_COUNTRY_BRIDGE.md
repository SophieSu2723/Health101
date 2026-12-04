# Home-country bridge: note for Claude Code (Dec 3, 2026)

### The idea, from Jovian
- Health101 is for international students. Part of its value is teaching the US system **in the student's own language, starting from the system they already know**.
- He wants this kept **very light**. No claims about what students are "used to", no judgments about either system.
- **The only sentence shape allowed:** "Instead of A, the health system around <campus> does B."
  - A is one plain, sourced fact about how care works in the home country.
  - B is the local rule, with numbers pulled from `data/` through the existing `{{tokens}}`.

### What exists
- `data/bridges/china.json`: seven one-line contrasts for students from mainland China, each in English and Simplified Chinese, each tied to a concept the course already teaches (`goes_with`).
- It is **not wired into the app**. Nothing loads it yet.
- **The Chinese has not been read by a native speaker.** Jovian needs a Chinese-speaking student to check it before it is shown as final.

### Smallest useful version for the demo
1. **A home-country choice** on the Welcome screen (China, or "skip"). The existing "Language: coming soon" row is the natural place.
2. **One aside card per relevant screen** in lesson 1 and lesson 2, showing the matching contrast line under the term or place it goes with. Label it plainly, for example "Different from China".
3. **Give the Q&A the bridge file** when China is chosen, with one added rule: it may use a contrast line only where it fits the question, word for word in meaning, and must not add comparisons of its own.

### Wiring notes
- **New token needed:** `{{campus.name}}`, resolving to `campus.name` in the care locations file ("Cornell Tech").
- **Tokens return English phrases** such as "$25 copay per visit". Inside a Chinese sentence that reads awkwardly. Simplest fix for the demo: show the English line with the Chinese line under it, or render the dollar amount only. Do not hand-translate plan figures into the content.
- **Add the bridge file to `npm run check:content`** so a missing token fails the build, the same as course content.
- **`verified: false` lines are optional.** The ambulance-fee line rests on one province's rules. Leave it out of the demo if in doubt.

### This is a live pitch
- Only add this if lessons, quiz, plan card and Q&A are already solid and the golden set passes.
- If time is short, the cheapest version that still shows the idea is step 2 alone, with China fixed in `config/demo.json` and no picker.

### What was built (Dec 3, late evening)
Decided with Jovian the same evening. Where this differs from the notes above, this section is what the app does.
- **Two choices on the Welcome page**, in the box that used to say "Language: coming soon": "Home country" (United States, China or Another country; United States is the default since Dec 4) and "Language" (English, 中文). Both are saved with the demo progress and cleared by "Reset demo".
- **Plain notes, no label, no country name on the note.** This follows the display rules in `china.json`, not the "Different from China" label suggested above. The country name appears only as an option in the Home country list.
- **Language decides which line is shown.** English shows `en`, 中文 shows `zh`. The two are never stacked. Plan figures stay in English inside the Chinese line because they come from tokens. Since Dec 4 the language choice also shows the whole course in Chinese (`content/course-cornell-tech-shp-2026-27.zh-CN.json`, see README).
- **Six screens.** Lesson 1: the plan screen (`where_insurance_comes_from`), the three words screen (`when_you_pay`), the in-network table (`what_changes_the_price`), the "Good to know" cards (`specialist`). Lesson 2: the emergency cards (`emergency_number`) and the urgent care map (`first_stop`). A screen names its note with a `bridge` field in the course content file.
- **`first_stop` is on the urgent care map screen**, not on "Four ways to get care", which has no spare room in the 800px frame at 900px wide.
- **`ambulance_cost` is not shown.** Any line with `verified: false` is left out by the server.
- **The Q&A is unchanged.** Step 3 above was not built. Jovian chose lessons only for the pitch.
- **`{{campus.name}}` exists** and `npm run check:content` covers the bridge files: a token that does not resolve fails, and so does a screen that asks for a note a bridge file does not have.
- **Still open:** the native read of the six Chinese lines, and of the Chinese course.

### Adding another country later
- Copy the file, keep the same ids where the topic applies, and source every A-side fact. The China facts came from a Commonwealth Fund country profile. Check whether it publishes one in the same format for the next country before looking elsewhere.
- One native reader per language before anything ships.
