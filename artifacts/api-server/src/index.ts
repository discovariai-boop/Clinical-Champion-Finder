import http from "http";
import app from "./app";
import { logger } from "./lib/logger";
import { engine } from "./lib/reflectionEngine";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = http.createServer(app);

// Initialize WebSocket server
engine.initWebSocket(server);

// Start simulation
engine.startSimulation();

server.listen(port, () => {
  logger.info({ port }, "Server listening");
  logger.info("Reflection OS simulation engine started");
});

server.on("error", (err) => {
  logger.error({ err }, "Server error");
  process.exit(1);
});
