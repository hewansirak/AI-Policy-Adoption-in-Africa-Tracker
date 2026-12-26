import type { INestApplication } from "@nestjs/common";

/** What the running API and its tests have in common. */
export function setUp(app: INestApplication): INestApplication {
  app.setGlobalPrefix("api");
  // The data is public, so any site may read it.
  app.enableCors({ origin: "*", methods: ["GET"] });
  return app;
}
