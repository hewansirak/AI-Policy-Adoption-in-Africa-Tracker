// Fetches the latest World Bank figures into data/context.json. Run: npm run figures
import fs from "node:fs";

// Field in context.json: the World Bank code, and the oldest year still worth showing.
const INDICATORS = {
  electricity: ["EG.ELC.ACCS.ZS", 2018],
  mobile: ["IT.CEL.SETS.P2", 2018],
  broadband: ["IT.NET.BBND.P2", 2018],
  research: ["GB.XPD.RSDV.GD.ZS", 2015],
  articles: ["IP.JRN.ARTC.SC", 2018],
  tertiary: ["SE.TER.ENRR", 2018],
  literacy: ["SE.ADT.LITR.ZS", 2018],
};

// The World Bank's three-letter codes. It has none for the Sahrawi Republic.
const CODES = {
  "Algeria": "DZA", "Angola": "AGO", "Benin": "BEN", "Botswana": "BWA", "Burkina Faso": "BFA", "Burundi": "BDI", "Cabo Verde": "CPV", "Cameroon": "CMR",
  "Central African Republic": "CAF", "Chad": "TCD", "Comoros": "COM", "Congo (Democratic Republic)": "COD", "Congo (Republic)": "COG", "Côte d'Ivoire": "CIV",
  "Djibouti": "DJI", "Egypt": "EGY", "Equatorial Guinea": "GNQ", "Eritrea": "ERI", "Eswatini": "SWZ", "Ethiopia": "ETH", "Gabon": "GAB", "Gambia": "GMB",
  "Ghana": "GHA", "Guinea": "GIN", "Guinea-Bissau": "GNB", "Kenya": "KEN", "Lesotho": "LSO", "Liberia": "LBR", "Libya": "LBY", "Madagascar": "MDG",
  "Malawi": "MWI", "Mali": "MLI", "Mauritania": "MRT", "Mauritius": "MUS", "Morocco": "MAR", "Mozambique": "MOZ", "Namibia": "NAM", "Niger": "NER",
  "Nigeria": "NGA", "Rwanda": "RWA", "São Tomé and Príncipe": "STP", "Senegal": "SEN", "Seychelles": "SYC", "Sierra Leone": "SLE", "Somalia": "SOM",
  "South Africa": "ZAF", "South Sudan": "SSD", "Sudan": "SDN", "Tanzania": "TZA", "Togo": "TGO", "Tunisia": "TUN", "Uganda": "UGA", "Zambia": "ZMB", "Zimbabwe": "ZWE",
};

async function latest(code) {
  const url = `https://api.worldbank.org/v2/country/${Object.values(CODES).join(";")}/indicator/${code}?format=json&per_page=100&mrnev=1`;
  const response = await fetch(url);
  const [, rows] = await response.json();
  if (!rows?.length) throw new Error(`No figures for ${code}`);
  return Object.fromEntries(rows.map(r => [r.countryiso3code, r]));
}

const file = new URL("../data/context.json", import.meta.url);
const context = JSON.parse(fs.readFileSync(file, "utf8"));
for (const [field, [code, since]] of Object.entries(INDICATORS)) {
  const rows = await latest(code);
  for (const c of context) {
    const row = rows[CODES[c.country]], fresh = row && Number(row.date) >= since;
    c[field] = fresh ? Math.round(row.value * 100) / 100 : null;
    c[`${field}_year`] = fresh ? Number(row.date) : null;
  }
  console.log(`${field}: ${context.filter(c => c[field] !== null).length} countries`);
}
fs.writeFileSync(file, `${JSON.stringify(context, null, 1)}\n`);
