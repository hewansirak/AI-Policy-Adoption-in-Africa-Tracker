"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type PointerEvent } from "react";
import { findLayer, LAYER_MENU, LAYERS, slugify, type Layer, type MapFacts, type Shape } from "@tracker/shared";
import { BACKGROUND, FILL, LETTERS } from "@/lib/palette";
import { FIELD, LINK } from "@/lib/styles";

interface Props {
  shapes: Shape[];
  countries: MapFacts[];
}

/** Keeps the choice in the address, so it can be shared and the back button works. */
function remember(layer: string, show = "") {
  const words = new URLSearchParams({ map: layer, ...(show && { show }) });
  window.history.replaceState(null, "", `?${words}`);
}

/** The map and its key, as chosen in the address: "/?map=law&show=Law adopted". */
export function ExploreMap(props: Props) {
  const words = useSearchParams();
  return <MapAndKey {...props} layer={findLayer(words.get("map") ?? "")} picked={words.get("show") ?? ""} />;
}

export function MapAndKey({ shapes, countries, layer = LAYERS[0] as Layer, picked = "" }: Props & { layer?: Layer; picked?: string }) {
  const router = useRouter();
  const [tip, setTip] = useState<{ country: MapFacts; x: number; y: number } | null>(null);
  const bySlug = new Map(countries.map(c => [c.slug, c]));
  const count = (name: string) => countries.filter(c => layer.of(c) === name).length;
  const names = countries.map(c => c.country).sort((a, b) => a.localeCompare(b, "en"));

  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const slug = event.pointerType === "mouse" ? (event.target as Element).closest<HTMLElement>("[data-country]")?.dataset.country : undefined;
    const country = slug && bySlug.get(slug);
    setTip(country ? { country, x: event.clientX, y: event.clientY } : null);
  };

  return (
    <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div className="lg:pt-4">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <label className="block text-sm text-soft">Colour the map by
            <select id="layer" className={FIELD} value={layer.id} onChange={event => remember(event.target.value)}>
              {LAYER_MENU.map(([heading, ids]) => (
                <optgroup key={heading} label={heading}>{ids.map(id => <option key={id} value={id}>{findLayer(id)?.name}</option>)}</optgroup>
              ))}
            </select>
          </label>
          <label className="block text-sm text-soft">Go to a country
            <select id="jump" className={FIELD} value="" onChange={event => router.push(`/countries/${event.target.value}`)}>
              <option value="">Choose a country</option>
              {names.map(name => <option key={name} value={slugify(name)}>{name}</option>)}
            </select>
          </label>
        </div>
        <ul className="mt-8 border-t border-line" aria-label="Show one group on the map">
          {layer.groups.map(({ name, colour }) => (
            <li key={name} className="border-b border-line">
              <button type="button" aria-pressed={name === picked} onClick={() => remember(layer.id, name === picked ? "" : name)}
                className="flex w-full cursor-pointer items-center gap-3 py-3 text-left outline-focus transition-[padding,background-color] duration-200 hover:bg-hover hover:px-3 focus-visible:outline-3 aria-pressed:bg-hover aria-pressed:px-3">
                <i className={`size-4 shrink-0 rounded-[4px] ring-1 ring-soft/40 ${BACKGROUND[colour]}`} />
                <span className="flex-1">{name}</span>
                <b className="font-semibold tabular-nums">{count(name)}</b>
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="mt-4 min-h-6">
          {picked && <Link className={LINK} href={`/countries?group=${encodeURIComponent(`${layer.id}:${picked}`)}`}>See {count(picked) === 1 ? "this country" : `these ${count(picked)} countries`} in the list</Link>}
        </p>
        <div className="mt-2 max-w-[52ch] space-y-2 text-sm text-soft">
          {layer.note && <p>{layer.note}</p>}
          <p>Shapes are simplified and do not express a view on borders.</p>
        </div>
      </div>
      <svg id="map" viewBox="0 0 640 640" role="group" aria-label="Map of Africa. Choose a country to open it." className="w-full scroll-mt-28 select-none" onPointerMove={follow} onPointerLeave={() => setTip(null)}>
        {/* Larger invisible targets, drawn under the countries, so small islands are easy to tap. */}
        {shapes.map(s => s.dot && <circle key={s.name} cx={s.x} cy={s.y} r="36" className="cursor-pointer fill-transparent" data-country={slugify(s.name)} onClick={() => router.push(`/countries/${slugify(s.name)}`)} />)}
        {[...shapes].sort((a, b) => (a.dot ?? 0) - (b.dot ?? 0)).map(s => {
          const slug = slugify(s.name), country = bySlug.get(slug);
          if (!country) return null;
          const group = layer.of(country), colour = layer.groups.find(g => g.name === group)?.colour ?? "s0";
          const look = `stroke-page transition-[fill,opacity] duration-300 group-hover:stroke-ink group-focus-visible:stroke-focus group-focus-visible:stroke-3 ${FILL[colour]} ${picked && picked !== group ? "opacity-20" : ""}`;
          return (
            <Link key={s.name} href={`/countries/${slug}`} prefetch={false} data-country={slug} aria-label={`${s.name}: ${layer.tell?.(country) ?? group}`} className="group outline-none hover:relative">
              {s.dot ? <circle cx={s.x} cy={s.y} r="7" className={look} /> : <path d={s.d} className={look} />}
              {s.label && <text x={s.lx} y={s.ly} textAnchor="middle" aria-hidden="true" className={`pointer-events-none text-[9.5px] font-medium max-sm:hidden ${LETTERS[colour]} ${picked && picked !== group ? "opacity-0" : ""}`}>{s.label}</text>}
            </Link>
          );
        })}
      </svg>
      {tip && (
        <p className="pointer-events-none fixed z-40 max-w-60 rounded-lg bg-ink px-3 py-2 text-sm/snug text-page" style={{ left: tip.x + 16, top: tip.y + 18 }}>
          <b className="block font-semibold">{tip.country.country}</b>{layer.tell?.(tip.country) ?? layer.of(tip.country)}
        </p>
      )}
    </div>
  );
}
