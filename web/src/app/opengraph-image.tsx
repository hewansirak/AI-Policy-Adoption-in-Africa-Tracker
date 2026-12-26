import { ImageResponse } from "next/og";
import { STATUSES, statusRank, type Colour } from "@tracker/shared";
import { countries, shapes } from "@/lib/data";

// The picture shown when someone shares a link. It cannot read the theme, so the map's colours are written here too.
const COLOURS: Record<Colour, string> = { s0: "#9a9cab", s1: "#17259a", s2: "#3f57de", s3: "#7c90f8", s4: "#adbbfd", s5: "#f7c65b", s6: "#d9dff4" };

export const alt = "A map of Africa, coloured by how far each country has got with a national AI policy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Picture() {
  const published = countries.filter(c => c.status === "Published").length;
  const map = shapes.map(s => {
    const country = countries.find(c => c.country === s.name);
    const look = `fill="${COLOURS[country ? STATUSES[statusRank(country.status)]?.colour ?? "s0" : "s0"]}" stroke="#fff"`;
    return s.dot ? `<circle cx="${s.x}" cy="${s.y}" r="7" ${look}/>` : `<path d="${s.d}" ${look}/>`;
  }).join("");
  const source = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">${map}</svg>`).toString("base64")}`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", color: "#10163a", padding: "0 30px 0 64px" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
        <div style={{ fontSize: 62, lineHeight: 1.05, letterSpacing: -2 }}>{`${published} of ${countries.length} African countries have published a national AI policy`}</div>
        <div style={{ fontSize: 28, marginTop: 32, color: "#525a80" }}>African AI policy tracker</div>
      </div>
      <img src={source} alt="" width={570} height={570} />
    </div>,
    size,
  );
}
