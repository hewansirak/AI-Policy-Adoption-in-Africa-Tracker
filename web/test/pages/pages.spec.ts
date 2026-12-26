// Uses the site the way a visitor would.
import { changes, commitments, countries, topics } from "@tracker/shared/data";
import { expect, test } from "./base.js";

const published = countries.filter(c => c.status === "Published");
const policies = Object.keys(topics.policies);

test("the front page matches the data", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText(`${published.length} of ${countries.length} African countries have published a national AI policy`);
  await expect(page.locator("#map a")).toHaveCount(countries.length);
  await page.getByText(`Show all ${changes.length} changes`).click();
  await expect(page.getByRole("link", { name: "Source", exact: true })).toHaveCount(changes.length);
});

test("every page opens from the menu", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Countries", "Topics", "Commitments", "Search", "Compare", "Method"]) {
    await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveTitle(`${name} | African AI policy tracker`);
    await expect(page.locator("h1")).toHaveCount(1);
  }
});

test("the map shows other facts and one group at a time, and leads to the list", async ({ page }) => {
  await page.goto("/#map");
  await page.locator("#layer").selectOption("law");
  await page.getByRole("button", { name: /Bill or draft/ }).click();
  const count = countries.filter(c => c.data_law === "bill").length;
  await expect(page.locator("#map a:not(:has(.opacity-20))")).toHaveCount(count);
  await expect(page).toHaveURL(/map=law&show=Bill/);
  await page.getByRole("link", { name: `these ${count} countries` }).click();
  await expect(page.locator("#count")).toHaveText(`${count} of ${countries.length} countries`);
  await expect(page.locator("#group")).toHaveValue("law:Bill or draft");
});

test("a country opens from the map with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.locator('#map [data-country="kenya"][aria-label]').focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/countries\/kenya$/);
});

test("the list can be searched, sorted, cleared and shared", async ({ page }) => {
  await page.goto("/countries");
  await expect(page.locator("#rows tr")).toHaveCount(20);
  await page.locator("#more").click();
  await expect(page.locator("#rows tr")).toHaveCount(countries.length);
  await page.locator("#query").pressSequentially("ivory coast", { delay: 20 });
  await expect(page.locator("#rows tr")).toHaveCount(1);
  await expect(page).toHaveURL(/query=ivory\+coast/);
  await page.reload();
  await expect(page.locator("#rows")).toContainText("Côte d'Ivoire");
  await expect(page.locator("#rows tr")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("#count")).toHaveText(`All ${countries.length} countries`);
  await page.locator("#query").fill("drones");
  await expect(page.locator("#rows")).toContainText("Found under:");
  await page.locator("#query").fill("zzzz");
  await expect(page.getByText("No country matches")).toBeVisible();
});

test("the menu link clears a filtered list", async ({ page }) => {
  await page.goto("/countries?group=status:Withdrawn");
  await expect(page.locator("#rows tr")).toHaveCount(1);
  await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name: "Countries" }).click();
  await expect(page.locator("#count")).toHaveText(`All ${countries.length} countries`);
});

test("every country has its own page", async ({ request }) => {
  for (const c of countries) {
    const html = await (await request.get(`/countries/${c.slug}`)).text();
    expect(html, c.country).toContain(`<title>${c.country.replace("'", "&#x27;")} | African AI policy tracker</title>`);
  }
  expect((await request.get("/countries/atlantis")).status()).toBe(404);
});

test("a country shows the policy's own words", async ({ page }) => {
  await page.goto("/countries/libya");
  await page.getByRole("link", { name: "What the policy says" }).click();
  await expect(page.locator("#topics")).toBeInViewport();
  await page.locator("#topics summary").first().click();
  await expect(page.locator("#topics blockquote").first()).toBeVisible();
  await expect(page.locator("#topics blockquote").first()).toHaveAttribute("lang", "ar");
});

test("every topic compares every policy", async ({ page }) => {
  for (const t of topics.topics) {
    await page.goto(`/topics/${t.id}`);
    await expect(page.locator("article h2")).toHaveText(t.question);
    await expect(page.locator("article > ul > li")).toHaveCount(policies.length);
  }
  await page.locator('a[href="/topics/health#zambia"]').click();
  await expect(page.locator("#zambia")).toBeInViewport();
});

test("commitments can be filtered", async ({ page }) => {
  await page.goto("/commitments");
  await expect(page.getByRole("status")).toHaveText(`All ${commitments.length} commitments`);
  await page.locator("#commitment-country").selectOption("zimbabwe");
  const count = commitments.filter(c => c.country === "Zimbabwe").length;
  await expect(page.getByRole("status")).toHaveText(`${count} of ${commitments.length} commitments`);
  await expect(page).toHaveURL(/country=zimbabwe/);
  await page.getByRole("link", { name: /^2030:/ }).click();
  await expect(page.locator("#due-2030")).toBeInViewport();
});

test("the document search works in every alphabet and can be shared", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("Try children or elections").fill("ሴቶች");
  await page.keyboard.press("Enter");
  await expect(page.locator("mark").first()).toBeVisible();
  await page.reload();
  await expect(page.locator("#text-query")).toHaveValue("ሴቶች");
  await expect(page.getByText(/^Found on \d+ pages in \d+ documents\.$/)).toBeVisible();
  await page.locator("#text-query").fill("zzzz");
  await expect(page.getByText(/^Nothing was found/)).toBeVisible();
  await page.locator("#text-country").selectOption("kenya");
  await page.getByRole("button", { name: "children" }).click();
  await expect(page.getByText(/in 1 document\.$/)).toBeVisible();
});

test("the comparison follows its address", async ({ page }) => {
  await page.goto("/compare");
  await page.locator("#compare-3").selectOption("ghana");
  await expect(page).toHaveURL(/\/compare\/kenya\/nigeria\/ghana$/);
  await expect(page.locator("thead th")).toHaveText(["Kenya", "Nigeria", "Ghana"]);
  expect((await page.goto("/compare/kenya/atlantis"))?.status()).toBe(404);
});

test("links to the first version of the site still work", async ({ page }) => {
  await page.goto("/#kenya");
  await expect(page).toHaveURL(/\/countries\/kenya$/);
  await page.goto("/#search-women");
  await expect(page.locator("#text-query")).toHaveValue("women");
});

test("nothing is wider than the screen", async ({ page }) => {
  for (const width of [320, 390, 700, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/countries", "/countries/kenya", "/countries/sao-tome-and-principe", "/topics/health", "/commitments", "/search?q=women", "/compare/kenya/nigeria/ghana", "/method"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});
