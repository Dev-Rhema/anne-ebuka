import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bone,
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCollagePage, makeBlankPage, makeCover, makeEndpaper, setAnisotropy, setPageDetail } from "./textures";

// The 3D photo album. Loaded only when its section comes near (see Album.jsx).
//
// Kept light for many photos: every page shares one geometry; a page's
// collage is drawn (and its photos fetched) only when it is within a couple of
// turns of the open spread, and freed again once it's further away; it renders
// only while on screen; and phones and tablets go without shadows.

const PAGE_W = 1.28;
const PAGE_H = 1.71;
const PAGE_D = 0.002;
const GAP = 0.003; // space between sheets in the stack
// The book lies back at this angle (radians), as if resting on a table. On
// phones it stands up nearer to facing the screen, so the photos read bigger.
const TILT = -0.55;
const PHONE_TILT = -0.22;
// How far below the book the "table" catching its shadow sits.
const TABLE_Z = -0.08;
// The camera aims this far above the book's centre, so the book sits low in
// its frame with room above for a page lifting as it turns.
const LOOK_Y = 0.2;
const SEGMENTS = 30;
// Which faces get their collage drawn: within this many turns of the open spread.
const NEAR = 2;

// Drawing a collage and sending it to the GPU can cost a frame or two, so it
// waits until the book is still (no page turning), then goes one page at a time.
let stillAt = 0;
const jobs = [];
let busy = false;
const pump = () => {
  if (busy || !jobs.length) return;
  const wait = stillAt - performance.now();
  if (wait > 0) return void setTimeout(pump, wait);
  busy = true;
  jobs.shift()().finally(() => {
    busy = false;
    requestAnimationFrame(() => setTimeout(pump, 0));
  });
};
const whenStill = (job) => {
  jobs.push(job);
  pump();
};

// The book is only drawn while something on it moves: until `drawUntil`, after
// each turn (and on demand otherwise, e.g. when a collage arrives). Sitting
// still it costs nothing, which leaves the phone free to scroll the page.
let drawUntil = 0;
const keepDrawing = (ms) => (drawUntil = Math.max(drawUntil, performance.now() + ms));

// How the pages bend as they turn (after Wawa Sensei's book).
const INSIDE_CURVE = 0.18;
const OUTSIDE_CURVE = 0.05;
const TURNING_CURVE = 0.055;
// How long the curl of a turning page lasts (ms), and how quickly a page eases
// toward where it's going (higher is snappier). Slow and soft, like real paper.
const TURN_MS = 1000;
const TURN_EASE = 2.6;

/** A thin box split into strips along its width, skinned to a chain of bones. */
const makeGeometry = (w, h, d) => {
  const g = new BoxGeometry(w, h, d, SEGMENTS, 2);
  g.translate(w / 2, 0, 0);
  const seg = w / SEGMENTS;
  const pos = g.attributes.position;
  const v = new Vector3();
  const index = [];
  const weight = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(v.x / seg)));
    const t = (v.x - k * seg) / seg;
    index.push(k, k + 1, 0, 0);
    weight.push(1 - t, t, 0, 0);
  }
  g.setAttribute("skinIndex", new Uint16BufferAttribute(index, 4));
  g.setAttribute("skinWeight", new Float32BufferAttribute(weight, 4));
  return g;
};

// Shared by every page.
let shared;
const getShared = () => {
  if (!shared) {
    const paperEdge = new MeshStandardMaterial({ color: new Color("#cdb994"), roughness: 0.9 });
    const clothEdge = new MeshStandardMaterial({ color: new Color("#3a4a1f"), roughness: 0.85 });
    shared = {
      page: makeGeometry(PAGE_W, PAGE_H, PAGE_D),
      paperEdges: [paperEdge, paperEdge, paperEdge, paperEdge],
      clothEdges: [clothEdge, clothEdge, clothEdge, clothEdge],
    };
  }
  return shared;
};

// A soft satin sheen on the pages, like photo-album paper.
const faceMaterial = (map) => new MeshStandardMaterial({ map, roughness: 0.5 });
const coverMaterial = ({ map, bumpMap, roughMetal }) =>
  new MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 2.2,
    roughnessMap: roughMetal,
    metalnessMap: roughMetal,
    roughness: 1,
    metalness: 1,
  });

/** One sheet of the book, bending as it turns (the covers are soft and bend too). */
const Page = ({ number, spec, page, opened, bookClosed }) => {
  const group = useRef();
  const turnedAt = useRef(0);
  const lastOpened = useRef(opened);
  const cover = spec.kind === "cover";

  const mesh = useMemo(() => {
    const s = getShared();
    const seg = PAGE_W / SEGMENTS;
    const bones = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const bone = new Bone();
      bone.position.x = i === 0 ? 0 : seg;
      if (i > 0) bones[i - 1].add(bone);
      bones.push(bone);
    }
    const m = new SkinnedMesh(s.page, [
      ...(cover ? s.clothEdges : s.paperEdges),
      spec.front(),
      spec.back(),
    ]);
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.add(bones[0]);
    m.bind(new Skeleton(bones));
    return m;
  }, [cover, spec]);

  // Free this sheet's own materials and textures when it goes away.
  useEffect(
    () => () => {
      [4, 5].forEach((i) => {
        mesh.material[i].map?.dispose();
        mesh.material[i].dispose();
      });
      mesh.skeleton.dispose();
    },
    [mesh]
  );

  // Collage faces: draw them when near the open spread, free them when not.
  const near = Math.abs(number - page) <= NEAR;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    const loaded = [];
    [
      [4, spec.frontFace, true],
      [5, spec.backFace, false],
    ].forEach(([slot, face, spineOnLeft]) => {
      if (!face) return;
      whenStill(() =>
        cancelled
          ? Promise.resolve()
          : loadCollagePage(face.photos, face.layout, spineOnLeft)
              .then((tex) => {
                if (cancelled) return tex.dispose();
                // Send it to the GPU now, rather than in the middle of a frame.
                gl.initTexture(tex);
                const mat = mesh.material[slot];
                mat.map = tex;
                mat.needsUpdate = true;
                loaded.push([slot, tex]);
                invalidate();
              })
              .catch(() => {})
      );
    });
    return () => {
      cancelled = true;
      loaded.forEach(([slot, tex]) => {
        const mat = mesh.material[slot];
        mat.map = slot === 4 ? spec.blankFront : spec.blankBack;
        mat.needsUpdate = true;
        tex.dispose();
      });
      invalidate();
    };
  }, [near, mesh, spec, gl, invalidate]);

  useFrame((_, dt) => {
    // The book draws only while something moves (see keepDrawing), so the first
    // frame after a pause can report a long gap: cap it, or that frame jumps.
    const delta = Math.min(dt, 1 / 30);
    if (!group.current) return;
    if (lastOpened.current !== opened) {
      turnedAt.current = performance.now();
      lastOpened.current = opened;
    }
    const sinceTurn = performance.now() - turnedAt.current;
    const turning = Math.sin((Math.min(TURN_MS, sinceTurn) / TURN_MS) * Math.PI);
    // This sheet is the one being turned (until it has well and truly landed).
    // The others only ease between the closed and open book's shapes.
    const inFlight = sinceTurn < TURN_MS * 2.5;
    // The covers are stiffer than the pages: they swing without the paper's
    // curl and corner droop.
    const curl = cover ? TURNING_CURVE * 0.15 : TURNING_CURVE;

    let target = opened ? -Math.PI / 2 : Math.PI / 2;
    if (!bookClosed) target += MathUtils.degToRad(number * 0.8);

    const bones = mesh.skeleton.bones;
    // Running totals along the sheet: how far each strip has turned in all,
    // now and once the sheet is lying at rest. No strip of the sheet being
    // turned may sink past its resting place, or it would pass through the
    // sheet already lying there (the curled edge used to dip under it as the
    // page landed).
    let total = 0;
    let restTotal = 0;
    const side = Math.sign(target);
    for (let i = 0; i < bones.length; i++) {
      const node = i === 0 ? group.current : bones[i];
      const inside = i < 8 ? Math.sin(i * 0.2 + 0.25) : 0;
      const outside = i >= 8 ? Math.cos(i * 0.3 + 0.09) : 0;
      const turnBend = Math.sin(i * Math.PI * (1 / bones.length)) * turning;
      let rest = INSIDE_CURVE * inside * target - OUTSIDE_CURVE * outside * target;
      let angle = rest + curl * turnBend * target;
      let fold = MathUtils.degToRad(Math.sign(target) * 2);
      if (bookClosed) {
        rest = angle = i === 0 ? target : 0;
        fold = 0;
      }
      if (cover) fold = 0;
      restTotal += rest;
      let y = MathUtils.damp(node.rotation.y, angle, TURN_EASE, delta);
      if (inFlight && (total + y - restTotal) * side > 0) y = restTotal - total;
      node.rotation.y = y;
      total += y;
      const foldAmount = i > 8 ? Math.sin(i * Math.PI * (1 / bones.length) - 0.5) * turning : 0;
      // The slight corner droop of a page in the air, gone by the time this
      // strip comes down onto the pile, so its corners can't dip through either.
      const air = inFlight ? Math.min(1, Math.abs(total - restTotal) / 0.6) : 1;
      const x = MathUtils.damp(node.rotation.x, fold * foldAmount, TURN_EASE * 1.3, delta);
      const maxX = Math.abs(fold) * air;
      node.rotation.x = MathUtils.clamp(x, -maxX, maxX);
    }
  });

  return (
    <group ref={group}>
      <primitive object={mesh} position-z={(page - number) * GAP} />
    </group>
  );
};

/** The sheets, stepping through one turn at a time toward the requested page. */
const Book = ({ specs, page, phone, active }) => {
  const [shown, setShown] = useState(page);
  const invalidate = useThree((s) => s.invalidate);
  // While pages are turning, new collages wait (see whenStill), and the book
  // keeps drawing until the page (and the camera) have settled.
  useEffect(() => {
    stillAt = performance.now() + TURN_MS * 1.3;
    keepDrawing(TURN_MS * 3);
    invalidate();
  }, [shown, invalidate]);
  useEffect(() => {
    if (page !== shown) keepDrawing(TURN_MS * 3);
    invalidate();
  }, [page, shown, active, invalidate]);
  useEffect(() => {
    if (shown === page) return;
    const id = setTimeout(
      () => setShown((p) => p + Math.sign(page - p)),
      Math.abs(page - shown) > 2 ? 120 : 260
    );
    return () => clearTimeout(id);
  }, [page, shown]);

  // Keep the visible part centred: just the cover when closed, both pages when open.
  // The book stays put (no floating); it only glides sideways to keep what's
  // showing centred, and the camera eases in on the closed cover.
  const slide = useRef();
  const { camera, size } = useThree();
  const closed = shown === 0 || shown === specs.length;
  // Start already framed, without a glide in.
  useEffect(() => {
    camera.position.set(0, 0.25 + LOOK_Y, fitDistance(camera, size, !closed, phone));
    camera.lookAt(0, LOOK_Y, 0);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, size]);
  useFrame((_, dt) => {
    // The book draws only while something moves (see keepDrawing), so the first
    // frame after a pause can report a long gap: cap it, or that frame jumps.
    const delta = Math.min(dt, 1 / 30);
    if (performance.now() < drawUntil) invalidate();
    const x = shown === 0 ? -PAGE_W / 2 : shown === specs.length ? PAGE_W / 2 : 0;
    slide.current.position.x = MathUtils.damp(slide.current.position.x, x, 4, delta);
    camera.position.z = MathUtils.damp(camera.position.z, fitDistance(camera, size, !closed, phone), 3, delta);
  });

  return (
    <group rotation-x={phone ? PHONE_TILT : TILT}>
      {/* The surface the book rests on: invisible, it only catches the shadows. */}
      <mesh position-z={TABLE_Z} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <shadowMaterial transparent opacity={0.28} />
      </mesh>
      <group ref={slide} position-x={-PAGE_W / 2}>
        <group rotation-y={-Math.PI / 2}>
          {specs.map((spec, i) => (
            <Page
              key={i}
              number={i}
              spec={spec}
              page={shown}
              opened={shown > i}
              bookClosed={shown === 0 || shown === specs.length}
            />
          ))}
        </group>
      </group>
    </group>
  );
};

/** Soft studio reflections, so the gold of the monogram catches the light. */
const Studio = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    setAnisotropy(gl.capabilities.getMaxAnisotropy());
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

/**
 * How far the camera sits to fit the book in the canvas: both pages when it's
 * open, just the cover when it's closed (so on a narrow phone screen the
 * closed book fills the frame, and the camera eases back as it opens).
 */
// The canvas reaches past the book's box by this much on each side (as a
// fraction of the box), so a page lifting off the book as it turns is never
// cut off at the canvas edge. Keep in step with the canvas inset in Album.jsx.
export const OVERSCAN_X = 0.12;
export const OVERSCAN_Y = 0.45;

const fitDistance = (camera, size, open, phone) => {
  // Fit the book to the box, not the whole (larger) canvas.
  const boxW = size.width / (1 + 2 * OVERSCAN_X);
  const boxH = size.height / (1 + 2 * OVERSCAN_Y);
  // The book leans back, so it looks a little shorter than it is; the extra is
  // headroom above it for a page standing up mid-turn (see LOOK_Y).
  const needH = PAGE_H * 1.22;
  // On phones the open book fills the screen's width. (It leans back, so its
  // near edge looks wider than it is: this leaves just a hair to spare there.)
  const needW = PAGE_W * (open ? (phone ? 1.84 : 2.2) : 1.35);
  const boxVisibleH = Math.max(needH, needW / (boxW / boxH));
  const visibleH = boxVisibleH * (1 + 2 * OVERSCAN_Y);
  return visibleH / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
};

/** Builds the sheets: cover, the collage pages (two faces per sheet), back cover. */
const useSpecs = (faces) =>
  useMemo(() => {
    const blankFront = makeBlankPage(true);
    const blankBack = makeBlankPage(false);
    const sheets = [
      {
        kind: "cover",
        front: () => coverMaterial(makeCover()),
        back: () => faceMaterial(makeEndpaper(false)),
      },
    ];
    for (let i = 0; i < faces.length; i += 2) {
      sheets.push({
        kind: "page",
        frontFace: faces[i],
        backFace: faces[i + 1],
        blankFront,
        blankBack,
        front: () => faceMaterial(blankFront),
        back: () => faceMaterial(blankBack),
      });
    }
    sheets.push({
      kind: "cover",
      front: () => faceMaterial(makeEndpaper(true)),
      back: () => coverMaterial(makeCover({ logoWidth: 0.2, logoY: 0.84, withFrame: false })),
    });
    return sheets;
  }, [faces]);

/**
 * Compiles the book's shaders in the background before its first draw. On
 * some graphics chips compiling them is slow, and done during a draw it held
 * up the GPU (and so the whole page) for a second or more.
 */
const Warmup = ({ onReady }) => {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let cancelled = false;
    // A frame later, so every sheet and the studio lighting are in the scene.
    const id = requestAnimationFrame(() => {
      gl.compileAsync(scene, camera)
        .catch(() => {})
        .then(() => {
          if (cancelled) return;
          onReady();
          // The first draw, and a moment more while the pages settle in.
          keepDrawing(TURN_MS * 2);
          requestAnimationFrame(() => invalidate());
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [gl, scene, camera, invalidate, onReady]);
  return null;
};

export const BookScene = ({ faces, page, active, lite, phone }) => {
  // Set before any page is drawn: full detail unless this is a phone, where
  // the book (and so each page) is too small on screen to need it.
  useState(() => setPageDetail(!phone));
  const specs = useSpecs(faces);
  const [warm, setWarm] = useState(false);
  const onWarm = useCallback(() => setWarm(true), []);
  return (
    <Canvas
      // Nothing is drawn until the shaders are ready. Then it draws once (so
      // the first draw is done early, at a quiet moment), and after that only
      // while a page turns (see keepDrawing).
      frameloop={warm ? "demand" : "never"}
      dpr={phone ? [1, 3] : lite ? [1, 1.75] : [1, 2]}
      shadows={!lite}
      camera={{ fov: 32, near: 0.1, far: 50, position: [0, 0, 6] }}
      // Phones draw at their full (3x) density, where edge smoothing is wasted
      // work: it's off there.
      gl={{ antialias: !phone, powerPreference: "high-performance" }}
      // Pages are turned from the DOM (Album.jsx), so the canvas never takes clicks.
      style={{ pointerEvents: "none" }}
      // Neutral tone mapping keeps the burgundy and the cream true to colour.
      onCreated={({ gl }) => (gl.toneMapping = NeutralToneMapping)}
    >
      <Studio />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[1.8, 3.2, 3]}
        intensity={1.35}
        castShadow={!lite}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
        shadow-radius={4}
      />
      <Book specs={specs} page={page} phone={phone} active={active} />
      <Warmup onReady={onWarm} />
    </Canvas>
  );
};

export default BookScene;
