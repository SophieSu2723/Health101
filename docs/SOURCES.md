# Sources and verification status

### How the facts in `data/` were collected
- Collected on **Dec 1, 2026** by the planning session from public Cornell web pages and PDFs.
- Pages were read through an automated fetch that returns a summary of the page, **not** by a person reading the document. Treat every figure as "probably right, not yet confirmed".
- Every entry in the data files carries `verified: false`. Flip it to `true` only after a person has compared it with the source.

### What to verify first (about 20 minutes with the PDF open)
- **The 2026-27 Summary of Benefits and Coverage on the Student Health Benefits site** (updated Aug 27, 2026). The figures in `data/plans/` came from an older copy hosted by Weill Cornell (June 2026). If the two differ, the Student Health Benefits copy wins.
  - https://studenthealthbenefits.cornell.edu/sites/default/files/2026-08/SBC%20SHP%2026-27%20U8.27.26.pdf
- **The ten numbers the demo shows most:** primary care $25, specialist $25, urgent care $50, emergency room $100 (waived if admitted), ambulance no charge, mental health office visit $10, diagnostic tests 10%, deductible $50 in-network and $400 out-of-network, out-of-pocket limit $4,000, generic prescription $12.
  - Confidence is higher for the $25, $50, $10, $100 and ambulance figures, because Cornell's own SHP highlights page and Cornell Tech's medical resources page state the same amounts.
- **"No coverage for non-emergency use"** for the emergency room and urgent care rows. This wording drives a key teaching point in the module, so read the exact line in the PDF.
- **Phone numbers and addresses** in `data/resources/`, against the Cornell Tech medical resources page.

### Known gaps
- **Teladoc cost to students:** not found. The Q&A must say it does not have it.
- **Opening hours** for urgent care and primary care: the Cornell Tech page gives none. Not stored.
- **Premium figures** ($3,751 and $4,092) come from the team's earlier notes via a secondary source, not from Cornell's rates page. Not shown in the UI.
- **Waiver deadlines and plan dates for nudges:** not collected. The P2 nudge strip uses clearly labelled example text.
- **Crisis line:** the Cornell Tech page lists the older 1-800-273-8255 number. The current national number is 988. Confirm before display.
- **Dental and vision:** only the fact that separate optional plans exist was collected, not their terms.

### Source list
- Cornell SHP Summary of Benefits and Coverage 2026-27, Student Health Benefits copy (authoritative, not yet read): https://studenthealthbenefits.cornell.edu/sites/default/files/2026-08/SBC%20SHP%2026-27%20U8.27.26.pdf
- Cornell SHP Summary of Benefits and Coverage 2026-27, Weill-hosted copy (figures extracted from this one): https://teach.weill.cornell.edu/sites/default/files/2026-06/SHP%20Summary%20of%20Benefits%20and%20Coverage%202026-2027_0.pdf
- Cornell SHP Certificate of Coverage 2026-27: https://studenthealthbenefits.cornell.edu/sites/default/files/2026-04/CU%20SHP%20Certificate%20of%20Coverage%202026-27.pdf
- SHP Highlights & Documents: https://studenthealthbenefits.cornell.edu/enrollment-coverage/plan-overview-documents
- Cornell Tech Medical Resources: https://studentaffairs.tech.cornell.edu/health-wellness/nyc-health-resources/medical-resources/
- Cornell Tech Health Insurance page: https://studentaffairs.tech.cornell.edu/health-wellness/health-insurance
- Cornell Health, Cornell Tech and other NYC programs: https://health.cornell.edu/node/25816
- Cornell Health Teladoc flyer: https://health.cornell.edu/sites/health/files/pdf-library/Teladoc.pdf
- Weill Cornell Medicine Health Insurance page: https://teach.weill.cornell.edu/student-services/financial-services/student-insurance/health-insurance
- Canvas developer key and Free-for-Teacher limits (Instructure community): https://community.canvaslms.com/t5/Free-For-Teacher-Canvas-Users/Setting-up-an-Admin-account-for-a-developer/m-p/662966
- Using the Agent SDK with a Claude plan (Anthropic support): https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-plan
- Claude Code legal and compliance, credential rules: https://code.claude.com/docs/en/legal-and-compliance

### Team documents (not in this repo)
- Pitch deck, Oct 16, 2026 (Google Slides): https://docs.google.com/presentation/d/166jh9XEKiPoBJBn-7OU3g8aCJPE38uAmX3SvCvdCMQA
- M5 de-risking plan and experiment cards (Google Sheet): https://docs.google.com/spreadsheets/d/1dKjdOyTWUstja6Q8Tas6RWL8psj4WBCf_DMSXY95q2c
- Business Model Canvas (Miro): https://miro.com/app/board/uXjVEcB9Kaw=/
- Research notes in the team's Claude project: `research/2026-10-15-m4-pitch-handoff.md`, `research/2026-10-14-health101-vca.md`
