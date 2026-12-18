import {
  cpSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from "node:fs";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "dist");

// Recreate the deploy output so deleted/renamed source files do not linger.
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

// These items are build/deployment source, not public website files.
const excluded = new Set([
  ".git",
  ".netlify",
  ".github",
  "node_modules",
  "dist",
  "netlify",
  "package.json",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "netlify.toml",
  "build-site.mjs",
  ".gitignore",
  ".npmrc",
]);

for (const entry of readdirSync(root, { withFileTypes: true })) {
  const name = entry.name;
  if (excluded.has(name) || name.startsWith(".env")) continue;

  const source = path.join(root, name);
  const destination = path.join(output, name);
  cpSync(source, destination, { recursive: true });
}

console.log("TJ Studio static site copied to dist/ (Netlify Functions source excluded).");
