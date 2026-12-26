// The policy texts, page by page. Only the API loads this file, because it is large.
import benin from "@tracker/data/text/benin.json" with { type: "json" };
import cote_d_ivoire from "@tracker/data/text/cote-d-ivoire.json" with { type: "json" };
import egypt from "@tracker/data/text/egypt.json" with { type: "json" };
import ethiopia from "@tracker/data/text/ethiopia.json" with { type: "json" };
import ghana from "@tracker/data/text/ghana.json" with { type: "json" };
import kenya from "@tracker/data/text/kenya.json" with { type: "json" };
import lesotho from "@tracker/data/text/lesotho.json" with { type: "json" };
import libya from "@tracker/data/text/libya.json" with { type: "json" };
import mauritania from "@tracker/data/text/mauritania.json" with { type: "json" };
import mauritius from "@tracker/data/text/mauritius.json" with { type: "json" };
import mozambique from "@tracker/data/text/mozambique.json" with { type: "json" };
import nigeria from "@tracker/data/text/nigeria.json" with { type: "json" };
import rwanda from "@tracker/data/text/rwanda.json" with { type: "json" };
import senegal from "@tracker/data/text/senegal.json" with { type: "json" };
import south_africa from "@tracker/data/text/south-africa.json" with { type: "json" };
import tanzania from "@tracker/data/text/tanzania.json" with { type: "json" };
import zambia from "@tracker/data/text/zambia.json" with { type: "json" };
import zimbabwe from "@tracker/data/text/zimbabwe.json" with { type: "json" };

/** The pages of each policy, by its id in texts.json. */
export const pages: Record<string, string[]> = {
  benin,
  "cote-d-ivoire": cote_d_ivoire,
  egypt,
  ethiopia,
  ghana,
  kenya,
  lesotho,
  libya,
  mauritania,
  mauritius,
  mozambique,
  nigeria,
  rwanda,
  senegal,
  "south-africa": south_africa,
  tanzania,
  zambia,
  zimbabwe,
};
