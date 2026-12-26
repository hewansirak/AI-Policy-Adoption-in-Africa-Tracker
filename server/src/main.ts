import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { setUp } from "./set-up.js";

const app = setUp(await NestFactory.create(AppModule));
await app.listen(process.env.PORT ?? 3001);
