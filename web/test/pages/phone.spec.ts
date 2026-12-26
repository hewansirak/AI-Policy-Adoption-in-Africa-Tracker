import { expect, test } from "./base.js";

test("the menu opens, leads to a page and closes", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Pages" });
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).tap();
  await menu.getByRole("link", { name: "Topics" }).tap();
  await expect(page).toHaveURL(/\/topics$/);
  await expect(menu).toBeHidden();
});

test("a square goes to one policy's answer", async ({ page }) => {
  await page.goto("/topics");
  await page.locator('a[href="/topics/jobs#rwanda"]').tap();
  await expect(page.locator("#rwanda")).toBeInViewport();
});
