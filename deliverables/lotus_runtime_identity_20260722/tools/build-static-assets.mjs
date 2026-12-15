import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, "..");
const assetsRoot = resolve(packageRoot, "assets");
const previewsRoot = resolve(packageRoot, "previews");

const INK = "#0A0B0D";
const PAPER = "#F6F6F4";
const SYNC = "#7BCA71";
const MUTED = "#8F99A3";
const LINE = "#293038";
const BLUE = "#9EB9D3";

const L = [
  [
    [70, 80],
    [116, 80],
    [126, 90],
    [126, 288],
    [70, 288],
  ],
  [
    [70, 288],
    [304, 288],
    [304, 332],
    [96, 332],
    [70, 306],
  ],
];

const O = [
  [
    [394, 80],
    [546, 80],
    [546, 126],
    [394, 126],
  ],
  [
    [544, 126],
    [590, 126],
    [590, 286],
    [544, 286],
  ],
  [
    [394, 286],
    [546, 286],
    [546, 332],
    [394, 332],
  ],
  [
    [350, 126],
    [396, 126],
    [396, 286],
    [350, 286],
  ],
  [
    [350, 126],
    [394, 80],
    [394, 126],
  ],
  [
    [546, 80],
    [590, 126],
    [546, 126],
  ],
  [
    [590, 286],
    [546, 332],
    [546, 286],
  ],
  [
    [350, 286],
    [394, 332],
    [394, 286],
  ],
];

const T = [
  [
    [650, 80],
    [760, 80],
    [785, 105],
    [810, 80],
    [900, 80],
    [900, 130],
    [650, 130],
  ],
  [
    [774, 105],
    [822, 105],
    [822, 332],
    [774, 332],
  ],
];

const U = [
  [
    [960, 80],
    [1008, 80],
    [1008, 274],
    [1034, 300],
    [1034, 332],
    [1010, 332],
    [960, 282],
  ],
  [
    [1162, 80],
    [1210, 80],
    [1210, 282],
    [1160, 332],
    [1136, 332],
    [1136, 300],
    [1162, 274],
  ],
  [
    [1034, 300],
    [1136, 300],
    [1136, 332],
    [1034, 332],
  ],
];

const S = [
  [
    [1322, 80],
    [1515, 80],
    [1515, 126],
    [1342, 126],
    [1320, 148],
    [1320, 165],
    [1350, 188],
    [1470, 188],
    [1515, 233],
    [1515, 282],
    [1465, 332],
    [1280, 332],
    [1280, 286],
    [1450, 286],
    [1468, 266],
    [1468, 253],
    [1445, 234],
    [1325, 234],
    [1280, 190],
    [1280, 130],
  ],
];

const letters = [
  ["L", L],
  ["O", O],
  ["T", T],
  ["U", U],
  ["S", S],
];

function points(vertices) {
  return vertices.map(([x, y]) => `${x},${y}`).join(" ");
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function text(x, y, value, size, fill = PAPER, weight = 600, family = "Arial, Segoe UI, sans-serif", extra = "") {
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}px" font-weight="${weight}" ${extra}>${escapeXml(value)}</text>`;
}

function line(x1, y1, x2, y2, stroke = LINE, width = 1, opacity = 1) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
}

function wordmarkGroup(fill = PAPER, x = 0, y = 0, scale = 1, kernel = SYNC) {
  const shapes = letters
    .flatMap(([, polygons]) => polygons)
    .map((polygon) => `<polygon points="${points(polygon)}"/>`)
    .join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}">${shapes}</g><rect x="${470 * scale + x - 20 * scale}" y="${206 * scale + y - 20 * scale}" width="${40 * scale}" height="${40 * scale}" fill="${kernel}"/>`;
}

function svgDocument(width, height, body, title, background = null) {
  const backgroundMarkup = background
    ? `<rect width="${width}" height="${height}" fill="${background}"/>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">
  <title id="title">${escapeXml(title)}</title>
  ${backgroundMarkup}
  ${body}
</svg>
`;
}

function wordmarkSvg(fill, title, background = null) {
  return svgDocument(
    1600,
    420,
    `${wordmarkGroup(fill)}${background ? "" : ""}`,
    title,
    background,
  );
}

function symbolSvg(fill, title, background = null) {
  const outer = "60,20 260,20 300,60 300,260 260,300 60,300 20,260 20,60";
  const inner = "92,72 228,72 248,92 248,228 228,248 92,248 72,228 72,92";
  const body = `
    <path d="M ${outer} Z M ${inner} Z" fill="${fill}" fill-rule="evenodd"/>
    <rect x="138" y="138" width="44" height="44" fill="${SYNC}"/>
  `;
  return svgDocument(320, 320, body, title, background);
}

function appIconSvg(title) {
  return svgDocument(
    512,
    512,
    `
      <rect x="0" y="0" width="512" height="512" fill="${INK}"/>
      <g transform="translate(96 96) scale(1)">
        <path d="M 60,20 260,20 300,60 300,260 260,300 60,300 20,260 20,60 Z M 92,72 228,72 248,92 248,228 228,248 92,248 72,228 72,92 Z" fill="${PAPER}" fill-rule="evenodd"/>
        <rect x="138" y="138" width="44" height="44" fill="${SYNC}"/>
      </g>
    `,
    title,
    INK,
  );
}

function grid(width, height, step = 40, color = LINE, opacity = 0.32) {
  const result = [];
  for (let x = 0; x <= width; x += step) result.push(line(x, 0, x, height, color, 1, opacity));
  for (let y = 0; y <= height; y += step) result.push(line(0, y, width, y, color, 1, opacity));
  return result.join("");
}

function projectCard() {
  const body = `
    <g>${grid(1400, 875, 44)}</g>
    ${line(60, 74, 1340, 74, LINE, 1)}
    ${text(60, 48, "LOTUS / RUNTIME IDENTITY", 18, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${text(1340, 48, "2026.07.22 / MASTER", 14, BLUE, 600, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    <svg x="80" y="188" width="1240" height="326" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid meet">${wordmarkGroup(PAPER)}</svg>
    ${line(60, 592, 1340, 592, LINE, 1)}
    ${text(60, 640, "AI-NATIVE AGENT OPERATING LAYER", 18, PAPER, 700, "Arial, Segoe UI, sans-serif", 'letter-spacing="1"')}
    ${text(60, 686, "RULES / SKILLS / RUNTIME / VERIFY", 14, MUTED, 600, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${text(1340, 640, "VECTOR MASTER", 14, SYNC, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${text(1340, 686, "1600 x 420 / 30 FPS / 180F", 14, BLUE, 600, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${line(60, 754, 1340, 754, LINE, 1)}
    ${text(60, 806, "KERNEL ONLINE", 14, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
    ${text(1340, 806, "LOTUS", 14, PAPER, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="3"')}
  `;
  return svgDocument(1400, 875, body, "Lotus Runtime project card", INK);
}

function hero() {
  const states = ["IDLE", "BOOT O", "RESOLVE LT", "ROUTE US", "VERIFY", "COMPLETE"];
  const stateMarkup = states
    .map((state, index) => {
      const x = 80 + index * 246;
      const active = index === states.length - 1;
      return `
        ${line(x, 720, x + 210, 720, active ? SYNC : LINE, active ? 2 : 1)}
        ${text(x, 752, `0${index + 1}`, 12, active ? SYNC : MUTED, 700, "Consolas, Menlo, monospace")}
        ${text(x, 786, state, 16, active ? SYNC : PAPER, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
      `;
    })
    .join("");
  const body = `
    <g>${grid(1600, 900, 52, LINE, 0.24)}</g>
    ${text(80, 68, "LOTUS", 20, PAPER, 800, "Consolas, Menlo, monospace", 'letter-spacing="5"')}
    ${text(1520, 68, "RUNTIME WORDMARK / DYNAMIC MASTER", 13, SYNC, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${line(80, 96, 1520, 96, LINE, 1)}
    <svg x="80" y="190" width="1440" height="378" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid meet">${wordmarkGroup(PAPER)}</svg>
    ${text(80, 638, "ONE LOCKUP. SIX RUNTIME STATES.", 16, PAPER, 700, "Arial, Segoe UI, sans-serif", 'letter-spacing="1"')}
    ${text(1520, 638, "INK / PAPER / SYNC", 13, BLUE, 600, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${stateMarkup}
  `;
  return svgDocument(1600, 900, body, "Lotus Runtime hero", INK);
}

function systemBoard() {
  const swatches = [
    ["INK", INK],
    ["PAPER", PAPER],
    ["SYNC", SYNC],
    ["MUTED", MUTED],
  ];
  const swatchMarkup = swatches
    .map(([label, color], index) => {
      const x = 910 + index * 150;
      return `
        <rect x="${x}" y="170" width="126" height="96" fill="${color}"/>
        ${text(x, 292, label, 12, index === 1 ? INK : PAPER, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
        ${text(x, 312, color, 11, MUTED, 600, "Consolas, Menlo, monospace")}
      `;
    })
    .join("");
  const stateRows = ["KERNEL ONLINE", "LETTERS RESOLVE", "ROUTE CONFIRMED", "LOCKUP STABLE"];
  const stateMarkup = stateRows
    .map((label, index) => {
      const y = 630 + index * 56;
      return `${line(910, y, 1470, y, LINE, 1)}${text(930, y + 34, `0${index + 1}`, 11, SYNC, 700, "Consolas, Menlo, monospace")}${text(980, y + 34, label, 14, PAPER, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}`;
    })
    .join("");
  const body = `
    <g>${grid(1600, 1000, 50, LINE, 0.2)}</g>
    ${text(80, 72, "LOTUS / VISUAL SYSTEM", 14, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${text(1520, 72, "CANONICAL / 2026.07.22", 12, BLUE, 600, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${line(80, 104, 1520, 104, LINE, 1)}
    <svg x="80" y="150" width="720" height="189" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid meet">${wordmarkGroup(PAPER)}</svg>
    ${text(80, 404, "GEOMETRIC WORDMARK / PURE SHAPE PATHS", 13, MUTED, 600, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
    ${line(80, 450, 800, 450, LINE, 1)}
    ${text(80, 498, "O / SYNC KERNEL", 13, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
    <svg x="80" y="540" width="230" height="230" viewBox="0 0 320 320">${symbolSvg(PAPER, "Lotus symbol").replace(/^<\?xml[^>]*>\s*/, "").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "")}</svg>
    ${text(350, 600, "The kernel is independent.", 18, PAPER, 700, "Arial, Segoe UI, sans-serif")}
    ${text(350, 636, "It can pulse, route, verify, or hold.", 15, MUTED, 600, "Arial, Segoe UI, sans-serif")}
    ${line(350, 680, 800, 680, LINE, 1)}
    ${text(350, 716, "ANIMATION READY", 12, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${line(860, 104, 860, 920, LINE, 1)}
    ${text(910, 128, "TOKEN SET", 13, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${swatchMarkup}
    ${text(910, 390, "RUNTIME STATES", 13, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="2"')}
    ${stateMarkup}
    ${line(910, 900, 1470, 900, LINE, 1)}
    ${text(910, 940, "Lottie / SVG / WEB / PDF / UI", 12, BLUE, 600, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
  `;
  return svgDocument(1600, 1000, body, "Lotus Runtime visual system board", INK);
}

function pdfCover() {
  const body = `
    ${line(72, 106, 1168, 106, SYNC, 2)}
    <svg x="72" y="38" width="380" height="100" viewBox="0 0 1600 420" preserveAspectRatio="xMinYMid meet">${wordmarkGroup(INK)}</svg>
    ${text(1168, 82, "RUNTIME IDENTITY / 2026.07.22", 12, MUTED, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${text(72, 330, "LOTUS", 92, INK, 800, "Arial, Segoe UI, sans-serif", 'letter-spacing="2"')}
    ${text(72, 410, "AGENT OPERATING LAYER", 24, SYNC, 700, "Consolas, Menlo, monospace", 'letter-spacing="3"')}
    ${text(72, 540, "Rules, skills, runtime, verification.", 31, INK, 600, "Arial, Segoe UI, sans-serif")}
    ${text(72, 598, "A portable identity system for AI-native work.", 19, MUTED, 600, "Arial, Segoe UI, sans-serif")}
    ${line(72, 1460, 1168, 1460, "#D8DCE1", 1)}
    ${text(72, 1516, "PURE VECTOR / SYNC KERNEL / MOTION READY", 13, MUTED, 700, "Consolas, Menlo, monospace", 'letter-spacing="1"')}
    ${text(1168, 1516, "LOTUS", 13, INK, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="3"')}
  `;
  return svgDocument(1240, 1754, body, "Lotus Runtime PDF cover", PAPER);
}

function pdfHeader() {
  const body = `
    <svg x="34" y="44" width="370" height="97" viewBox="0 0 1600 420" preserveAspectRatio="xMinYMid meet">${wordmarkGroup(INK)}</svg>
    ${line(34, 176, 786, 176, SYNC, 2)}
    ${text(786, 66, "AGENT OPERATING LAYER", 13, MUTED, 700, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
    ${text(786, 103, "RULES / SKILLS / RUNTIME", 11, MUTED, 600, "Consolas, Menlo, monospace", 'text-anchor="end" letter-spacing="1"')}
  `;
  return svgDocument(820, 205, body, "Lotus Runtime PDF header", PAPER);
}

function writeAsset(name, content) {
  const filePath = resolve(assetsRoot, name);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content, "utf8");
}

mkdirSync(assetsRoot, { recursive: true });
mkdirSync(previewsRoot, { recursive: true });

writeAsset("lotus-runtime-wordmark-paper.svg", wordmarkSvg(PAPER, "Lotus Runtime wordmark on dark surfaces"));
writeAsset("lotus-runtime-wordmark-ink.svg", wordmarkSvg(INK, "Lotus Runtime wordmark on light surfaces"));
writeAsset("lotus-runtime-wordmark-on-ink.svg", wordmarkSvg(PAPER, "Lotus Runtime wordmark on ink", INK));
writeAsset("lotus-runtime-symbol-paper.svg", symbolSvg(PAPER, "Lotus Runtime symbol on dark surfaces"));
writeAsset("lotus-runtime-symbol-ink.svg", symbolSvg(INK, "Lotus Runtime symbol on light surfaces"));
writeAsset("lotus-runtime-app-icon.svg", appIconSvg("Lotus Runtime app icon"));
writeAsset("favicon.svg", appIconSvg("Lotus Runtime favicon"));
writeAsset("lotus-runtime-pdf-lockup-light.svg", wordmarkSvg(INK, "Lotus Runtime PDF wordmark"));
writeAsset("lotus-runtime-pdf-header-light.svg", pdfHeader());
writeAsset("lotus-runtime-project-card.svg", projectCard());
writeAsset("lotus-runtime-hero.svg", hero());
writeAsset("lotus-runtime-visual-system-board.svg", systemBoard());
writeAsset("lotus-runtime-social-card.svg", projectCard());
writeAsset("lotus-runtime-pdf-cover-light.svg", pdfCover());

writeFileSync(
  resolve(packageRoot, "render-targets.json"),
  `${JSON.stringify(
    {
      "lotus-runtime-wordmark-paper.svg": {
        output: "lotus-runtime-wordmark-paper.png",
        width: 1600,
        height: 420,
      },
      "lotus-runtime-wordmark-ink.svg": {
        output: "lotus-runtime-wordmark-ink.png",
        width: 1600,
        height: 420,
      },
      "lotus-runtime-wordmark-on-ink.svg": {
        output: "lotus-runtime-wordmark-on-ink.png",
        width: 1600,
        height: 420,
      },
      "lotus-runtime-symbol-paper.svg": {
        output: "lotus-runtime-symbol-paper.png",
        width: 512,
        height: 512,
      },
      "lotus-runtime-symbol-ink.svg": {
        output: "lotus-runtime-symbol-ink.png",
        width: 512,
        height: 512,
      },
      "lotus-runtime-project-card.svg": { output: "lotus-runtime-project-card.png", width: 1400, height: 875 },
      "lotus-runtime-hero.svg": { output: "lotus-runtime-hero.png", width: 1600, height: 900 },
      "lotus-runtime-visual-system-board.svg": {
        output: "lotus-runtime-visual-system-board.png",
        width: 1600,
        height: 1000,
      },
      "lotus-runtime-social-card.svg": { output: "lotus-runtime-social-card.png", width: 1400, height: 875 },
      "lotus-runtime-pdf-lockup-light.svg": {
        output: "lotus-runtime-pdf-lockup-light.png",
        width: 1080,
        height: 330,
      },
      "lotus-runtime-pdf-header-light.svg": {
        output: "lotus-runtime-pdf-header-light.png",
        width: 820,
        height: 205,
      },
      "lotus-runtime-pdf-cover-light.svg": {
        output: "lotus-runtime-pdf-cover-light.png",
        width: 1240,
        height: 1754,
      },
      "lotus-runtime-app-icon.svg": { output: "lotus-runtime-app-icon-512.png", width: 512, height: 512 },
      "favicon.svg": { output: "favicon-512.png", width: 512, height: 512 },
    },
    null,
    2,
  )}\n`,
  "utf8",
);
