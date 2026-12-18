# CLAUDE.md

@AGENTS.md

`AGENTS.md` (above) is Frappe's own guide to this codebase. This file adds what is specific to **AI Academy's fork** (`ailogichq/lms`). Where the two disagree on process, this file wins; on how the code works, `AGENTS.md` does.

## What this fork is

AI Academy's learning platform, built on Frappe Learning. We keep our changes small so we can take Frappe's releases. The rollout plan, owners and decisions are in [docs/academy/ROLLOUT_PLAN.md](docs/academy/ROLLOUT_PLAN.md).

## Branches

| Branch | Purpose | Rule |
| --- | --- | --- |
| `develop` | Mirror of Frappe's `develop` | Never commit here. Sync only. |
| `academy` | Our production branch, based on a Frappe release tag (currently `v16.7.0`) | Changes land only through reviewed pull requests |
| `feat/*`, `fix/*` | Short-lived work branches from `academy` | Open a PR into `academy` |

Remotes: `origin` is `ailogichq/lms` and `upstream` is `frappe/lms`. Release tags come from upstream (`git fetch upstream --tags`). Our releases are tagged `<frappe-tag>-academy.<n>`, for example `v16.7.0-academy.1`.

## What belongs in this repo, and what does not

- **Here (the fork):** look and layout of the `/lms` portal only. That means brand tokens in `frontend/tailwind.config.js`, fonts, and restyled Vue pages in `frontend/src/pages/` and `frontend/src/components/`.
- **Not here:** new DocTypes or fields, business logic, payment gateways (Paystack or Flutterwave), integrations with our platform. Those go in our separate custom Frappe app (planned as `ailogichq/academy_custom`), which plugs in through Frappe hooks.
- **No code at all:** logo, app name, favicon and banner are set in the site's `/desk/website-settings`.

Every line changed in Frappe's files is a possible merge conflict at the next upgrade. Prefer changing tokens and adding new components over editing Frappe's existing ones. When you must edit a Frappe file, keep the change small and add a short `// academy:` comment saying why.

## Design source

Designs live in the Figma file **[AI] Academy Redesign**: https://www.figma.com/design/UYUaxtMNDdtNJPx2wATI8n/-AI--Academy-Redesign

- Page **Design system**: colour palettes (primary orange, secondary navy, neutral, warning, success, error), typography and Phosphor icons. Map these to Tailwind tokens; never hard-code hex values in components.
- Page **LMS**: sign-in, sign-up, forgot password, course catalogue with filters, course detail with price and enrol, lesson player with outline, lesson discussion. These map to existing Frappe pages; restyle them, don't rebuild them.
- Keep the portal's current icon set for now; swapping to Phosphor everywhere is out of scope.

## Local development

LMS `v16.7.0` needs Frappe 16 (`frappe >=16,<17` in `pyproject.toml`), which needs Python 3.14 and Node 24. The bench runs in Docker, so only Node is needed on your machine. `dev/academy/` holds the setup: MariaDB 11.8, Redis, and a Frappe 16 bench with `payments` and this repo installed on the site `academy.localhost`.

**Once, on a new machine.** You need Docker Desktop, Node 24 and git. Run from this repo's root:

```bash
corepack enable                                   # provides the `yarn` command
git clone --depth 1 --branch version-16 https://github.com/frappe/frappe.git ../frappe
(cd ../frappe && yarn install) && (cd ../frappe/ui && yarn install)
(cd frontend && yarn install)
mkdir -p ../../sites && echo '{"socketio_port": 9000}' > ../../sites/common_site_config.json
cd dev/academy && docker compose up -d && docker compose logs -f frappe
```

- Frappe must sit next to this repo (`../frappe`). The portal's `@framework/ui` dependency links to `../frappe/ui`, and the bench is cloned from that checkout. If yours is elsewhere, set `FRAPPE_PATH` for `docker compose`.
- The `sites` file two folders up is needed because `frontend/src/socket.js` imports `../../../../sites/common_site_config.json`, which assumes the repo sits inside a bench. Without it the portal shows an import error.
- The first `up` builds the bench and downloads several GB, so on a slow connection it can take an hour or more. It is ready when the log shows `bench start`. Later rebuilds reuse the cached packages.

**Every day:**

```bash
cd dev/academy && docker compose up -d            # backend on :8000, in seconds
cd frontend && yarn dev                           # portal on :8080, reloads as you save
```

- Open http://academy.localhost:8080/lms and log in as `Administrator`, password `admin`.
- Use port 8080 to check UI work. Port 8000 serves the API and desk, but its built copy of the portal does not update as you edit.
- Checking out another branch of this repo changes what both servers run. After switching to a branch with schema changes or patches, run `docker compose exec frappe bench --site academy.localhost migrate`.
- Use `docker compose stop`, not `down`. The bench lives inside the container, so `down` throws it away and the next `up` rebuilds it. The database is kept either way, in its volume.
- Frappe's own `docker/` folder installs Frappe's copy of the LMS from GitHub, not this repo. Don't use it.
- The evaluation install in `~/lms-eval/frappe` runs Frappe's development branch with test data. Use it for demos only. It also uses port 8000, so run one at a time.

## Before opening a PR

- Run the frontend tests (`cd frontend && yarn test` or `npx vitest run`) and the Python tests for anything you touched, as `AGENTS.md` describes.
- Check the change at phone (390px), tablet (820px) and desktop (1440px) widths.
- PR description: what changed, why, the Figma frame it implements, and screenshots before and after.
- Conventional commit messages (`feat(ui): …`, `fix(ui): …`); `commitlint.config.js` enforces the format.
- **Never add AI co-author trailers** (`Co-Authored-By: Claude…`) to commits, and never add "Generated with Claude Code" or similar lines to commits, pull request descriptions or comments.

## Before merging a PR

- **The base must be `academy`.** Check it on the PR page, or with `gh pr view <n> --json baseRefName`. Don't stack a PR on another feature branch: #3 was stacked on `feat/brand-tokens` and merged into it, so its work never reached `academy` and had to be reopened as #5.
- **Once a PR is merged, its branch is finished.** Before pushing more commits to a PR's branch, check that the PR is still open. Commits pushed after a merge reach nothing: two commits missed #1 this way and needed #4. If it has merged, open a new PR.
- The repo deletes head branches automatically on merge, so a branch whose PR has merged disappears from GitHub.

## Deploying

CI builds one image with `frappe_docker` (`images/custom`) from an `apps.json` that pins Frappe `version-16`, `payments`, this fork at an `-academy.<n>` tag, and our custom app. The image is pushed to Amazon ECR, deployed to staging (`bench --site <site> migrate` after each deploy), then promoted unchanged to production.

## Upgrading to a new Frappe release

```bash
git fetch upstream --tags
git checkout academy
git checkout -b chore/upgrade-v16.8.0
git merge v16.8.0
```

Resolve conflicts, run the tests, open a PR into `academy`, check on staging, then tag `v16.8.0-academy.1`. Upgrade about monthly, not every release.

## Licence

Frappe Learning is AGPL-3.0. This fork is public, so our modified source is available to users as the licence requires. Keep it public, and never commit secrets, site configs or learner data.
