# TJ Studio website + admin dashboard: GitHub and Netlify deployment

This package contains the website files you supplied, the Bootstrap admin page, a Netlify Function, and a build script that publishes the website into `dist/` while keeping function source code out of the public directory.

## What was corrected

- Pinned `@netlify/blobs` to `10.4.3` instead of `latest`. This release uses the older `@netlify/otel` dependency range (`^5.1.0`) and avoids the failed `@netlify/otel@^7.0.11` resolution reported in the Netlify build log.
- Added `npm run build` and configured Netlify to use it.
- Preserved the existing www-to-apex redirect, security headers, and cache headers from the supplied `netlify.toml`.
- Set the publish output to `dist`; the build script copies the website, including `/admin/`, into `dist/` and excludes `netlify/` function source from public files.
- No `@netlify/otel` direct dependency is added.

## 1. Upload to GitHub

1. Extract this ZIP.
2. Open the GitHub repository connected to your existing Netlify site. If there is no repository yet, create one and then connect it to your existing Netlify site from Netlify's continuous deployment settings.
3. Upload the **contents** of this extracted folder to the repository root. Do not upload the ZIP itself and do not put the whole folder inside an extra nested folder.
4. Keep any extra files or Netlify Functions that already exist in your repository and are not in this package. Merge the files rather than deleting unrelated work.
5. Make sure these paths are at the repository root:
   - `index.html`
   - `admin/index.html`
   - `build-site.mjs`
   - `netlify.toml`
   - `netlify/functions/admin-api.mjs`
   - `package.json`
6. If the repository already has an old `package-lock.json` from the failed install, inspect it. If it contains the invalid `@netlify/otel` version `7.0.11`, remove that stale lockfile in GitHub (or regenerate and commit a fresh lockfile from this corrected `package.json`). Do not add `@netlify/otel` as a direct dependency.

## 2. Confirm Netlify build settings

In Netlify, open the existing TJStudio site and go to **Project configuration → Build & deploy → Build settings** (labels may vary slightly).

Use:

- Base directory: repository root / blank
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

The supplied `netlify.toml` already sets these values. If the Netlify UI has conflicting values, make them match the file.

## 3. Set environment variables

In Netlify, open **Project configuration → Environment variables** and add:

- `ADMIN_USERNAME`: `admin` (or your preferred admin ID)
- `ADMIN_PASSWORD`: choose a strong, unique password (do not leave `admin` for production)
- `SESSION_SECRET`: a long random secret, at least 32 characters

Do not put these credentials into the HTML file or commit them to GitHub. Set them for the deploy contexts used by your site (at minimum Production).

## 4. Deploy

1. Commit the uploaded files to the branch connected to Netlify (commonly `main`).
2. Netlify should start a deploy automatically.
3. If it does not, open **Deploys → Trigger deploy → Clear cache and deploy site**.
4. Wait for the deploy status to show Published.

## 5. Test

Open:

`https://tjstudio.in/admin/`

Sign in with the values you set in `ADMIN_USERNAME` and `ADMIN_PASSWORD`.

Add a test lead and project, refresh the page, then sign out and back in to confirm the records persist in Netlify Blobs.

## Notes

- This is a Netlify Functions + Netlify Blobs app. A manual drag-and-drop static deploy alone will not deploy the API function or database integration; use the Git-connected deployment for this package.
- The build script copies the whole site root into `dist/` except deployment source folders/files such as `netlify/`, `package.json`, lockfiles, and `netlify.toml`.
- Preserve any existing function source files in `netlify/functions/`; the build excludes that folder from public output but Netlify deploys it separately as Functions.
- Make a JSON backup from the dashboard periodically.
