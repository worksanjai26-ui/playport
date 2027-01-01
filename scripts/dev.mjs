// Starts `next dev`, then opens every page once in the background.
// Next builds a page the first time it is opened, which takes 1 to 3 seconds; this way nobody waits for it.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const at = args.findIndex((a) => a === "-p" || a === "--port");
const port = (at >= 0 && args[at + 1]) || process.env.PORT || "3000";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const dev = spawn(process.execPath, [next, "dev", ...args], { stdio: "inherit" });
dev.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => dev.kill(signal));

/** Every customer and sign-in page. `[id]` becomes `x`: the page still gets built, it just finds nothing. */
function pages() {
  return ["(customer)", "(auth)"].flatMap((group) =>
    readdirSync(`src/app/${group}`, { recursive: true })
      .map((file) => String(file).replaceAll("\\", "/"))
      .filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
      .map((file) => `/${file.replace(/\/?page\.tsx$/, "").replace(/\[[^\]]+\]/g, "x")}`),
  );
}

const open = (path) =>
  fetch(`http://localhost:${port}${path}`, { redirect: "manual", signal: AbortSignal.timeout(30_000) }).then((r) => r.arrayBuffer());

async function warmUp() {
  for (let i = 0; i < 60; i++) {
    try {
      await open("/login");
      break;
    } catch {
      await new Promise((done) => setTimeout(done, 1000));
    }
  }
  // One at a time, so a page you open yourself is never stuck behind these.
  for (const path of pages()) await open(path).catch(() => {});
  console.log("All pages are ready.");
}
warmUp();
