import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { setUp } from "./set-up.js";

async function bootstrap(): Promise<void> {
  const app = setUp(await NestFactory.create(AppModule));
  await app.listen(process.env.PORT ?? 3001);
}

// Not awaited here: Vercel loads this file first and waits for listen() after, so a top-level await never ends.
void bootstrap();
