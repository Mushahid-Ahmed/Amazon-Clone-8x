import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const clientDirectory = join(process.cwd(), ".next", "static");
const secretNames = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "UPSTASH_REDIS_REST_TOKEN",
  "TURNSTILE_SECRET_KEY",
  "TWILIO_AUTH_TOKEN",
  "RESEND_API_KEY",
];
const secrets = secretNames
  .map((name) => [name, process.env[name]])
  .filter((entry) => typeof entry[1] === "string" && entry[1].length >= 8);

async function* filesUnder(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* filesUnder(path);
    else if (entry.isFile()) yield path;
  }
}

let scannedFiles = 0;
const findings = [];
for await (const path of filesUnder(clientDirectory)) {
  const contents = await readFile(path);
  scannedFiles += 1;
  for (const [name, secret] of secrets) {
    if (contents.includes(secret)) findings.push(`${name} found in ${path}`);
  }
}

if (findings.length) {
  console.error("Server-only secret value found in a browser bundle:");
  for (const finding of findings) console.error(`- ${finding}`);
  process.exitCode = 1;
} else {
  console.log(`Scanned ${scannedFiles} browser bundle files against ${secrets.length} configured secret values.`);
}
