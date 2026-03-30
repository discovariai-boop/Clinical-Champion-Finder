/**
 * Vercel Serverless Function — Reflection OS API
 *
 * Wraps the Express app as a serverless handler.
 * WebSocket is not available in Vercel serverless; the frontend
 * automatically falls back to REST polling via React Query.
 *
 * NOTE: Each cold start initialises a fresh in-memory simulation.
 * State does not persist across invocations — acceptable for a demo.
 */
import app from "../artifacts/api-server/src/app";
import { engine } from "../artifacts/api-server/src/lib/reflectionEngine";

let simulationStarted = false;

if (!simulationStarted) {
  engine.startSimulation();
  simulationStarted = true;
}

export default app;
