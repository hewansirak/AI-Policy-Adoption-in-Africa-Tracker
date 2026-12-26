// The raised map on the front page, drawn with three.js. Heights and colours come from the data.
import {
  AmbientLight, BufferGeometry, CircleGeometry, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments,
  Mesh, MeshLambertMaterial, PerspectiveCamera, PointLight, Raycaster, Scene, ShadowMaterial, ShapePath, Vector2, Vector3, VSMShadowMap, WebGLRenderer,
} from "three";
import type { Colour, Place, Shape } from "@tracker/shared";

/** The map is drawn on a square of this size. REACH is how far it goes from its middle once it is tilted. */
const SIZE = 640, REACH = 330, DEPTH = 44, FLAT = 3;
const FIELD_OF_VIEW = 20, TILT = 0.6;

export type Palette = Record<Colour | "edge" | "shadow", string>;

export interface Relief {
  show: (places: Place[], turn: number) => void;
  paint: (palette: Palette) => void;
  resize: (width: number, height: number) => void;
  /** Moves the light. Both numbers go from -1 to 1. */
  light: (x: number, y: number) => void;
  /** The index of the shape under a point, or -1. */
  pick: (x: number, y: number) => number;
  hover: (index: number) => void;
  dispose: () => void;
}

/** Reads a path made of M, L and Z. The middle of the map becomes the middle of the scene. */
function readPath(d: string): Vector2[][] {
  return d.split("M").filter(Boolean).map(part =>
    part.replace("Z", "").split("L").map(point => {
      const [x = 0, y = 0] = point.split(",").map(Number);
      return new Vector2(x - SIZE / 2, SIZE / 2 - y);
    }));
}

function outline(rings: Vector2[][]): BufferGeometry {
  const points = rings.flatMap(ring => ring.flatMap((p, i) => {
    const next = ring[(i + 1) % ring.length] ?? p;
    return [p.x, p.y, 1.004, next.x, next.y, 1.004];
  }));
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
}

function solid(shape: Shape): { body: BufferGeometry; edge: BufferGeometry } {
  const rings = shape.dot
    ? [Array.from({ length: 28 }, (_, i) => new Vector2(shape.x - SIZE / 2 + 8 * Math.cos((i / 14) * Math.PI), SIZE / 2 - shape.y + 8 * Math.sin((i / 14) * Math.PI)))]
    : readPath(shape.d);
  const path = new ShapePath();
  for (const [first, ...rest] of rings) {
    if (!first) continue;
    path.moveTo(first.x, first.y);
    for (const p of rest) path.lineTo(p.x, p.y);
  }
  return { body: new ExtrudeGeometry(path.toShapes(), { depth: 1, bevelEnabled: false }), edge: outline(rings) };
}

// The names of programs that draw 3D pictures without a graphics chip. They would hold up the whole page.
const NO_CHIP = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const SLOW = 250, SLOW_FRAMES = 4;

function hasChip(renderer: WebGLRenderer): boolean {
  const context = renderer.getContext(), names = context.getExtension("WEBGL_debug_renderer_info");
  return !names || !NO_CHIP.test(String(context.getParameter(names.UNMASKED_RENDERER_WEBGL)));
}

/** Fails without a graphics chip, and calls "giveUp" if drawing turns out to be slow. The flat map stays there instead. */
export function createRelief(canvas: HTMLCanvasElement, shapes: Shape[], still: boolean, giveUp: () => void): Relief {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  if (!hasChip(renderer)) {
    renderer.dispose();
    throw new Error("No graphics chip");
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 100, 6000), table = new Group();
  scene.add(table);

  const sun = new DirectionalLight(0xffffff, 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 16;
  sun.shadow.normalBias = 1;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -470, right: 470, top: 470, bottom: -470, near: 100, far: 2200 });
  scene.add(sun, sun.target, new AmbientLight(0xe3e8ff, 1.75));

  // A soft light that stays near the pointer.
  const lamp = new PointLight(0xffffff, 0, 420, 0.6);
  scene.add(lamp);

  // The map stands on the page itself: the floor shows nothing but the shadows.
  const floorMaterial = new ShadowMaterial({ transparent: true, opacity: 0.2 });
  const floor = new Mesh(new CircleGeometry(REACH * 2, 64), floorMaterial);
  floor.receiveShadow = true;
  table.add(floor);

  const edgeMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.8 });
  const countries = shapes.map((shape, index) => {
    const { body, edge } = solid(shape);
    const material = new MeshLambertMaterial();
    const mesh = new Mesh(body, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.scale.z = FLAT;
    mesh.userData.index = index;
    mesh.add(new LineSegments(edge, edgeMaterial));
    table.add(mesh);
    return { mesh, material, height: FLAT, colour: new Color(), delay: 0 };
  });

  let palette: Palette | undefined, places: Place[] = [], hovered = -1, frame = 0, first = true, before = 0, slow = 0;
  const aim = new Vector2(-0.35, 0.45), at = aim.clone();
  let turn = 0, wantedTurn = 0;

  const place = () => {
    sun.position.set(at.x * 620, at.y * 620, 900);
    table.rotation.set(-TILT + at.y * 0.02, 0, 0);
    table.rotateZ(turn + at.x * 0.03);
    // The light turns with the table, so the shadows keep their length.
    sun.position.applyEuler(table.rotation);
    lamp.position.set(at.x * 430, at.y * 430, 130).applyEuler(table.rotation);
  };

  const tick = (now: number) => {
    slow = now - before > SLOW ? slow + 1 : 0;
    if (slow >= SLOW_FRAMES) return giveUp();
    const step = Math.min((now - before) / 1000 || 0.016, 0.25);
    before = now;
    const move = still ? 1 : 1 - Math.exp(-step * 5);
    let moving = false;
    const near = (from: number, to: number) => {
      if (Math.abs(to - from) < 0.002) return to;
      moving = true;
      return from + (to - from) * move;
    };
    countries.forEach((c, i) => {
      if (c.delay > 0 && !still) { c.delay -= step; moving = true; return; }
      const wanted = c.height + (i === hovered ? 7 : 0);
      c.mesh.scale.z = near(c.mesh.scale.z, wanted);
      if (Math.abs(c.material.color.r - c.colour.r) + Math.abs(c.material.color.g - c.colour.g) + Math.abs(c.material.color.b - c.colour.b) > 0.004) {
        c.material.color.lerp(c.colour, move);
        moving = true;
      } else c.material.color.copy(c.colour);
    });
    at.set(near(at.x, aim.x), near(at.y, aim.y));
    turn = near(turn, wantedTurn);
    place();
    renderer.render(scene, camera);
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const recolour = () => {
    places.forEach((p, i) => {
      const c = countries[i];
      if (c && palette) c.colour.set(palette[p.colour]);
    });
    wake();
  };

  const caster = new Raycaster(), pointer = new Vector2();
  return {
    show(next, angle) {
      places = next;
      wantedTurn = angle;
      next.forEach((p, i) => {
        const c = countries[i];
        if (!c) return;
        c.height = FLAT + p.height * DEPTH;
        // The first time, countries rise one after another, from west to east.
        c.delay = first ? 0.15 + ((c.mesh.geometry.boundingSphere?.center.x ?? 0) + SIZE / 2) / SIZE * 0.9 : 0;
      });
      recolour();
      if (first && palette) countries.forEach(c => c.material.color.set(palette?.s6 ?? ""));
      first = false;
    },
    paint(next) {
      palette = next;
      floorMaterial.color.set(next.shadow);
      edgeMaterial.color.set(next.edge);
      recolour();
    },
    resize(width, height) {
      const pixels = Math.min(devicePixelRatio, 2);
      renderer.setPixelRatio(pixels);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const half = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));
      // The whole map always fits: across in a narrow space, and up and down in a wide one.
      const distance = Math.max((REACH * 1.08) / (half * camera.aspect), (REACH * 0.94) / half);
      camera.position.set(0, 0, distance);
      camera.lookAt(new Vector3(0, 0, 0));
      camera.updateProjectionMatrix();
      wake();
    },
    light(x, y) {
      lamp.intensity = 14;
      aim.set(x * 0.8, y * 0.8);
      wake();
    },
    pick(x, y) {
      caster.setFromCamera(pointer.set(x, y), camera);
      const hit = caster.intersectObjects(countries.map(c => c.mesh), false)[0];
      return typeof hit?.object.userData.index === "number" ? hit.object.userData.index : -1;
    },
    hover(index) {
      if (index === hovered) return;
      hovered = index;
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse(object => {
        if (object instanceof Mesh || object instanceof LineSegments) {
          object.geometry.dispose();
          for (const material of [object.material].flat()) material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
