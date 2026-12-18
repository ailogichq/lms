# AI Academy LMS: deployment brief

For Tonny (DevOps) · December 2026

## Summary

We deploy one Docker image, built in CI with Frappe's official [frappe_docker](https://github.com/frappe/frappe_docker) repo. It contains Frappe 16, the `payments` app and our fork of Frappe Learning ([ailogichq/lms](https://github.com/ailogichq/lms)). Each release goes to staging first, then the same image goes to production unchanged.

The `docker/docker-compose.yml` in this repo is a developer quick-start, not a deployment. Do not use it.

This brief assumes we host on our own AWS account. David has not yet chosen between AWS and Frappe Cloud; if he picks Frappe Cloud, most of this is replaced by connecting our fork in Frappe Cloud's dashboard.

## How it fits together

```mermaid
flowchart LR
    fork["Our fork on GitHub<br/>ailogichq/lms at a release tag"] --> ci["CI build<br/>frappe_docker + apps.json"]
    ci --> ecr["Amazon ECR<br/>academy-lms:release tag"]
    ecr -- pull image --> ec2

    learners["Learners<br/>browser or phone"] --> alb["Load balancer<br/>HTTPS, ACM certificate"]
    alb --> frontend

    subgraph ec2["EC2 instance: one for staging, one for production"]
        frontend["frontend<br/>nginx, port 8080"]
        backend["backend<br/>gunicorn"]
        websocket["websocket<br/>live updates"]
        workers["workers<br/>queues and scheduler"]
        redis["Redis<br/>cache and job queue"]
        sites["sites volume<br/>site config, uploads"]
    end

    ec2 -- data --> rds["RDS MariaDB 11.8"]
    ec2 -- backups --> s3["Amazon S3<br/>nightly backups"]
    ec2 -- email --> ses["Amazon SES<br/>outgoing email"]
```

CI turns a release tag on our fork into one image in ECR; staging and production each pull that image and run it next to RDS, S3 and SES.

## Why not the docker-compose file in the repo

`docker/docker-compose.yml` exists so a developer can try Frappe Learning on a laptop. For a live site it would:

- use the database password `123`
- run Frappe's development server, not gunicorn and nginx
- clone Frappe's unreleased development branch at every start, not our fork at a release
- have no HTTPS and no backups
- publish ports 8000 and 9000 on every network interface

## Step 1: build the image in CI

The image is built from a clone of `frappe_docker`, following its [build guide](https://github.com/frappe/frappe_docker/blob/main/docs/02-setup/02-build-setup.md). It lists the apps to include in an `apps.json`:

```json
[
  { "url": "https://github.com/frappe/payments", "branch": "version-16" },
  { "url": "https://github.com/ailogichq/lms", "branch": "v16.7.0-academy.1" }
]
```

- `payments` comes first because LMS requires it.
- Our fork is pinned to a release tag, never to a branch, so every build of a tag is the same code. Ridwan cuts the tags.
- Our custom app (`ailogichq/academy_custom`) is added as a third entry once it exists. If that repo is private, its URL carries a GitHub token, which is why `apps.json` is passed as a build secret.

The build command, from the `frappe_docker` checkout:

```bash
docker build \
  --build-arg=FRAPPE_PATH=https://github.com/frappe/frappe \
  --build-arg=FRAPPE_BRANCH=version-16 \
  --secret=id=apps_json,src=apps.json \
  --tag=<account>.dkr.ecr.<region>.amazonaws.com/academy-lms:v16.7.0-academy.1 \
  --file=images/layered/Containerfile .
```

Push that tag to Amazon ECR. The image tag always equals the fork's release tag, so anyone can tell what is deployed.

Keep the CI workflow, `apps.json` and the environment templates in a small repo of their own (suggested name `ailogichq/academy-deploy`), not in the fork: every file added to the fork has to be carried through each Frappe upgrade. `frappe_docker` documents a GitHub Actions setup in [Build app images with GitHub Actions](https://github.com/frappe/frappe_docker/blob/main/docs/11-how-to/09-build-app-images-with-github-actions.md).

## Step 2: run it on AWS

Each environment (staging, production) runs `frappe_docker`'s production compose on one EC2 instance, with the database on RDS. Compose it from `compose.yaml` plus `overrides/compose.redis.yaml` and `overrides/compose.noproxy.yaml`; leave out `compose.mariadb.yaml`, because RDS replaces it.

| Part | What it is | Where it runs |
| --- | --- | --- |
| frontend | nginx serving the site and its assets, on port 8080 | EC2, from our image |
| backend | gunicorn, Frappe's application server | EC2, from our image |
| websocket | real-time updates in the browser | EC2, from our image |
| queue-short, queue-long | background jobs (emails, certificates, imports) | EC2, from our image |
| scheduler | timed jobs | EC2, from our image |
| configurator | one-off; writes the database and Redis hosts into the site config at start | EC2, from our image |
| Redis (cache and queue) | `compose.redis.yaml` | EC2 |
| `sites` volume | site config and uploaded files | EBS on the instance; backed up (see below) |
| Database | MariaDB 11.8 | RDS for MariaDB |
| HTTPS | Load balancer with an ACM certificate, forwarding to port 8080 | ALB |

The environment file, from `frappe_docker`'s [example.env](https://github.com/frappe/frappe_docker/blob/main/example.env) and [variables reference](https://github.com/frappe/frappe_docker/blob/main/docs/02-setup/04-env-variables.md):

| Variable | Value |
| --- | --- |
| `CUSTOM_IMAGE` | our ECR repository, `<account>.dkr.ecr.<region>.amazonaws.com/academy-lms` |
| `CUSTOM_TAG` | the release, e.g. `v16.7.0-academy.1` |
| `PULL_POLICY` | `always` |
| `DB_HOST`, `DB_PORT` | the RDS endpoint, `3306` |
| `DB_PASSWORD` | the RDS admin password, from Secrets Manager |
| `FORWARDED_ALLOW_IPS` | the load balancer's addresses, so Frappe knows requests arrived over HTTPS |

The load balancer ends HTTPS and forwards plain HTTP, so follow [Configure forwarded HTTPS behind a proxy](https://github.com/frappe/frappe_docker/blob/main/docs/11-how-to/13-configure-forwarded-https.md). Keep port 8000 (gunicorn) closed to the outside.

RDS needs a parameter group with `character_set_server = utf8mb4`, `collation_server = utf8mb4_unicode_ci` and `innodb_snapshot_isolation = OFF`; the last one is the [default frappe_docker sets for MariaDB 11.8](https://github.com/frappe/frappe_docker/blob/main/docs/12-reference/07-mariadb-defaults.md). Frappe's [RDS guide](https://github.com/frappe/frappe/wiki/Using-Frappe-with-Amazon-RDS-(or-any-other-DBaaS)) covers the admin-user permissions site creation needs.

## Step 3: create the site, once per environment

When the stack is up and the `configurator` container has exited, create the site and install both apps ([site operations](https://github.com/frappe/frappe_docker/blob/main/docs/04-operations/01-site-operations.md)):

```bash
docker compose exec backend bench new-site <domain> \
  --mariadb-user-host-login-scope=% \
  --db-root-password <RDS admin password> \
  --admin-password <Administrator password> \
  --install-app payments \
  --install-app lms
```

The site name is its domain (for example the staging domain), because Frappe picks the site from the request's host name. Store the Administrator password in Secrets Manager and give it to Ridwan and Kingsley.

### Then set the branding, once per environment

A new site calls itself "Frappe Learning" until someone sets its branding. The name, logo, favicon and search text are site settings stored in the database, not in the image. That means:

- staging and production are set separately
- a release never changes them
- restoring a backup brings them back

Ridwan or Chiamaka sets them while signed in as Administrator. No code or deploy is involved.

| Setting | Where | Value |
|---|---|---|
| Brand name | Settings → Branding → Brand Name | `AI Academy`. It appears in the sidebar, the browser tab, the installed app and the Getting started panel. |
| Sidebar and email logo | Settings → Branding → Brand Logo | The square `[AI]` mark, as SVG or PNG (the app asks for at least 32 × 32 px). It sits in the sidebar's top corner, cropped to a square, and heads the new-course emails, so a wide wordmark would be cut off. |
| App icon and login logo | Desk → Website Settings → App Logo (`/app/website-settings`; not in the portal's Settings) | The square `[AI]` mark as a PNG, 512 × 512 px. It becomes the icon when someone installs the site on their phone (the app uses it only if it is square and at least 192 px) and shows on the login page. |
| Favicon | Settings → Branding → Favicon | The square `[AI]` mark as a 32 × 32 px PNG or ICO. |
| Meta description | Settings → SEO → Meta Description | One or two sentences describing AI Academy, shown by search engines and link previews. |
| Meta keywords | Settings → SEO → Meta Keywords | A few comma-separated terms. |
| Share image | Settings → SEO → Meta Image | Wide image (1200 × 630 px) shown when a link is shared. |

Check the result in a private browser window. The tab title and favicon should show AI Academy, not Frappe. Then share a link in Slack or WhatsApp to see the preview.

### Then check that email reaches people, before inviting anyone

People can't log in without email. Adding someone under Settings → Members, or a sign-up, creates the account and emails a link for setting a password. If outgoing email isn't working, the account is created anyway, but its owner has no password and no way in. Run this check on each environment after SES is set up:

1. In the desk, open Email Account and set up the SES account. Tick **Enable Outgoing** and **Default Outgoing**.
2. In the portal, go to Settings → Members and add a test member, using a mailbox someone on the team can open.
3. The welcome email should arrive within a few minutes, from the AI Academy sending address and not in spam. If it doesn't, open **Email Queue** in the desk:
   - **Not Sent** usually means the scheduler or the workers aren't running.
   - **Error** shows the reason from SES.
4. Click the link, set a password, and check that it signs you in at `/lms`.
5. Sign out, then use **Forgot password** on the login page and check that that email arrives too.
6. Disable the test member.

## Every release

A release is a new tag on our fork. Production only ever runs an image that has already run on staging.

1. Ridwan merges the change into `academy` and tags it, e.g. `v16.7.0-academy.2`.
2. CI builds the image with that tag in `apps.json` and pushes it to ECR under the same tag.
3. On staging: take a backup, set `CUSTOM_TAG` to the new tag, pull, then run the migration. `frappe_docker`'s [migrator override](https://github.com/frappe/frappe_docker/blob/main/docs/11-how-to/11-automate-site-migrations.md) runs `bench --site all migrate` as a one-off container. Then start the stack on the new image.
4. Ridwan and Kingsley check staging.
5. On production: the same steps with the same tag.

To roll back, set `CUSTOM_TAG` to the previous tag. If the release migrated the database, restore the backup taken in step 3 as well.

About once a month Ridwan merges the next Frappe Learning release into the fork, so the tag name changes (e.g. `v16.8.0-academy.1`). The routine stays the same.

## Domain, email, backups and secrets

- **Domain and HTTPS:** one domain per environment, each pointed at its load balancer with an ACM certificate. The domain names are still to be chosen.
- **Email:** Amazon SES with a verified sending domain (SPF and DKIM records). Its SMTP credentials are entered in the site's Email Account settings, not in the image. Run the email check in step 3 before inviting anyone.
- **Backups:** RDS automated snapshots, plus a nightly `bench --site all backup --with-files` that includes uploaded files. `frappe_docker`'s `compose.backup-cron.yaml` schedules it, and the image's `push_backup.py` copies the latest backup to S3 ([create backups](https://github.com/frappe/frappe_docker/blob/main/docs/11-how-to/04-create-backups.md)). Restore one onto staging every month to prove the backups work.
- **Secrets:** the RDS password, Administrator password and SES credentials live in AWS Secrets Manager. None of them go in any repo: our fork is public.
- **Access:** give Ridwan backup access to the AWS account, so a deploy is not blocked when you are away.

## Open items before the first deploy

- [ ] David: confirm our AWS account over Frappe Cloud.
- [ ] Kingsley, with legal: confirm any data-residency rule, which sets the AWS region.
- [ ] Ridwan: cut the first release tag, `v16.7.0-academy.1`, once the open pull requests are merged.
- [ ] Tonny and Ridwan: create `ailogichq/academy-deploy` for the CI workflow, `apps.json` and environment templates.
- [ ] Choose the staging and production domain names.
- [ ] Chiamaka: supply the square `[AI]` mark (SVG, plus a 512 × 512 px PNG), a 32 × 32 px favicon and a share image (1200 × 630 px) for the branding step. The wide `[AI] Academy` wordmark has no slot of its own; it suits the share image.
- [ ] Ridwan: add `academy_custom` to `apps.json` when that app exists. Until then the image holds Frappe, `payments` and our fork only.
