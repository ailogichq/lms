# AI Academy LMS: plan to go live

Plan for the team · Frappe Learning (open source) · prepared December 2026 · timings are estimates in weeks from kick-off

We move Frappe Learning from a laptop test to a live, branded AI Academy platform in about ten weeks, ending with a pilot cohort. Five decisions in the first two weeks unblock everything else.

> **Needed this week:** David confirms the hosting route and whether courses are paid in naira. Legal signs off the AGPL licence. Kingsley books a 30-minute kick-off with everyone named below.

## Who does what

| Role | Person | Owns |
| --- | --- | --- |
| Sponsor | David | Hosting and payment decisions, budget, go-live approval |
| Product manager | Kingsley | The plan, scope, login and data decisions, the pilot |
| Engineering | Ridwan | All code, end to end: the fork, the custom app, branding, reviews |
| DevOps and deployment | Tonny | AWS hosting, CI image builds, every deploy, backups and upgrades |
| UI/UX designer | To be named | Figma-to-Frappe screen mapping and design checks |
| AI Academy tutor | To be named | The first course and the pilot cohort |

Kingsley names the designer and tutor at kick-off.

**David (sponsor)**
- Decides the hosting route and naira payments
- Approves the budget for hosting and any payment work
- Approves the full launch after the pilot

**Kingsley (product manager)**
- Runs the plan, a weekly check-in and this file
- Decides the login method and where learner data lives
- Recruits pilot learners and collects feedback
- Signs off each phase as done

**Ridwan (engineering, end to end)**
- Owns the fork of Frappe Learning and creates our custom app
- Pins the stable release (v16.7.0 or newer) and merges monthly upgrades
- Applies brand colours and fonts, then restyles pages to the Figma designs
- Writes or reviews every code change and merges it to `academy`

**Tonny (DevOps and deployment)**
- Builds AWS hosting: server, database, file storage, backups
- Sets up the domain, HTTPS and email
- Builds the image in CI and pushes it to Amazon ECR
- Deploys to staging and production, and runs monthly restore tests

**UI/UX designer**
- Sets logo, name and icons in the admin settings
- Maps each Figma screen to the matching Frappe page and ranks them for launch
- Checks the built pages against the designs

**AI Academy tutor**
- Builds the first real course, quiz and assignment
- Runs the pilot cohort and grades work
- Reports what a tutor needs that is missing

## Timeline

| Phase | Weeks | Owners | Milestone |
| --- | --- | --- | --- |
| 1. Decide and kick off | 1 | David, Kingsley | Decisions made (end of week 1) |
| 2. Code and hosting foundations | 1–4 | Tonny, Ridwan | Staging live (week 4) |
| 3. Brand pass | 2–5 | Designer, Ridwan | Staging shows AI Academy branding |
| 4. Content, login and payments | 3–7 | Tutor, Ridwan, Kingsley | First course ready (week 7) |
| 5. Go live and pilot | 7–10 | Kingsley, Tutor, Tonny | Production live (week 7), pilot done (week 10) |
| 6. Screen restyle | After launch | Ridwan, Designer | Each page matches its design |

## Decisions first

Each decision has one person who makes the call.

| Decision | Options | Decides | By |
| --- | --- | --- | --- |
| Where it is hosted | Our AWS account, run by Tonny (more control), or Frappe Cloud (managed, live in a day) | David | Week 1 |
| Paid courses in naira | Free at launch, or build a Paystack or Flutterwave gateway (neither is built in) | David | Week 1 |
| AGPL licence | Confirm we can modify the code and publish our changes in a public fork | Legal | Week 2 |
| Login method | Email and password, or single sign-on with Google or Microsoft | Kingsley | Week 2 |
| Where learner data lives | Any data-residency rule sets the AWS region | Kingsley, with legal | Week 2 |

## The phases in detail

| Phase | What gets done | Owners | Done when |
| --- | --- | --- | --- |
| 1. Decide and kick off (week 1) | Make the decisions above, name the designer and tutor, share this plan | David, Kingsley | Each decision is written down |
| 2. Code and hosting foundations (weeks 1–4) | Ridwan creates the custom app and pins the release in the fork. Tonny builds the image in CI, stores it in Amazon ECR, and sets up EC2, RDS for MariaDB, file storage, nightly backups to S3, the domain, HTTPS and email through SES. | Tonny, Ridwan | A staging site runs on a stable release, sends email, and a backup has been restored once |
| 3. Brand pass (weeks 2–5) | Designer sets logo, name and favicon in settings (no code) and maps Figma LMS screens to Frappe pages. Ridwan puts the brand palette and font in the fork's Tailwind config. | Designer, Ridwan | Staging shows AI Academy colours, type and logo on every page |
| 4. Content, login and payments (weeks 3–7) | Tutor builds the first course. Ridwan sets up single sign-on if chosen, and a naira payment gateway only if paid courses are needed at launch. Kingsley tests it as a learner. | Tutor, Ridwan, Kingsley | One complete course is published and a test learner can join it |
| 5. Go live and pilot (weeks 7–10) | Tonny deploys to production. Kingsley runs one pilot cohort of 10 to 20 learners with the tutor and collects feedback. | Kingsley, Tutor, Tonny | The cohort finishes and David approves a full launch |
| 6. Screen restyle (after launch) | Ridwan restyles the busiest pages to the Figma designs one at a time: catalogue, course page, lesson player, sign-in. Designer checks each one. | Ridwan, Designer | Each page matches its design |

## How code changes work

Docker only packages the app. The code lives in our GitHub, and every change becomes a new image.

**Two places for our code**
- **Our custom app** holds new fields, logic, integrations and any payment gateway. It plugs into Frappe without touching LMS code, so upgrades stay easy.
- **Our fork of Frappe Learning** is only for changes to the learner portal's look and layout. Keep it small: every change has to be carried through each Frappe release.

**The release routine**
1. Ridwan works in Frappe's development setup with live reload: `bench start` for the backend, `yarn dev` in `frontend/` for the portal.
2. Each change goes through a pull request into `academy`. Ridwan merges it.
3. CI builds the image with `frappe_docker`, using an `apps.json` that points at our fork and custom app, pinned to tags, and pushes it to Amazon ECR.
4. Tonny deploys to staging, runs `bench migrate`, checks it, then deploys to production.
5. Monthly: Ridwan merges the next Frappe Learning release into the fork; Tonny rebuilds and deploys it the same way.

**Our repositories and branches**

| Repo or branch | Purpose |
| --- | --- |
| [ailogichq/lms](https://github.com/ailogichq/lms), branch `academy` | Our production branch, started from Frappe release `v16.7.0`. Changes land only through pull requests. |
| [ailogichq/lms](https://github.com/ailogichq/lms), branch `develop` | Mirror of Frappe's development branch. Never commit here. |
| `feat/*`, `fix/*` branches | Short-lived work branches from `academy` |
| `ailogichq/academy_custom` (to create) | Our custom Frappe app for logic, fields, integrations and payments |

Our releases are tagged `<frappe-tag>-academy.<n>`, for example `v16.7.0-academy.1`. Developer instructions are in the repo's `CLAUDE.md`.

## Using the Figma design system

The AI Academy Figma file already has a palette, type scale, icons and LMS screens (sign-in, catalogue, course page, lesson player, discussion) that match Frappe's pages, so this is a restyle, not a rebuild.

| From Figma | Applied by | Effort |
| --- | --- | --- |
| Logo, name, favicon | Designer, in admin settings (`/desk/website-settings`) | Minutes |
| Orange and navy palette, status colours | Ridwan, as Tailwind tokens in the fork (`frontend/tailwind.config.js`) | Small |
| Typography | Ridwan, in the Tailwind font setting | Small |
| Catalogue, course page, lesson player | Ridwan, restyling existing pages | Medium each |
| Phosphor icons | Left for later; the portal uses another icon set | Large |

## Risks to watch

| Risk | What we do about it | Watches it |
| --- | --- | --- |
| Only Tonny can deploy | Keep a deploy runbook in the repo; Ridwan holds backup access to AWS | Tonny |
| The fork drifts and upgrades get painful | Keep portal changes to styling; put logic in the custom app; upgrade monthly | Ridwan |
| Naira payments needed at launch | Decide in week 1; a custom gateway adds about two to three weeks | Kingsley |
| Frappe releases weekly | Pin a tested version and upgrade on our own schedule after staging checks | Ridwan, Tonny |
| Learner data lost | Nightly backups to S3 and a restore test every month | Tonny |

Until staging is ready, the team keeps testing on the laptop install described in the access guide. It is for evaluation only: no real learner data.
