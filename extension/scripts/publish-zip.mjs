// Copies the packaged builds from .output/ to the web app's public/downloads/, the paths in
// src/lib/extension-downloads.ts, so /extension serves the build that was just zipped.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const OUTPUT = ".output";
const DOWNLOADS = "../public/downloads";
const TARGETS = [
  { suffix: "-chrome.zip", name: "sumz-extension.zip" },
  { suffix: "-firefox.zip", name: "sumz-extension-firefox.zip" },
];

mkdirSync(DOWNLOADS, { recursive: true });
const files = readdirSync(OUTPUT);
for (const target of TARGETS) {
  const zip = files.find((file) => file.endsWith(target.suffix));
  if (!zip) throw new Error(`No ${target.suffix} in ${OUTPUT}. Run wxt zip first.`);
  copyFileSync(join(OUTPUT, zip), join(DOWNLOADS, target.name));
  console.log(`${zip} → public/downloads/${target.name}`);
}
