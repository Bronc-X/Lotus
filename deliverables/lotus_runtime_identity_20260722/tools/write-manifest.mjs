import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsRoot = path.join(packageRoot, "assets");

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(fullPath)));
    else files.push(fullPath);
  }
  return files;
}

const assetFiles = await walk(assetsRoot);
const files = {};
for (const filePath of assetFiles.sort()) {
  const buffer = await fs.readFile(filePath);
  files[path.relative(packageRoot, filePath).replaceAll("\\", "/")] = {
    bytes: buffer.length,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  };
}

const manifest = {
  schema: "lotus.identity.v1",
  status: "canonical",
  identity: "LOTUS Runtime Wordmark",
  version: "2026-07-22",
  source: {
    reference: "User-supplied LOTUS Runtime Wordmark lockup",
    lottie: "animation/lotus-runtime-wordmark-master.json",
    static_generator: "tools/build-static-assets.mjs",
    raster_generator: "tools/render-png-assets.mjs",
  },
  visual_contract: {
    ink: "#0A0B0D",
    paper: "#F6F6F4",
    sync_green: "#7BCA71",
    renderer: "SVG",
    wordmark: "White geometric LOTUS with a green square kernel inside O",
    animation: {
      canvas: "1600x420",
      fps: 30,
      frames: 180,
      states: ["IDLE", "BOOT O", "RESOLVE LT", "ROUTE US", "VERIFY", "COMPLETE"],
    },
  },
  usage: {
    dark_surface: "assets/lotus-runtime-wordmark-paper.svg",
    light_surface: "assets/lotus-runtime-wordmark-ink.svg",
    symbol: "assets/lotus-runtime-symbol-paper.svg",
    app_icon: "assets/lotus-runtime-app-icon.svg",
    motion: "animation/lotus-runtime-wordmark-master.json",
    pdf_header: "assets/lotus-runtime-pdf-header-light.svg",
    pdf_cover: "assets/lotus-runtime-pdf-cover-light.png",
  },
  supersedes: [
    "deliverables/toni_lotus_visual_system_20260618",
    "deliverables/lotus_logo_vi_image2_refine_1_3_20260617/01A-kernel-lotus-executive.png",
  ],
  files,
};

await fs.writeFile(path.join(packageRoot, "asset-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
