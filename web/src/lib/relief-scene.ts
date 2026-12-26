// The raised map on the front page, drawn with three.js. Heights and colours come from the data.
import {
  AmbientLight, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PointLight, Raycaster, Scene, ShapePath, Vector2, Vector3, VSMShadowMap, WebGLRenderer,
} from "three";
import type { Colour, Place, Shape } from "@tracker/shared";

/** The map is drawn on a square of this size, and stands on a round plate. */
const SIZE = 640, PLATE = 356, DEPTH = 44, FLAT = 3;
const FIELD_OF_VIEW = 20, TILT = 0.6;

export type Palette = Record<Colour | "plate" | "under" | "edge", string>;

export interface Relief {
  show: (places: Place[], turn: number) => void;
  paint: (palette: Palette, dark: boolean) => void;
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

export function createRelief(canvas: HTMLCanvasElement, shapes: Shape[], still: boolean): Relief {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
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

  const plateMaterial = new MeshLambertMaterial();
  const plate = new Mesh(new CylinderGeometry(PLATE, PLATE, 7, 200), plateMaterial);
  plate.rotation.x = Math.PI / 2;
  plate.position.z = -3.5;
  plate.receiveShadow = true;
  // A soft second edge under the plate, away from the light.
  const underMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.45 });
  const under = new Mesh(new CircleGeometry(PLATE, 200), underMaterial);
  under.position.set(6, -14, -20);
  table.add(plate, under);

  const edgeMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.7 });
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

  let palette: Palette | undefined, places: Place[] = [], hovered = -1, frame = 0, first = true, before = 0;
  const aim = new Vector2(-0.35, 0.45), at = aim.clone();
  let turn = 0, wantedTurn = 0;

  const place = () => {
    sun.position.set(at.x * 620, at.y * 620, 900);
    table.rotation.set(-TILT + at.y * 0.02, 0, 0);
    table.rotateZ(turn + at.x * 0.03);
    // The light turns with the table, so the shadows stay on the plate.
    sun.position.applyEuler(table.rotation);
    lamp.position.set(at.x * 430, at.y * 430, 130).applyEuler(table.rotation);
  };

  const tick = (now: number) => {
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
    paint(next, dark) {
      palette = next;
      plateMaterial.color.set(next.plate);
      underMaterial.color.set(next.under);
      edgeMaterial.color.set(next.edge);
      edgeMaterial.opacity = dark ? 0.45 : 0.8;
      recolour();
    },
    resize(width, height) {
      const pixels = Math.min(devicePixelRatio, 2);
      renderer.setPixelRatio(pixels);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const half = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));
      // The plate always fits: across in a narrow space, and up and down in a wide one.
      const distance = Math.max((PLATE * 1.06) / (half * camera.aspect), (PLATE * 0.95) / half);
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
