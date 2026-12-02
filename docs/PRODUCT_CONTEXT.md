# Health101: product context

Condensed from the team's project notes (M4 pitch handoff, value creation analysis, pitch deck of Oct 16, 2026, and the M5 de-risking plan). Use it to make design choices, not as copy for the UI.

### The product
- **What:** a school-specific "Health Insurance 101" for new international students.
  - **Week 1:** short onboarding modules (video, flip cards, quizzes) that teach the school's own plan: what is in network, where to go, what care costs.
  - **Rest of the year:** a 24/7 plan-aware Q&A plus calendar nudges (waiver deadline, flu season, finals, the OPT transition when coverage ends).
- **Tagline on the deck:** "The first healthcare lesson shouldn't be the bill."
- **Model:** B2B2C. The university pays a site license, students use it.
- **Channel:** a task inside the pre-arrival or orientation course in the LMS. Cornell Tech delivers pre-orientation tasks as a Canvas course, and those tasks are enforced with a registration hold.

### People
- **User:** a new international graduate student. Often has never used the US system, worries about cost even though insured, and may prefer to read in Chinese or Hindi.
- **Buyer:** the international student office (say "international student office" or "ISSS"; at Cornell it is the ISSO), possibly with the student health benefits office.
- **Champion:** advisors who answer the same insurance emails all year.
- **Team:** Sophie Su, Jovian Wang, Sarah Rupani. Team 203. Industry mentor Mohan.

### The problem, in numbers the team uses
- In a 2022 study of 143 international students, about **80%** could not work out what they would owe in two care scenarios, and **29%** delayed or skipped care because of insurance confusion.
- The same avoidable visit averages about **$2,032** in an emergency room versus **$193** at urgent care.
- Cornell's Student Health Plan is mandatory for international students and costs **$3,751** for a new student's first year (team figure, from secondary sources).

### What students use today
- Plan PDFs of 100+ pages in legal language, and carrier or broker portals
- Generic insurer webinars that are not about their school's plan
- Friends, WeChat groups, generic chatbots, or going straight to the ER

### Why the demo matters to the pitch
- The deck's mockup slide promises four things: a mandatory Canvas task, a 90-second multilingual video with flip cards, a 24/7 plan-aware chat with nudges, and completion tracking for the international student office.
- The "can we make it" slide claims the product is built on **structured insurance data**, gives **clear navigation, not diagnosis**, and **does not need personal medical information**. The demo should visibly follow all three.
- The pitch flow on that slide is: student question, verified health-plan information, clear guidance on where to go and cost. The Q&A answer format mirrors it.

### Design points from the research
- Plain language and school-specific numbers, not generic insurance terms
- Exact phone numbers and places instead of general advice
- Native-language option. Chinese and Hindi first, since students from China and India are over half of all international students.
- Peer voice where possible (explainers recorded by students from the same country). Out of scope for the demo beyond a placeholder video slot.
- Accessibility target is WCAG 2.1 AA. For the demo: keyboard navigation works, text contrast is sufficient, flip cards are usable without a mouse.

### What the team has tested so far (M5 experiment cards)
- **Card 1:** whether one person can collect a school's plan facts from public sources. The data files in this repo are effectively another run of that test for Cornell Tech.
- **Card 2:** whether international student offices respond to a paid pilot offer.
- **Card 3:** whether a 10-minute school-specific module improves correct answers to care and cost questions, compared with reading the plan summary and the Cornell Tech medical resources page. The module in that test was 10 cards in a Google Form. The demo module is the product version of it.

### Wedge and positioning
- **Start:** international graduate students at Cornell Tech. Non-waivable plan, one plan to model, an existing Canvas checklist.
- **Next:** NYC graduate universities. **Vision:** universities nationwide through student health plan providers.
- **Price point in the deck:** about $15k per school per year, $5 to $10 per student.
