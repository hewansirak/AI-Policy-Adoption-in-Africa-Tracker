"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { slugify, type Colour, type Place, type Shape } from "@tracker/shared";
import { BACKGROUND } from "@/lib/palette";
import type { Palette, Relief as Drawing } from "@/lib/relief-scene";
import { FlatMap } from "./flat-map";

const COLOURS = Object.keys(BACKGROUND) as Colour[];

/** Reads the theme's colours from the page, so they are set in one place only. */
function readPalette(box: HTMLElement): Palette {
  const probe = document.createElement("i");
  box.append(probe);
  const read = (name: string) => {
    probe.className = name;
    return getComputedStyle(probe).backgroundColor;
  };
  const palette = { ...Object.fromEntries(COLOURS.map(c => [c, read(BACKGROUND[c])])), edge: read("bg-page"), shadow: read("bg-sea") } as Palette;
  probe.remove();
  return palette;
}

interface Props {
  shapes: Shape[];
  places: Place[];
  /** How far the map is turned, in radians. */
  turn: number;
}

/** The raised map. It follows the pointer with its light, and a country opens when it is chosen. */
export function Relief({ shapes, places, turn }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), drawing = useRef<Drawing>(null);
  const now = useRef({ places, turn });
  const [ready, setReady] = useState(false);
  const [tip, setTip] = useState<{ index: number; x: number; y: number } | null>(null);
  const router = useRouter();

  useEffect(() => {
    now.current = { places, turn };
    drawing.current?.show(places, turn);
  }, [places, turn]);

  useEffect(() => {
    const frame = box.current, surface = canvas.current;
    if (!frame || !surface) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stopped = false, observer: ResizeObserver | undefined;

    void import("@/lib/relief-scene").then(({ createRelief }) => {
      if (stopped) return;
      const made = createRelief(surface, shapes, still, () => {
        observer?.disconnect();
        drawing.current?.dispose();
        drawing.current = null;
        setReady(false);
      });
      drawing.current = made;
      made.paint(readPalette(frame));
      made.show(now.current.places, now.current.turn);
      observer = new ResizeObserver(() => made.resize(frame.clientWidth, frame.clientHeight));
      observer.observe(frame);
      setReady(true);
    }).catch(() => { /* Without 3D graphics, the plain map stays. */ });

    return () => {
      stopped = true;
      observer?.disconnect();
      drawing.current?.dispose();
      drawing.current = null;
    };
  }, [shapes]);

  const find = (event: PointerEvent) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - left, y = event.clientY - top;
    return { x, y, across: (x / width) * 2 - 1, up: 1 - (y / height) * 2 };
  };

  const follow = (event: PointerEvent) => {
    const { x, y, across, up } = find(event);
    if (event.pointerType !== "mouse") return;
    drawing.current?.light(across, up);
    const index = drawing.current?.pick(across, up) ?? -1;
    drawing.current?.hover(index);
    setTip(index < 0 ? null : { index, x, y });
  };

  const leave = () => {
    drawing.current?.hover(-1);
    setTip(null);
  };

  const open = (event: PointerEvent) => {
    const { across, up } = find(event);
    const shape = shapes[drawing.current?.pick(across, up) ?? -1];
    if (shape) router.push(`/countries/${slugify(shape.name)}`);
  };

  const shown = tip && shapes[tip.index];
  return (
    <div ref={box} className={`relative size-full touch-pan-y ${shown ? "cursor-pointer" : ""}`} onPointerMove={follow} onPointerLeave={leave} onClick={event => open(event as unknown as PointerEvent)}>
      <div className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}>
        <div className="h-[82%] w-full"><FlatMap shapes={shapes} places={places} className="size-full" /></div>
      </div>
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? "" : "opacity-0"}`} />
      {shown && (
        <p className="pointer-events-none absolute z-10 max-w-60 rounded-lg bg-ink px-3 py-2 text-sm/snug text-page" style={{ left: tip.x + 16, top: tip.y + 18 }}>
          <b className="block font-semibold">{shown.name}</b>{places[tip.index]?.tell}
        </p>
      )}
    </div>
  );
}
