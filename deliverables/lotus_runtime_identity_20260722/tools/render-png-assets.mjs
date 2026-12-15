import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsRoot = path.join(packageRoot, "assets");
const targets = JSON.parse(await fs.readFile(path.join(packageRoot, "render-targets.json"), "utf8"));
const runtimeModules = process.env.CODEX_NODE_MODULES;

if (!runtimeModules) {
  throw new Error("CODEX_NODE_MODULES is required to render PNG brand assets.");
}

const sharp = (await import(pathToFileURL(path.join(runtimeModules, "sharp", "lib", "index.js")).href)).default;

for (const [source, target] of Object.entries(targets)) {
  const sourcePath = path.join(assetsRoot, source);
  const outputPath = path.join(assetsRoot, target.output);
  await sharp(sourcePath)
    .resize(target.width, target.height, { fit: "fill" })
    .png()
    .toFile(outputPath);
}

for (const size of [16, 32, 64, 128, 256, 512]) {
  await sharp(path.join(assetsRoot, "favicon.svg"))
    .resize(size, size, { fit: "fill" })
    .png()
    .toFile(path.join(assetsRoot, `favicon-${size}.png`));
}
