// Starts the API and the pages together, for work on this computer. Run: npm run dev
import { spawn } from "node:child_process";

const API_PORT = "3001";
const start = (workspace: string, env: Record<string, string>) =>
  spawn("npm", ["run", "dev", "-w", workspace], { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } });

const running = [start("shared", {}), start("server", { PORT: API_PORT }), start("web", { API_URL: `http://localhost:${API_PORT}` })];
process.on("SIGINT", () => running.forEach(child => child.kill("SIGINT")));
