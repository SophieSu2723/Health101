# Data update, Dec 3, 2026: what Claude Code needs to do

The planning session rebuilt both data files from Cornell's source documents. Nothing was changed in `server/`, `web/`, `content/` or `scripts/`. `npm run check:content` passes against the new files (203 facts, 6 unverified, all tokens resolve). Details of what was checked are in `docs/SOURCES.md`.

### Safe by design
- Every key the app already reads is still there with the same shape.
- Array order in `primary_care`, `urgent_care`, `emergency` and `anytime_phone_lines` is unchanged. New entries are appended.
- `cost_sharing` ids are unchanged. New rows are appended.

### Things that will look different on screen
- `urgent_care[0]` is now named **CityMD East 67th** with phone **212-933-0007**. The old number was wrong on Cornell Tech's own page.
- `urgent_care[1]` is now named **CityMD East 86th**. `urgent_care[3]` is **MedRite Urgent Care, Midtown East**.
- Addresses now include zip codes where confirmed.
- The notes on `emergency_room`, `urgent_care`, `adult_dental` and `rx_generic` were reworded to follow the certificate.
- Most `verified` flags are now `true`. Read the new meaning in `_readme` and `docs/SOURCES.md`.

### Changes needed in code or tests
1. **Golden question 11 (Teladoc cost) is now answerable.** Expected: $25 for a general medical visit, $10 for a mental health visit. Update `docs/QA_BEHAVIOR.md` and `scripts/golden.mjs`. Pick a different question for the "data does not have it" case, for example "Which pharmacies near campus are in my network?" (`prescriptions.network_chains` is null on purpose).
2. **`premium` is now verified.** `server/qa.mjs` strips it from the prompt. Stop stripping it so the Q&A can answer "how much does the plan cost".
3. **`crisis_line_note` is resolved.** 988 is in `anytime_phone_lines`. The strip in `server/qa.mjs` can stay or go.
4. **The system prompt wording about unverified data** says entries "have not yet been checked by a person". With the new meaning, change it to "have only one source".
5. **Prompt size.** The two files went from about 18 KB to about 54 KB, and both are sent whole to the Q&A. Measure time to first token. If it got slower, drop from the prompt the blocks the Q&A rarely needs: `sources`, `confirmed_by` arrays, `coverage_examples`, `optional_plans`, `new_student_health_requirements`, `other_hotlines`.
6. **Run `npm run golden -- --grade` again** after the changes above.

### New material the UI could use (all optional)
- **Plan card:** Teladoc row (`cost_sharing` id `telehealth`), hours and walk-in status for urgent care, the emergency department's direct line, the 988 line.
- **Lesson content:** `coverage_examples.simple_fracture` is a ready-made worked example (a $2,800 emergency visit costs the student $320). `id_cards` explains the two cards. `prescriptions` explains OptumRx.
- **The Canvas story:** `new_student_health_requirements` matches the "Submit Your Immunization Records" item in the demo course.
- **Staff view:** `enrollment` and `premium` cover the questions an international student office gets most.
