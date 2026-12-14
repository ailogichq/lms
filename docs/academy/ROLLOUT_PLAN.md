# AI Academy LMS: plan to go live

Plan for the team · Frappe Learning (open source) · prepared December 2026 · timings are estimates in weeks from kick-off

We move Frappe Learning from a laptop test to a live, branded AI Academy platform in about ten weeks, ending with a pilot cohort. Four decisions in week 1 unblock everything else.

> **Needed this week:** David and Kingsley confirm the hosting route and its owner, whether courses are paid in naira, and legal sign-off on the AGPL licence. The PM books a 30-minute kick-off with everyone named below.

## Timeline

| Phase | Weeks | Owners | Milestone |
| --- | --- | --- | --- |
| 1. Decide and kick off | 1 | Sponsors, PM | Decisions made (end of week 1) |
| 2. Code and hosting foundations | 1–4 | DevOps, Eng lead | Staging live (week 4) |
| 3. Brand pass | 2–5 | Designer, Eng lead | Staging shows AI Academy branding |
| 4. Content, login and payments | 3–7 | Tutor, Eng lead, PM | First course ready (week 7) |
| 5. Go live and pilot | 7–10 | PM, Tutor, DevOps | Production live (week 7), pilot done (week 10) |
| 6. Screen restyle | After launch | Eng lead, Designer | Each page matches its design |

## Decisions first

Nothing below can start properly until these are made. Each has one owner who makes the call.

| Decision | Options | Decides | By |
| --- | --- | --- | --- |
| Where it is hosted | Our AWS account (more control, needs an owner) or Frappe Cloud (managed, live in a day) | David, Kingsley | Week 1 |
| Who owns servers and upgrades | One named engineer, about half a day a month after setup | Engineering lead | Week 1 |
| Paid courses in naira | Free at launch, or build a Paystack or Flutterwave gateway (neither is built in) | David, PM | Week 1 |
| AGPL licence | Confirm we can modify the code and publish our changes in a public fork | Legal | Week 2 |
| Login method | Email and password, or single sign-on with Google or Microsoft | PM | Week 2 |
| Where learner data lives | Any data-residency rule sets the AWS region | PM with legal | Week 2 |

## Who does what

Six roles carry the plan. Where a role has no name yet, the PM fills it at kick-off.

**Sponsors (David, Kingsley)**
- Make the week 1 decisions
- Approve the budget for hosting and any payment work
- Approve go-live after the pilot

**Product manager (to be named)**
- Runs the plan, a weekly check-in and this file
- Owns login, data and scope decisions
- Recruits pilot learners and collects feedback
- Signs off each phase as done

**Engineering lead (Ridwan)**
- Sets up the fork of Frappe Learning and our custom app
- Pins the stable release (v16.7.0 or newer)
- Applies brand colours and fonts in code
- Reviews every code change before release

**DevOps or backend engineer (to be named)**
- Builds AWS hosting: server, database, file storage, backups
- Sets up the domain, HTTPS and email
- Builds the image in CI and deploys it
- Owns monthly upgrades and restore tests

**UI/UX designer (to be named)**
- Sets logo, name and icons in the admin settings
- Maps each Figma screen to the matching Frappe page
- Marks which screens matter for launch and which can wait
- Checks the built pages against the designs

**AI Academy tutor (to be named)**
- Builds the first real course, quiz and assignment
- Runs the pilot cohort and grades work
- Reports what a tutor needs that is missing

## The phases in detail

| Phase | What gets done | Owner | Done when |
| --- | --- | --- | --- |
| 1. Decide and kick off (week 1) | Make the six decisions, name every role, share this plan | Sponsors, PM | Each decision is written down with its owner |
| 2. Code and hosting foundations (weeks 1–4) | Fork the LMS repo into our GitHub and create our custom app. Build the image in CI and store it in Amazon ECR. Set up EC2, RDS for MariaDB, file storage, nightly backups to S3, the domain, HTTPS and email through SES. | DevOps, Eng lead | A staging site runs on a stable release, sends email, and a backup has been restored once |
| 3. Brand pass (weeks 2–5) | Logo, name and favicon in settings (no code). Brand palette and font in the fork's Tailwind config. Designer maps Figma LMS screens to Frappe pages and ranks them. | Designer, Eng lead | Staging shows AI Academy colours, type and logo on every page |
| 4. Content, login and payments (weeks 3–7) | Tutor builds the first course. Set up single sign-on if chosen. Build a naira payment gateway only if paid courses are needed at launch. | Tutor, Eng lead, PM | One complete course is published and a test learner can join it |
| 5. Go live and pilot (weeks 7–10) | Move from staging to production. Run one pilot cohort of 10 to 20 learners. Collect feedback from learners and the tutor. | PM, Tutor, DevOps | The cohort finishes and the sponsors approve a full launch |
| 6. Screen restyle (after launch) | Restyle the busiest pages to the Figma designs one at a time: catalogue, course page, lesson player, sign-in | Eng lead, Designer | Each page matches its design and passes review |

## How code changes work

Docker only packages the app. The code lives in our GitHub, and every change becomes a new image.

**Two places for our code**
- **Our custom app** holds new fields, logic, integrations and any payment gateway. It plugs into Frappe without touching LMS code, so upgrades stay easy.
- **Our fork of Frappe Learning** is only for changes to the learner portal's look and layout. Keep it small: every change has to be carried through each Frappe release.

**The release routine**
1. A developer works in Frappe's development container (`frappe_docker` devcontainer) with live reload: `bench start` for the backend, `yarn dev` in `frontend/` for the portal.
2. They open a pull request; the engineering lead reviews it.
3. CI builds the image with `frappe_docker`, using an `apps.json` that points at our fork and custom app, pinned to tags, and pushes it to Amazon ECR.
4. DevOps deploys to staging, runs `bench migrate`, checks it, then deploys to production.
5. Monthly: merge the next Frappe Learning release into the fork, fix conflicts, rebuild and repeat.

**Our repositories and branches**

| Repo or branch | Purpose |
| --- | --- |
| [ailogichq/lms](https://github.com/ailogichq/lms), branch `academy` | Our production branch, started from Frappe release `v16.7.0`. Changes land only through reviewed pull requests. |
| [ailogichq/lms](https://github.com/ailogichq/lms), branch `develop` | Mirror of Frappe's development branch. Never commit here. |
| `feat/*`, `fix/*` branches | Short-lived work branches from `academy` |
| `ailogichq/academy_custom` (to create) | Our custom Frappe app for logic, fields, integrations and payments |

Our releases are tagged `<frappe-tag>-academy.<n>`, for example `v16.7.0-academy.1`. Developer instructions are in the repo's `CLAUDE.md`.

## Using the Figma design system

The AI Academy Figma file already has a palette, type scale, icons and LMS screens (sign-in, catalogue, course page, lesson player, discussion) that match Frappe's pages, so this is a restyle, not a rebuild.

| From Figma | Applied by | Effort |
| --- | --- | --- |
| Logo, name, favicon | Admin settings (`/desk/website-settings`) | Minutes |
| Orange and navy palette, status colours | Tailwind tokens in the fork (`frontend/tailwind.config.js`) | Small |
| Typography | Tailwind font setting | Small |
| Catalogue, course page, lesson player | Restyle existing pages | Medium each |
| Phosphor icons | Left for later; the portal uses another icon set | Large |

## Risks to watch

| Risk | What we do about it | Watches it |
| --- | --- | --- |
| No one owns the servers after setup | Name the owner in week 1; if no one can, host on Frappe Cloud instead | Sponsors |
| The fork drifts and upgrades get painful | Keep portal changes to styling; put logic in the custom app; upgrade monthly | Eng lead |
| Naira payments needed at launch | Decide in week 1; a custom gateway adds about two to three weeks | PM |
| Frappe releases weekly | Pin a tested version and upgrade on our own schedule after staging checks | DevOps |
| Learner data lost | Nightly backups to S3 and a restore test every month | DevOps |

Until production is ready, the team keeps testing on the laptop install described in the access guide. It is for evaluation only: no real learner data.
