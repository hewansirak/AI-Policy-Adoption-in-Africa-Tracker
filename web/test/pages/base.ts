import { test as base, expect } from "@playwright/test";

/** Every test also fails if the page reports an error. */
export const test = base.extend<{ quiet: undefined }>({
  quiet: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await use(undefined);
    expect(errors).toEqual([]);
  }, { auto: true }],
});

export { expect };
