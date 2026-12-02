# ShulePro Cloudflare Workers deployment

The application is a static HTML/JavaScript PWA. The Cloudflare Workers Static Assets configuration in `wrangler.jsonc` publishes the complete application from `dist/`.

## Safety

- Production deployment is manual (`workflow_dispatch`); pushing code does not authorize a production release.
- The deploy job runs only from `main` after the operator enters the exact confirmation `DEPLOY`.
- It targets the existing Worker name `shuleproglobal1`, matching `https://shuleproglobal1.eckson.workers.dev`.
- It does not run database migrations, change Supabase settings, or write to school records.
- The workflow copies the app shell, module bundle, PWA files, icons, and hosting headers together. It does not publish the repository root.
- GitHub Pages is not an approved production host. This workflow cannot disable the repository's Pages setting.

## One-time GitHub configuration

In the GitHub repository, open **Settings → Secrets and variables → Actions** and add:

- `CLOUDFLARE_API_TOKEN`: an API token with permission to edit Workers for the target account.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID that owns the existing Worker.

Do not put either value in source code or commit them.

## Disable the legacy GitHub Pages host

A repository commit cannot change the GitHub Pages hosting setting. In GitHub open **Settings → Pages** and disable Pages publishing / change the source to **GitHub Actions** only if it is not configured to publish this site. Confirm that no Pages deployment workflow remains enabled. Do not delete Cloudflare Worker resources.

## Deploy to Cloudflare

After the secrets are configured, open **Actions → Deploy ShulePro to Cloudflare Workers → Run workflow**, select `main`, and enter `DEPLOY` to authorize. Check the workflow result, then verify the existing production hostname and test school registration/login, module loading, PWA install, and a hard refresh.

A green GitHub Pages deployment is not evidence that Cloudflare was updated. Only the Cloudflare deployment workflow and live Worker verification establish that.
