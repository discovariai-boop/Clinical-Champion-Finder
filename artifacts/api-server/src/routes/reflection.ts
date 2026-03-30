import { Router, type IRouter } from "express";
import { engine } from "../lib/reflectionEngine";

const router: IRouter = Router();

router.get("/state", async (_req, res): Promise<void> => {
  const state = engine.getWardState();
  res.json(state);
});

router.get("/beds/:bedId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.bedId) ? req.params.bedId[0] : req.params.bedId;
  const bed = engine.getBedState(raw);
  if (!bed) {
    res.status(404).json({ error: "Bed not found" });
    return;
  }
  res.json(bed);
});

router.get("/alerts", async (_req, res): Promise<void> => {
  res.json(engine.getAlerts());
});

router.post("/alert/accept", async (req, res): Promise<void> => {
  const { alertId, staffId } = req.body as { alertId: string; staffId: string };
  if (!alertId || !staffId) {
    res.status(400).json({ error: "alertId and staffId are required" });
    return;
  }
  const alert = engine.acceptAlert(alertId, staffId);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

router.post("/alert/escalate", async (req, res): Promise<void> => {
  const { alertId } = req.body as { alertId: string };
  if (!alertId) {
    res.status(400).json({ error: "alertId is required" });
    return;
  }
  const alert = engine.escalateAlert(alertId);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

router.post("/alert/log-intervention", async (req, res): Promise<void> => {
  const { bedId, staffId, details } = req.body as { bedId: string; staffId: string; details: string };
  if (!bedId || !staffId || !details) {
    res.status(400).json({ error: "bedId, staffId, and details are required" });
    return;
  }
  const entry = engine.logIntervention(bedId, staffId, details);
  res.json(entry);
});

router.post("/manual-trigger", async (req, res): Promise<void> => {
  const { bedId } = req.body as { bedId: string };
  if (!bedId) {
    res.status(400).json({ error: "bedId is required" });
    return;
  }
  const alert = engine.manualTrigger(bedId);
  res.json(alert);
});

router.get("/log", async (_req, res): Promise<void> => {
  res.json(engine.getEventLog());
});

router.get("/staff", async (_req, res): Promise<void> => {
  res.json(engine.getStaff());
});

router.post("/toggle-offline", async (_req, res): Promise<void> => {
  const offlineMode = engine.toggleOffline();
  res.json({
    offlineMode,
    message: offlineMode
      ? "Offline mode enabled — edge node operating autonomously"
      : "Online mode restored — network connection active",
  });
});

router.get("/system-status", async (_req, res): Promise<void> => {
  res.json(engine.getSystemStatus());
});

export default router;
