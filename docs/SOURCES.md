# Sources and verification status

### How the facts in `data/` were collected
- **Dec 1, 2026:** first pass from Cornell's public pages.
- **Dec 3, 2026:** full rebuild. The authoritative 2026-27 plan summary, the Certificate of Coverage's Schedule of Benefits, and about 20 Cornell pages were read, then cross-checked against each other. Place and phone details were checked against the providers' own sites where possible.
- All reading was done by Claude through page fetches, which return a summary of the page. Nobody has sat with the PDFs open. The cross-checks below are what stand in for that.

### What `verified` means now
- **`verified: true`** in the plan file: the value was read from the authoritative 2026-27 document **and** matches at least one other official Cornell document. Each entry lists them in `confirmed_by`.
- **`verified: true`** in the places file: the address and phone also appear on the provider's own site or a second independent listing.
- **`verified: false`**: found in one place only, or the sources leave a doubt. The entry's `note` says why.

### What checked out
- **Every cost figure the demo shows.** Primary care $25, specialist $25, urgent care $50, emergency room $100 (waived if admitted), ambulance no charge, mental health office visit $10, tests and imaging 10%, prescriptions $12 / $40 / $60, deductible $50 in-network and $400 out-of-network, out-of-pocket limit $4,000. These match across four documents: the Aug 27 plan summary, the earlier Weill-hosted copy, the certificate's Schedule of Benefits, and (for the copays) the SHP highlights page.
- **Premium.** $4,092 for a full year, and $3,751 for a new fall student (11 months: $1,705 billed in fall, $2,046 in spring). From Cornell's own 2026-27 costs page. The team's earlier figures were right.
- **Coverage dates.** July 1, 2026 to June 30, 2027. New fall students start August 1, 2026.
- **International students** are generally not eligible to waive and must confirm enrollment each year.

### What was wrong or missing before, and is now fixed
- **CityMD phone number.** Cornell Tech's own page lists 212-729-4668 for the CityMD at 1150 3rd Ave. CityMD and Mount Sinai list that number for a different location (East 37th) and give **212-933-0007** for 1150 3rd Ave. The data now uses the correct number and records the discrepancy.
- **Teladoc cost** was unknown. It is the same as in-person care: **$25** for a general medical visit, **$10** for a mental health visit.
- **Pharmacy benefits run through OptumRx**, with a separate pharmacy card. Not in the first version at all.
- **988** is named in the plan's own certificate, so it replaces the outdated crisis number on the Cornell Tech page.
- **Emergency room wording.** The certificate says routine and follow-up care in an emergency department is not covered. The note on that row now says this plainly.
- **Urgent care wording.** The plan summary prints "non-emergency use not covered" on the urgent care row. The certificate's actual rule is narrower: urgent care is covered in or out of the service area, and out-of-network urgent care needs preauthorization. The note now follows the certificate.

### Added on Dec 3
- Enrollment rules, waiver deadlines, when coverage ends, continuation price
- Teladoc details and how to register; ID card steps; how claims and reimbursement work
- Care outside the US; medical evacuation; gym reimbursement
- Optional dental and vision plans with 2026-27 rates
- The plan summary's three coverage examples (a simple fracture costs the student $320 of a $2,800 bill)
- Urgent care hours and walk-in status; emergency department direct line
- Cornell Tech's embedded therapist and Thursday drop-in hours; the NYC student health fee
- New student immunization requirements, deadlines and holds
- A pharmacy on Roosevelt Island; more hotlines

### Map coordinates and travel times (added by Claude Code, Dec 3)
- **File:** `data/resources/cornell-tech-map.json`. It does not change any fact in the two files above. It adds, per place, a coordinate for drawing a pin and, for urgent care and emergency rooms, a travel time from campus.
- **Coordinates:** OpenStreetMap Nominatim search, run by `scripts/geocode.mjs`. 17 of 20 places matched at the building. Three are drawn at a neighbouring address on the same block and say so in a `note`: 40 Worth St (Weill Cornell primary care), 25-20 30th Avenue (Mount Sinai Doctors Astoria) and 32-74 Steinway Street (Astoria Urgent Medical Care).
- **Travel times:** Google Maps transit directions from 2 West Loop Road, fastest option shown, read once at about 7:45 PM on Thursday Dec 3, 2026, rounded to 5 minutes. One reading from one source, so `verified: false`. The slower options Google listed at the same time were 5 to 25 minutes longer.
- **Needs a human check:** look at each pin once on the map, and decide whether one evening reading is good enough to show, or whether the team wants a daytime reading as well.

### Still not verified, or not found
- **Middle third of the Certificate of Coverage** was not read (roughly the benefit-by-benefit sections between abortion services and the Schedule of Benefits). Nothing in the demo depends on it.
- **Teladoc and urgent care hours** come from provider listings and change. The UI should say "call first".
- **Which pharmacy chains are in the OptumRx network.** Cornell's page does not name any.
- **Dental and vision benefit details** (annual maximum, allowances). Only rates and dates were collected.
- **Coverage end date at graduation.** The certificate says coverage ends at the end of the month eligibility ends. Cornell's graduation page could not be opened.
- **Spring 2027 start date** is printed as 1/1/2026 on the costs page, which looks like a typo for 1/1/2027.
- **Most primary care offices, two urgent care centres and three hospitals** are still from the Cornell Tech page only.
- **One hospital on the Cornell Tech page was left out** (listed as "Roosevelt/St. Luke's Hospital Center") because the name looks out of date and its number could not be confirmed.
- **Acupuncture coinsurance, chiropractic copay, the plan's actuarial level, the $25,000 evacuation maximum, the $200 gym amount and the epinephrine cap** were each read once from the certificate.

### Worth a human spot-check before the pitch (10 minutes)
- Open the Aug 27 plan summary and read the urgent care, emergency room and ambulance rows.
- Call or look up CityMD East 67th to confirm 212-933-0007.
- Check the Thursday Let's Talk time, since it changes by semester.

### Source list
- Plan summary 2026-27, Student Health Benefits copy (authoritative): https://studenthealthbenefits.cornell.edu/sites/default/files/2026-08/SBC%20SHP%2026-27%20U8.27.26.pdf
- Plan summary 2026-27, Weill-hosted copy: https://teach.weill.cornell.edu/sites/default/files/2026-06/SHP%20Summary%20of%20Benefits%20and%20Coverage%202026-2027_0.pdf
- Certificate of Coverage 2026-27: https://studenthealthbenefits.cornell.edu/sites/default/files/2026-04/CU%20SHP%20Certificate%20of%20Coverage%202026-27.pdf
- SHP Highlights & Documents: https://studenthealthbenefits.cornell.edu/enrollment-coverage/plan-overview-documents
- SHP Costs & Dates 2026-27: https://studenthealthbenefits.cornell.edu/shp-costs-billing-dates-deadlines/shp-costs-dates-2026-27
- SHP Deadlines: https://studenthealthbenefits.cornell.edu/shp-costs-billing-dates-deadlines/shp-deadlines
- How SHP Enrollment Works: https://studenthealthbenefits.cornell.edu/enrollment-coverage/enrollment
- Eligibility to Waive: https://studenthealthbenefits.cornell.edu/waive-or-cancel-shp/eligibility-waive
- Leave of Absence: https://studenthealthbenefits.cornell.edu/leave-absence-graduation
- Use Your SHP Insurance: https://studenthealthbenefits.cornell.edu/use-your-shp-insurance
- Teladoc 24/7 Care: https://studenthealthbenefits.cornell.edu/use-your-shp-benefits/health-care/teladoc-247-care
- Prescription Coverage: https://studenthealthbenefits.cornell.edu/enrollment-coverage/using-your-student-health-plan/prescription-coverage
- ID Cards: https://studenthealthbenefits.cornell.edu/use-your-shp-insurance/getprint-shp-insurance-id-cards
- Gym Reimbursement: https://studenthealthbenefits.cornell.edu/enrollment-coverage/using-your-student-health-plan/gym-reimbursement
- Use SHP While Abroad: https://studenthealthbenefits.cornell.edu/use-your-shp-benefits/other-shp-benefits/use-shp-while-abroad
- Dental plan: https://studenthealthbenefits.cornell.edu/dental-vision-plans/dental
- Vision plan: https://studenthealthbenefits.cornell.edu/get-health-insurance/optional-dental-vision-insurance/vision-enrollment-coverage-costs
- Cornell Tech Medical Resources: https://studentaffairs.tech.cornell.edu/health-wellness/nyc-health-resources/medical-resources/
- Cornell Tech Health Insurance: https://studentaffairs.tech.cornell.edu/health-wellness/health-insurance
- Cornell Tech International Student Resources: https://studentaffairs.tech.cornell.edu/studentlifecorner/international-students
- Cornell Health, Cornell Tech & NYC Programs: https://health.cornell.edu/node/25816
- Cornell Health, embedded therapist at Cornell Tech: https://health.cornell.edu/services/mental-health-care/embedded/Tech
- Cornell Health, 24/7 Phone Consultation: https://health.cornell.edu/get-care/247-phone-consultation
- Cornell Health, health requirements for Cornell Tech: https://health.cornell.edu/getcare/healthrequirements/CornellTech
- Cornell Health Teladoc flyer: https://health.cornell.edu/sites/health/files/pdf-library/Teladoc.pdf
- CityMD East 67th: https://www.citymd.com/urgent-care-locations/ny/east-67th
- CityMD East 86th: https://www.citymd.com/urgent-care-locations/ny/east-86th
- Mount Sinai, CityMD Manhattan locations: https://www.mountsinai.org/locations/urgent-care/citymd-manhattan
- MedRite Midtown East: https://medriteurgentcare.com/places/midtown-east-clinic
- NewYork-Presbyterian / Weill Cornell phone numbers: https://www.nyp.org/emergency-medicine/weill-cornell/helpful-telephone-numbers
- Weill Cornell Medicine primary care locations: https://weillcornell.org/primary-care/locations
- Cornell Tech contact page: https://www.tech.cornell.edu/contact/
- Canvas developer key and Free-for-Teacher limits (Instructure community): https://community.canvaslms.com/t5/Free-For-Teacher-Canvas-Users/Setting-up-an-Admin-account-for-a-developer/m-p/662966
- Using the Agent SDK with a Claude plan (Anthropic support): https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-plan

### Team documents (not in this repo)
- Pitch deck, Oct 16, 2026 (Google Slides): https://docs.google.com/presentation/d/166jh9XEKiPoBJBn-7OU3g8aCJPE38uAmX3SvCvdCMQA
- M5 de-risking plan and experiment cards (Google Sheet): https://docs.google.com/spreadsheets/d/1dKjdOyTWUstja6Q8Tas6RWL8psj4WBCf_DMSXY95q2c
- Business Model Canvas (Miro): https://miro.com/app/board/uXjVEcB9Kaw=/
