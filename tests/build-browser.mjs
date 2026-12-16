import { cpSync, mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";

// Build without the working tree's env files or any existing .next output.
const target = mkdtempSync(join(tmpdir(), "restaurant-browser-"));
try {
  for (const file of [
    "src",
    "public",
    "package.json",
    "next.config.ts",
    "tsconfig.json",
    "tailwind.config.ts",
    "postcss.config.mjs",
  ]) {
    cpSync(file, join(target, file), { recursive: true });
  }
  symlinkSync(resolve("node_modules"), join(target, "node_modules"), "dir");
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    NEXT_TELEMETRY_DISABLED: "1",
    SITE_URL: "http://127.0.0.1:4676",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:4667",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-test",
    SUPABASE_SERVICE_ROLE_KEY: "local-test-private",
  };
  if (process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES)
    env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES = process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES;
  execFileSync(process.execPath, [resolve("node_modules/next/dist/bin/next"), "build"], {
    cwd: target,
    env,
    stdio: "inherit",
  });
  for (const suite of ["tests/terminal-ui.mjs","tests/panels.mjs","tests/admin-browser.mjs","tests/browser.mjs"])
    execFileSync(process.execPath, [suite], {
      env: { ...process.env, TEST_BUILD: target },
      stdio: "inherit",
    });
} finally {
  rmSync(target, { force: true, recursive: true });
}
