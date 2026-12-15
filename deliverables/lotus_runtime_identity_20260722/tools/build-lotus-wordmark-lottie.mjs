import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(here, "..", "animation", "lotus-runtime-wordmark-master.json");

const WIDTH = 1600;
const HEIGHT = 420;
const FPS = 30;
const TOTAL_FRAMES = 180;

const PAPER = [0.964706, 0.964706, 0.956863, 1];
const SYNC = [0.482353, 0.792157, 0.443137, 1];

const fixed = (value) => ({ a: 0, k: value });
const scalar = (value) => fixed(value);
const point = (value) => fixed(value);
const animated = (frames) => ({ a: 1, k: frames });

function hold(t, value) {
  return { t, s: [value], h: 1 };
}

function tween(t, value) {
  return {
    t,
    s: [value],
    i: { x: [0.35], y: [0] },
    o: { x: [0.65], y: [1] },
  };
}

function vectorHold(t, value) {
  return { t, s: value, h: 1 };
}

function vectorTween(t, value) {
  return {
    t,
    s: value,
    i: { x: [0.35, 0.35], y: [0, 0] },
    o: { x: [0.65, 0.65], y: [1, 1] },
  };
}

function pathData(vertices, closed = true) {
  return {
    i: vertices.map(() => [0, 0]),
    o: vertices.map(() => [0, 0]),
    v: vertices,
    c: closed,
  };
}

function polygonPath(name, vertices) {
  return {
    ind: 0,
    ty: "sh",
    ix: 1,
    d: 1,
    ks: { a: 0, k: pathData(vertices), ix: 2 },
    nm: name,
    hd: false,
  };
}

function fillShape(color = PAPER) {
  return {
    ty: "fl",
    c: { ...fixed(color), ix: 4 },
    o: { ...scalar(100), ix: 5 },
    r: 1,
    bm: 0,
    nm: "Solid Fill",
  };
}

function shapeTransform({ opacity = scalar(100), scale = scalar([100, 100]) } = {}) {
  return {
    ty: "tr",
    a: { ...point([0, 0]), ix: 1 },
    p: { ...point([0, 0]), ix: 2 },
    s: { ...scale, ix: 3 },
    r: { ...scalar(0), ix: 6 },
    o: { ...opacity, ix: 7 },
    sk: { ...scalar(0), ix: 4 },
    sa: { ...scalar(0), ix: 5 },
    nm: "Transform",
  };
}

function polygonGroup(name, vertices, opacity) {
  return {
    ty: "gr",
    it: [
      polygonPath(`${name} Path`, vertices),
      fillShape(),
      shapeTransform({ opacity }),
    ],
    np: 3,
    cix: 2,
    bm: 0,
    ix: 1,
    nm: name,
    hd: false,
  };
}

function layerTransform({
  position = fixed([0, 0, 0]),
  scale = fixed([100, 100, 100]),
  opacity = scalar(100),
} = {}) {
  return {
    o: { ...opacity, ix: 11 },
    r: { ...scalar(0), ix: 10 },
    p: { ...position, ix: 2 },
    a: { ...fixed([0, 0, 0]), ix: 1 },
    s: { ...scale, ix: 6 },
  };
}

function localize(polygons, center) {
  return polygons.map((polygon) =>
    polygon.map(([x, y]) => [x - center[0], y - center[1]]),
  );
}

function revealOpacity(start, end, index = 0, total = 1) {
  const offset = Math.round((index / Math.max(1, total - 1)) * 6);
  const revealStart = Math.min(start + offset, end - 7);
  return animated([
    hold(0, 0),
    hold(revealStart, 0),
    tween(Math.min(revealStart + 7, end), 100),
    hold(TOTAL_FRAMES, 100),
  ]);
}

function letterLayer({ ind, name, center, polygons, start, end, offset }) {
  const localPolygons = localize(polygons, center);
  const position = animated([
    vectorHold(0, [center[0] + offset[0], center[1] + offset[1], 0]),
    vectorHold(start, [center[0] + offset[0], center[1] + offset[1], 0]),
    vectorTween(Math.min(start + 12, end), [center[0], center[1], 0]),
    vectorHold(TOTAL_FRAMES, [center[0], center[1], 0]),
  ]);
  const scale = animated([
    vectorHold(0, [84, 84, 100]),
    vectorHold(start, [84, 84, 100]),
    vectorTween(Math.min(start + 12, end), [100, 100, 100]),
    vectorHold(TOTAL_FRAMES, [100, 100, 100]),
  ]);
  const opacity = animated([
    hold(0, 0),
    hold(start, 0),
    tween(Math.min(start + 8, end), 100),
    hold(TOTAL_FRAMES, 100),
  ]);

  return {
    ddd: 0,
    ind,
    ty: 4,
    nm: name,
    sr: 1,
    ks: layerTransform({ position, scale, opacity }),
    ao: 0,
    shapes: localPolygons.map((polygon, index) =>
      polygonGroup(
        `${name} Segment ${String(index + 1).padStart(2, "0")}`,
        polygon,
        revealOpacity(start, end, index, localPolygons.length),
      ),
    ),
    ip: 0,
    op: TOTAL_FRAMES,
    st: 0,
    bm: 0,
  };
}

function kernelLayer() {
  const position = fixed([470, 206, 0]);
  const scale = animated([
    vectorHold(0, [100, 100, 100]),
    vectorTween(7, [84, 84, 100]),
    vectorTween(16, [100, 100, 100]),
    vectorHold(120, [100, 100, 100]),
    vectorTween(128, [122, 122, 100]),
    vectorTween(140, [100, 100, 100]),
    vectorHold(TOTAL_FRAMES, [100, 100, 100]),
  ]);
  const opacity = scalar(100);

  return {
    ddd: 0,
    ind: 1,
    ty: 4,
    nm: "O / Sync Kernel",
    sr: 1,
    ks: layerTransform({ position, scale, opacity }),
    ao: 0,
    shapes: [
      {
        ty: "gr",
        it: [
          {
            ty: "rc",
            d: 1,
            s: { ...point([40, 40]), ix: 2 },
            p: { ...point([0, 0]), ix: 3 },
            r: { ...scalar(0), ix: 4 },
            nm: "40px Kernel",
            hd: false,
          },
          fillShape(SYNC),
          shapeTransform(),
        ],
        np: 3,
        cix: 2,
        bm: 0,
        ix: 1,
        nm: "Kernel",
        hd: false,
      },
    ],
    ip: 0,
    op: TOTAL_FRAMES,
    st: 0,
    bm: 0,
  };
}

function kernelPulseLayer() {
  const opacity = animated([
    hold(0, 0),
    hold(118, 0),
    tween(126, 56),
    tween(144, 0),
    hold(TOTAL_FRAMES, 0),
  ]);
  const scale = animated([
    vectorHold(0, [50, 50, 100]),
    vectorHold(118, [50, 50, 100]),
    vectorTween(132, [150, 150, 100]),
    vectorTween(148, [90, 90, 100]),
    vectorHold(TOTAL_FRAMES, [90, 90, 100]),
  ]);

  return {
    ddd: 0,
    ind: 2,
    ty: 4,
    nm: "Verify / Kernel Pulse",
    sr: 1,
    ks: layerTransform({
      position: fixed([470, 206, 0]),
      scale,
      opacity: scalar(100),
    }),
    ao: 0,
    shapes: [
      {
        ty: "gr",
        it: [
          {
            ty: "el",
            p: { ...point([0, 0]), ix: 3 },
            s: { ...point([64, 64]), ix: 2 },
            d: 1,
            nm: "Kernel Pulse Ring",
            hd: false,
          },
          {
            ty: "st",
            c: { ...fixed(SYNC), ix: 3 },
            o: { ...opacity, ix: 4 },
            w: { ...scalar(4), ix: 5 },
            lc: 2,
            lj: 2,
            ml: 4,
            bm: 0,
            nm: "Sync Pulse Stroke",
          },
          shapeTransform(),
        ],
        np: 3,
        cix: 2,
        bm: 0,
        ix: 1,
        nm: "Kernel Pulse",
        hd: false,
      },
    ],
    ip: 0,
    op: TOTAL_FRAMES,
    st: 0,
    bm: 0,
  };
}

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

const animation = {
  v: "5.13.0",
  fr: FPS,
  ip: 0,
  op: TOTAL_FRAMES,
  w: WIDTH,
  h: HEIGHT,
  nm: "Lotus Runtime Wordmark / Dynamic Master",
  ddd: 0,
  assets: [],
  layers: [
    kernelLayer(),
    kernelPulseLayer(),
    letterLayer({
      ind: 3,
      name: "O / Resolve",
      center: [470, 206],
      polygons: O,
      start: 18,
      end: 50,
      offset: [0, -16],
    }),
    letterLayer({
      ind: 4,
      name: "L / Resolve",
      center: [187, 206],
      polygons: L,
      start: 50,
      end: 78,
      offset: [-52, 0],
    }),
    letterLayer({
      ind: 5,
      name: "T / Resolve",
      center: [775, 206],
      polygons: T,
      start: 54,
      end: 82,
      offset: [54, 0],
    }),
    letterLayer({
      ind: 6,
      name: "U / Route",
      center: [1085, 206],
      polygons: U,
      start: 82,
      end: 114,
      offset: [0, 34],
    }),
    letterLayer({
      ind: 7,
      name: "S / Route",
      center: [1397, 206],
      polygons: S,
      start: 88,
      end: 120,
      offset: [54, 0],
    }),
  ],
  markers: [
    { tm: 0, cm: "IDLE", dr: 18 },
    { tm: 18, cm: "BOOT O", dr: 32 },
    { tm: 50, cm: "RESOLVE LT", dr: 32 },
    { tm: 82, cm: "ROUTE US", dr: 38 },
    { tm: 120, cm: "VERIFY", dr: 30 },
    { tm: 150, cm: "COMPLETE", dr: 30 },
  ],
  meta: {
    g: "Lotus",
    a: "Codex",
    k: "Runtime Wordmark dynamic master",
    d: "Pure vector wordmark animation for AI-native runtime surfaces.",
    tc: "#0A0B0D",
    palette: "Ink #0A0B0D / Paper #F6F6F4 / Sync #7BCA71",
    source: "Reference wordmark supplied by user",
  },
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(animation, null, 2)}\n`, "utf8");
