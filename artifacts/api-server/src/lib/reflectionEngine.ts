import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";
import { logger } from "./logger";
import { randomUUID } from "crypto";

export interface VitalReading {
  bedId: string;
  patientName: string;
  age: number;
  gender: string;
  timestamp: string;
  heartRate: number;
  spo2: number;
  systolicBp: number;
  diastolicBp: number;
  respiratoryRate: number;
  temperature: number;
  voiceDistressScore: number;
  postureScore: number;
  bedPressure: number;
  roomCo2Ppm: number;
  manualTrigger: boolean;
}

export interface TwinState {
  status: "stable" | "warning" | "critical";
  primaryIssue: "respiratory" | "cardiac" | "manual" | "sepsis" | null;
  deteriorationScore: number;
  predictedCriticalMinutes: number | null;
  twinColor: "green" | "amber" | "red";
  twinPulseRate: number;
  twinGlowZone: "chest" | "heart" | "full_body" | null;
  swarmValidated: boolean;
  whyExplanation: string;
  recommendedActions: string[];
  swarmNote: string;
}

export interface VitalTrends {
  heartRate: "stable" | "rising" | "falling";
  spo2: "stable" | "rising" | "falling";
  systolicBp: "stable" | "rising" | "falling";
  respiratoryRate: "stable" | "rising" | "falling";
  temperature: "stable" | "rising" | "falling";
}

export interface BedState {
  bedId: string;
  bedNumber: number;
  latestVitals: VitalReading;
  twinState: TwinState;
  activeAlertId: string | null;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  offlineMode: boolean;
  trends: VitalTrends;
}

export interface Alert {
  alertId: string;
  bedId: string;
  patientName: string;
  severity: "warning" | "critical";
  primaryIssue: "respiratory" | "cardiac" | "manual" | "sepsis" | null;
  status: "active" | "accepted" | "escalated" | "resolved";
  assignedToId: string | null;
  assignedToName: string | null;
  escalatedToId: string | null;
  escalatedToName: string | null;
  createdAt: string;
  acceptedAt: string | null;
  escalatedAt: string | null;
  swarmValidated: boolean;
  swarmNote: string;
  whyExplanation: string;
  recommendedActions: string[];
}

export interface EventLogEntry {
  id: string;
  timestamp: string;
  bedId: string;
  eventType:
    | "detection"
    | "alert_fired"
    | "alert_accepted"
    | "alert_escalated"
    | "alert_resolved"
    | "manual_trigger"
    | "intervention"
    | "offline_toggle";
  patientName: string;
  staffId: string | null;
  staffName: string | null;
  details: string;
  severity: "warning" | "critical" | null;
}

export interface StaffMember {
  id: string;
  name: string;
  role: "nurse" | "doctor";
  activeAlerts: number;
  shiftHours: number;
  cognitiveLoadScore: number;
}

const STAFF_ROSTER: StaffMember[] = [
  { id: "nurse_01", name: "Nomsa Khumalo", role: "nurse", activeAlerts: 0, shiftHours: 4, cognitiveLoadScore: 0.2 },
  { id: "nurse_02", name: "David Nkosi", role: "nurse", activeAlerts: 1, shiftHours: 6, cognitiveLoadScore: 0.5 },
  { id: "dr_01", name: "Dr Thabo Sithole", role: "doctor", activeAlerts: 0, shiftHours: 2, cognitiveLoadScore: 0.1 },
];

const PATIENT_CONFIGS = [
  { bedId: "bed_01", bedNumber: 1, patientName: "Alice Dlamini", age: 67, gender: "F" },
  { bedId: "bed_02", bedNumber: 2, patientName: "James Nkosi", age: 54, gender: "M" },
  { bedId: "bed_03", bedNumber: 3, patientName: "Priya Patel", age: 78, gender: "F" },
  { bedId: "bed_04", bedNumber: 4, patientName: "Moses Dube", age: 45, gender: "M" },
];

function noise(val: number, pct: number): number {
  return val + (Math.random() - 0.5) * 2 * (val * pct);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

class ReflectionEngine {
  private vitalsHistory: Map<string, VitalReading[]> = new Map();
  private bedStates: Map<string, BedState> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private eventLog: EventLogEntry[] = [];
  private staff: StaffMember[] = [...STAFF_ROSTER];
  private offlineMode = false;
  private startTime = Date.now();
  private wss: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();
  private tick = 0;
  private connectedClients = 0;
  private totalAlertsToday = 0;

  // James SpO2 tracker
  private jamesSpO2 = 95.0;
  private mosesTriggerFired = false;

  initWebSocket(server: Server): void {
    this.wss = new WebSocketServer({ server, path: "/ws/vitals" });
    this.wss.on("connection", (ws: WebSocket) => {
      this.clients.add(ws);
      this.connectedClients = this.clients.size;
      logger.info({ clients: this.clients.size }, "WS client connected");

      // Send current state immediately
      const state = this.getWardState();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ward_state", data: state }));
      }

      ws.on("close", () => {
        this.clients.delete(ws);
        this.connectedClients = this.clients.size;
        logger.info({ clients: this.clients.size }, "WS client disconnected");
      });

      ws.on("error", (err) => {
        logger.error({ err }, "WS client error");
        this.clients.delete(ws);
        this.connectedClients = this.clients.size;
      });
    });

    logger.info("WebSocket server initialized at /ws/vitals");
  }

  startSimulation(): void {
    setInterval(() => {
      this.tick++;
      this.simulateTick();
    }, 3000);

    // Check for auto-escalation every 5 seconds
    setInterval(() => {
      this.checkAutoEscalation();
    }, 5000);

    logger.info("Simulation started");
  }

  private simulateTick(): void {
    const elapsed = (Date.now() - this.startTime) / 1000;

    for (const config of PATIENT_CONFIGS) {
      const vitals = this.generateVitals(config.bedId, config.patientName, config.age, config.gender, elapsed);
      this.updateHistory(config.bedId, vitals);
      const trends = this.computeTrends(config.bedId);
      const twinState = this.computeTwinState(config.bedId, vitals, trends);
      const bedState = this.buildBedState(config, vitals, twinState, trends);
      this.bedStates.set(config.bedId, bedState);
      this.processDetection(bedState, vitals);
    }

    // Broadcast to all WS clients
    this.broadcastState();
  }

  private generateVitals(bedId: string, patientName: string, age: number, gender: string, elapsed: number): VitalReading {
    const base: VitalReading = {
      bedId,
      patientName,
      age,
      gender,
      timestamp: new Date().toISOString(),
      heartRate: 72,
      spo2: 98,
      systolicBp: 118,
      diastolicBp: 76,
      respiratoryRate: 16,
      temperature: 36.8,
      voiceDistressScore: 0.1,
      postureScore: 0.95,
      bedPressure: 0.88,
      roomCo2Ppm: 520,
      manualTrigger: false,
    };

    if (bedId === "bed_01") {
      // Alice — stable
      base.heartRate = clamp(noise(72, 0.03), 65, 80);
      base.spo2 = clamp(noise(98, 0.01), 96, 99.5);
      base.systolicBp = clamp(noise(118, 0.03), 110, 130);
      base.diastolicBp = clamp(noise(76, 0.03), 70, 85);
      base.respiratoryRate = clamp(noise(16, 0.05), 14, 18);
      base.temperature = clamp(noise(36.8, 0.005), 36.5, 37.2);
      base.voiceDistressScore = clamp(noise(0.1, 0.1), 0.05, 0.2);
      base.roomCo2Ppm = clamp(noise(520, 0.05), 480, 600);
    } else if (bedId === "bed_02") {
      // James — deteriorating SpO2
      this.jamesSpO2 = clamp(this.jamesSpO2 - 0.3 + (Math.random() - 0.5) * 0.2, 84, 98);
      base.spo2 = this.jamesSpO2;
      base.heartRate = clamp(noise(82 + (95 - this.jamesSpO2) * 0.8, 0.04), 75, 120);
      base.respiratoryRate = clamp(noise(18 + (95 - this.jamesSpO2) * 0.4, 0.05), 16, 28);
      base.systolicBp = clamp(noise(125, 0.04), 110, 145);
      base.diastolicBp = clamp(noise(80, 0.04), 70, 90);
      base.temperature = clamp(noise(37.1, 0.005), 36.8, 37.5);
      base.voiceDistressScore = clamp(0.1 + (95 - this.jamesSpO2) * 0.04, 0.1, 0.9);
      base.roomCo2Ppm = clamp(noise(540, 0.05), 500, 620);
    } else if (bedId === "bed_03") {
      // Priya — high HR oscillating
      const hrBase = 130 + Math.sin(elapsed * 0.3) * 12.5 + Math.random() * 5;
      base.heartRate = clamp(hrBase, 125, 160);
      base.spo2 = clamp(noise(95, 0.02), 92, 97);
      base.systolicBp = clamp(noise(145, 0.04), 130, 165);
      base.diastolicBp = clamp(noise(88, 0.04), 80, 100);
      base.respiratoryRate = clamp(noise(20, 0.06), 17, 24);
      base.temperature = clamp(noise(37.3, 0.005), 37.0, 37.8);
      base.voiceDistressScore = clamp(noise(0.3, 0.15), 0.15, 0.55);
      base.roomCo2Ppm = clamp(noise(560, 0.05), 520, 640);
    } else if (bedId === "bed_04") {
      // Moses — fine until T+60s manual trigger
      base.heartRate = clamp(noise(75, 0.03), 68, 84);
      base.spo2 = clamp(noise(97, 0.01), 95, 99);
      base.systolicBp = clamp(noise(122, 0.03), 112, 135);
      base.diastolicBp = clamp(noise(78, 0.03), 70, 88);
      base.respiratoryRate = clamp(noise(15, 0.05), 13, 18);
      base.temperature = clamp(noise(36.9, 0.005), 36.6, 37.2);
      base.voiceDistressScore = clamp(noise(0.1, 0.1), 0.05, 0.2);
      base.roomCo2Ppm = clamp(noise(530, 0.05), 490, 610);

      if (elapsed >= 60 && !this.mosesTriggerFired) {
        base.manualTrigger = true;
        this.mosesTriggerFired = true;
      }
    }

    return base;
  }

  private updateHistory(bedId: string, vitals: VitalReading): void {
    const hist = this.vitalsHistory.get(bedId) || [];
    hist.push(vitals);
    // Keep last 10 minutes at ~1 reading/3s = 200 readings
    if (hist.length > 200) hist.shift();
    this.vitalsHistory.set(bedId, hist);
  }

  private computeTrends(bedId: string): VitalTrends {
    const hist = this.vitalsHistory.get(bedId) || [];
    const getTrend = (getter: (v: VitalReading) => number): "stable" | "rising" | "falling" => {
      const last5 = hist.slice(-5).map(getter);
      if (last5.length < 3) return "stable";
      let rising = 0;
      let falling = 0;
      for (let i = 1; i < last5.length; i++) {
        if (last5[i] > last5[i - 1] + 0.5) rising++;
        else if (last5[i] < last5[i - 1] - 0.5) falling++;
      }
      if (rising >= 3) return "rising";
      if (falling >= 3) return "falling";
      return "stable";
    };

    return {
      heartRate: getTrend((v) => v.heartRate),
      spo2: getTrend((v) => v.spo2),
      systolicBp: getTrend((v) => v.systolicBp),
      respiratoryRate: getTrend((v) => v.respiratoryRate),
      temperature: getTrend((v) => v.temperature),
    };
  }

  private computeSwarmValidation(bedId: string): { swarmValidated: boolean; swarmNote: string } {
    const allBeds = Array.from(this.vitalsHistory.entries());
    const elevatedCO2Count = allBeds.filter(([, hist]) => {
      if (!hist.length) return false;
      const latest = hist[hist.length - 1];
      return latest.roomCo2Ppm > 700;
    }).length;

    if (elevatedCO2Count >= 3) {
      return {
        swarmValidated: false,
        swarmNote: "Environmental cause possible — room-wide CO2 elevated across 3+ beds. Verify O2 supply and ventilation before escalating.",
      };
    }
    return {
      swarmValidated: true,
      swarmNote: "Swarm validated — isolated patient event. No cross-bed environmental signal detected.",
    };
  }

  private computeTwinState(bedId: string, vitals: VitalReading, trends: VitalTrends): TwinState {
    const hist = this.vitalsHistory.get(bedId) || [];
    const swarm = this.computeSwarmValidation(bedId);

    // Count consecutive low SpO2 readings
    let lowSpo2Count = 0;
    for (let i = hist.length - 1; i >= 0; i--) {
      if (hist[i].spo2 < 94) lowSpo2Count++;
      else break;
    }

    let critSpo2Count = 0;
    for (let i = hist.length - 1; i >= 0; i--) {
      if (hist[i].spo2 < 90) critSpo2Count++;
      else break;
    }

    // Deterioration score
    let deteriorationScore = 0;
    if (vitals.spo2 < 94) deteriorationScore += (94 - vitals.spo2) / 10;
    if (vitals.heartRate > 120) deteriorationScore += (vitals.heartRate - 120) / 50;
    if (vitals.heartRate < 45) deteriorationScore += (45 - vitals.heartRate) / 20;
    if (vitals.respiratoryRate > 24) deteriorationScore += (vitals.respiratoryRate - 24) / 10;
    if (vitals.systolicBp > 180) deteriorationScore += (vitals.systolicBp - 180) / 40;
    if (vitals.systolicBp < 85) deteriorationScore += (85 - vitals.systolicBp) / 30;
    if (trends.spo2 === "falling") deteriorationScore += 0.2;
    if (trends.heartRate === "rising") deteriorationScore += 0.1;
    deteriorationScore = clamp(deteriorationScore, 0, 1);

    // Predicted critical minutes (linear extrapolation)
    let predictedCriticalMinutes: number | null = null;
    if (bedId === "bed_02" && vitals.spo2 > 90 && trends.spo2 === "falling") {
      const dropRate = 0.3 / 3; // % per second
      const minutesToCritical = (vitals.spo2 - 90) / (dropRate * 60);
      predictedCriticalMinutes = Math.max(1, Math.round(minutesToCritical));
    }

    // Status determination
    let status: "stable" | "warning" | "critical" = "stable";
    let primaryIssue: "respiratory" | "cardiac" | "manual" | "sepsis" | null = null;
    let twinColor: "green" | "amber" | "red" = "green";
    let twinGlowZone: "chest" | "heart" | "full_body" | null = null;
    let recommendedActions: string[] = [];
    let whyExplanation = "All vitals within normal range. Patient is stable.";

    // Critical conditions
    if (vitals.manualTrigger) {
      status = "critical";
      primaryIssue = "manual";
      twinColor = "red";
      twinGlowZone = "full_body";
      whyExplanation = "Manual Code Blue triggered. Immediate response required.";
      recommendedActions = ["Confirm airway is clear", "Call rapid response team immediately", "Prepare defibrillator", "IV access — 18G or larger", "Continuous ECG monitoring"];
    } else if (critSpo2Count >= 10 || (vitals.spo2 < 90 && critSpo2Count >= 5)) {
      status = "critical";
      primaryIssue = "respiratory";
      twinColor = "red";
      twinGlowZone = "chest";
      whyExplanation = `SpO2 critically low at ${vitals.spo2.toFixed(1)}% for ${Math.round(critSpo2Count * 3 / 60)} minutes. Rapid oxygen desaturation detected.`;
      recommendedActions = ["Increase O2 to 10–15L/min via NRB mask", "Call rapid response immediately", "Take blood culture x2 peripheral", "IV access — 18G or larger", "Prepare for intubation if SpO2 < 85%"];
    } else if (vitals.heartRate > 140 || vitals.heartRate < 40 || deteriorationScore > 0.75) {
      status = "critical";
      primaryIssue = "cardiac";
      twinColor = "red";
      twinGlowZone = "heart";
      whyExplanation = `Heart rate critically ${vitals.heartRate > 140 ? "elevated" : "low"} at ${Math.round(vitals.heartRate)} bpm. Cardiac intervention required.`;
      recommendedActions = ["12-lead ECG stat", "Call rapid response", "IV access — 18G or larger", "Prepare IV adenosine if SVT", "Continuous cardiac monitoring"];
    } else if (vitals.systolicBp > 200 || vitals.systolicBp < 70) {
      status = "critical";
      primaryIssue = "cardiac";
      twinColor = "red";
      twinGlowZone = "heart";
      whyExplanation = `Blood pressure critically ${vitals.systolicBp > 200 ? "elevated" : "low"} at ${Math.round(vitals.systolicBp)}/${Math.round(vitals.diastolicBp)} mmHg.`;
      recommendedActions = ["IV access — 18G or larger", "Call rapid response", vitals.systolicBp < 70 ? "Fluid resuscitation 500ml IV bolus" : "Labetalol or nicardipine IV as per protocol"];
    }
    // Warning conditions
    else if ((lowSpo2Count >= 7 || vitals.spo2 < 94) && status === "stable") {
      status = "warning";
      primaryIssue = "respiratory";
      twinColor = "amber";
      twinGlowZone = "chest";
      whyExplanation = `SpO2 at ${vitals.spo2.toFixed(1)}% — below threshold of 94%${trends.spo2 === "falling" ? " and continuing to fall" : ""}. Close monitoring required.`;
      recommendedActions = ["Increase O2 to 4L/min via nasal cannula", "Reposition patient — semi-upright", "Check O2 delivery device", "Monitor SpO2 every minute", "Alert nurse in charge"];
    } else if (vitals.heartRate > 120 || vitals.heartRate < 45) {
      status = "warning";
      primaryIssue = "cardiac";
      twinColor = "amber";
      twinGlowZone = "heart";
      whyExplanation = `Heart rate ${vitals.heartRate > 120 ? "elevated" : "low"} at ${Math.round(vitals.heartRate)} bpm — outside safe range.`;
      recommendedActions = ["12-lead ECG", "Review medications for cardiac effects", "Ensure IV access patent", "Notify senior nurse"];
    } else if (vitals.respiratoryRate > 24 || vitals.respiratoryRate < 8) {
      status = "warning";
      primaryIssue = "respiratory";
      twinColor = "amber";
      twinGlowZone = "chest";
      whyExplanation = `Respiratory rate ${vitals.respiratoryRate > 24 ? "elevated" : "low"} at ${Math.round(vitals.respiratoryRate)} breaths/min.`;
      recommendedActions = ["Assess respiratory effort", "Check O2 saturation", "Elevate head of bed to 30°", "Consider supplemental O2"];
    } else if (vitals.systolicBp > 180 || vitals.systolicBp < 85) {
      status = "warning";
      primaryIssue = "cardiac";
      twinColor = "amber";
      twinGlowZone = "heart";
      whyExplanation = `Blood pressure ${vitals.systolicBp > 180 ? "elevated" : "low"} at ${Math.round(vitals.systolicBp)}/${Math.round(vitals.diastolicBp)} mmHg.`;
      recommendedActions = ["Repeat BP in 5 minutes", "Check orthostatic BPs", "Review antihypertensive medications", "Ensure adequate hydration"];
    } else if (vitals.voiceDistressScore > 0.6) {
      status = "warning";
      primaryIssue = "respiratory";
      twinColor = "amber";
      twinGlowZone = "chest";
      whyExplanation = `Voice distress score elevated at ${vitals.voiceDistressScore.toFixed(2)}. Patient may be in respiratory distress.`;
      recommendedActions = ["Assess patient verbally", "Check O2 saturation", "Assess work of breathing"];
    }

    // Pulse rate for Twin animation
    const twinPulseRate = status === "critical" ? 2.5 + Math.random() * 0.5 : status === "warning" ? 1.5 + Math.random() * 0.3 : 1.0;

    return {
      status,
      primaryIssue,
      deteriorationScore,
      predictedCriticalMinutes,
      twinColor,
      twinPulseRate,
      twinGlowZone,
      swarmValidated: swarm.swarmValidated,
      whyExplanation,
      recommendedActions,
      swarmNote: swarm.swarmNote,
    };
  }

  private buildBedState(config: typeof PATIENT_CONFIGS[0], vitals: VitalReading, twinState: TwinState, trends: VitalTrends): BedState {
    const existing = this.bedStates.get(config.bedId);
    return {
      bedId: config.bedId,
      bedNumber: config.bedNumber,
      latestVitals: vitals,
      twinState,
      activeAlertId: existing?.activeAlertId || null,
      assignedStaffId: existing?.assignedStaffId || null,
      assignedStaffName: existing?.assignedStaffName || null,
      offlineMode: this.offlineMode,
      trends,
    };
  }

  private processDetection(bedState: BedState, vitals: VitalReading): void {
    const { twinState } = bedState;
    const existingActiveAlert = bedState.activeAlertId ? this.alerts.get(bedState.activeAlertId) : null;

    // If there's already an active/accepted alert for this bed, don't fire another
    if (existingActiveAlert && (existingActiveAlert.status === "active" || existingActiveAlert.status === "accepted")) {
      return;
    }

    if (twinState.status === "warning" || twinState.status === "critical") {
      this.fireAlert(bedState, vitals, twinState);
    }
  }

  private fireAlert(bedState: BedState, vitals: VitalReading, twinState: TwinState): void {
    const alertId = randomUUID();
    const assignee = this.getCognitiveLoadAssignee();

    const alert: Alert = {
      alertId,
      bedId: bedState.bedId,
      patientName: vitals.patientName,
      severity: twinState.status as "warning" | "critical",
      primaryIssue: twinState.primaryIssue,
      status: "active",
      assignedToId: assignee?.id || null,
      assignedToName: assignee?.name || null,
      escalatedToId: null,
      escalatedToName: null,
      createdAt: new Date().toISOString(),
      acceptedAt: null,
      escalatedAt: null,
      swarmValidated: twinState.swarmValidated,
      swarmNote: twinState.swarmNote,
      whyExplanation: twinState.whyExplanation,
      recommendedActions: twinState.recommendedActions,
    };

    this.alerts.set(alertId, alert);

    // Update bed state
    const bed = this.bedStates.get(bedState.bedId);
    if (bed) {
      bed.activeAlertId = alertId;
      bed.assignedStaffId = assignee?.id || null;
      bed.assignedStaffName = assignee?.name || null;
    }

    // Increment staff load
    if (assignee) {
      const staff = this.staff.find((s) => s.id === assignee.id);
      if (staff) {
        staff.activeAlerts++;
        staff.cognitiveLoadScore = this.computeCognitiveLoad(staff);
      }
    }

    this.totalAlertsToday++;

    this.appendLog({
      bedId: bedState.bedId,
      eventType: vitals.manualTrigger ? "manual_trigger" : "alert_fired",
      patientName: vitals.patientName,
      staffId: assignee?.id || null,
      staffName: assignee?.name || null,
      details: `${twinState.status.toUpperCase()}: ${twinState.whyExplanation}. Assigned to ${assignee?.name || "unassigned"}.`,
      severity: twinState.status as "warning" | "critical",
    });

    logger.info({ alertId, bedId: bedState.bedId, severity: twinState.status }, "Alert fired");
  }

  private getCognitiveLoadAssignee(): StaffMember | null {
    const nurses = this.staff.filter((s) => s.role === "nurse");
    if (!nurses.length) return null;
    nurses.sort((a, b) => a.activeAlerts - b.activeAlerts || a.shiftHours - b.shiftHours);
    return nurses[0];
  }

  private computeCognitiveLoad(staff: StaffMember): number {
    return clamp(staff.activeAlerts * 0.3 + (staff.shiftHours / 12) * 0.4, 0, 1);
  }

  private checkAutoEscalation(): void {
    const now = Date.now();
    for (const [, alert] of this.alerts) {
      if (alert.status !== "active") continue;
      const createdAt = new Date(alert.createdAt).getTime();
      if (now - createdAt > 45_000 && !alert.escalatedToId) {
        const doctor = this.staff.find((s) => s.role === "doctor");
        if (doctor) {
          alert.status = "escalated";
          alert.escalatedToId = doctor.id;
          alert.escalatedToName = doctor.name;
          alert.escalatedAt = new Date().toISOString();
          doctor.activeAlerts++;
          doctor.cognitiveLoadScore = this.computeCognitiveLoad(doctor);

          this.appendLog({
            bedId: alert.bedId,
            eventType: "alert_escalated",
            patientName: alert.patientName,
            staffId: doctor.id,
            staffName: doctor.name,
            details: `Auto-escalated to ${doctor.name} after 45s with no response.`,
            severity: alert.severity,
          });

          logger.info({ alertId: alert.alertId, doctorId: doctor.id }, "Alert auto-escalated");
        }
      }
    }
  }

  private appendLog(entry: Omit<EventLogEntry, "id" | "timestamp">): void {
    const logEntry: EventLogEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.eventLog.unshift(logEntry);
    if (this.eventLog.length > 200) this.eventLog.pop();
  }

  private broadcastState(): void {
    if (!this.wss || this.clients.size === 0) return;
    const state = this.getWardState();
    const msg = JSON.stringify({ type: "ward_state", data: state, offlineMode: this.offlineMode });
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    }
  }

  // Public API methods
  getWardState() {
    return {
      beds: Array.from(this.bedStates.values()),
      offlineMode: this.offlineMode,
      timestamp: new Date().toISOString(),
    };
  }

  getBedState(bedId: string): BedState | null {
    return this.bedStates.get(bedId) || null;
  }

  getAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter(
      (a) => a.status === "active" || a.status === "accepted" || a.status === "escalated"
    );
  }

  getAlert(alertId: string): Alert | null {
    return this.alerts.get(alertId) || null;
  }

  acceptAlert(alertId: string, staffId: string): Alert | null {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.status === "resolved") return null;

    const staff = this.staff.find((s) => s.id === staffId);
    alert.status = "accepted";
    alert.acceptedAt = new Date().toISOString();

    this.appendLog({
      bedId: alert.bedId,
      eventType: "alert_accepted",
      patientName: alert.patientName,
      staffId,
      staffName: staff?.name || null,
      details: `Alert accepted by ${staff?.name || staffId}.`,
      severity: alert.severity,
    });

    return alert;
  }

  escalateAlert(alertId: string): Alert | null {
    const alert = this.alerts.get(alertId);
    if (!alert) return null;

    const doctor = this.staff.find((s) => s.role === "doctor");
    if (!doctor) return alert;

    alert.status = "escalated";
    alert.escalatedToId = doctor.id;
    alert.escalatedToName = doctor.name;
    alert.escalatedAt = new Date().toISOString();
    doctor.activeAlerts++;
    doctor.cognitiveLoadScore = this.computeCognitiveLoad(doctor);

    this.appendLog({
      bedId: alert.bedId,
      eventType: "alert_escalated",
      patientName: alert.patientName,
      staffId: doctor.id,
      staffName: doctor.name,
      details: `Manually escalated to ${doctor.name}.`,
      severity: alert.severity,
    });

    return alert;
  }

  logIntervention(bedId: string, staffId: string, details: string): EventLogEntry {
    const bed = this.bedStates.get(bedId);
    const staff = this.staff.find((s) => s.id === staffId);
    const entry: EventLogEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      bedId,
      eventType: "intervention",
      patientName: bed?.latestVitals.patientName || bedId,
      staffId,
      staffName: staff?.name || null,
      details,
      severity: null,
    };
    this.eventLog.unshift(entry);

    // Resolve active alert if one exists
    const bedState = this.bedStates.get(bedId);
    if (bedState?.activeAlertId) {
      const alert = this.alerts.get(bedState.activeAlertId);
      if (alert && alert.status !== "resolved") {
        alert.status = "resolved";
        const assignee = this.staff.find((s) => s.id === alert.assignedToId || "");
        if (assignee) {
          assignee.activeAlerts = Math.max(0, assignee.activeAlerts - 1);
          assignee.cognitiveLoadScore = this.computeCognitiveLoad(assignee);
        }
        bedState.activeAlertId = null;
        bedState.assignedStaffId = null;
        bedState.assignedStaffName = null;
      }
    }

    return entry;
  }

  manualTrigger(bedId: string): Alert {
    const bed = this.bedStates.get(bedId);
    const patientName = bed?.latestVitals.patientName || bedId;
    const assignee = this.getCognitiveLoadAssignee();

    const alertId = randomUUID();
    const alert: Alert = {
      alertId,
      bedId,
      patientName,
      severity: "critical",
      primaryIssue: "manual",
      status: "active",
      assignedToId: assignee?.id || null,
      assignedToName: assignee?.name || null,
      escalatedToId: null,
      escalatedToName: null,
      createdAt: new Date().toISOString(),
      acceptedAt: null,
      escalatedAt: null,
      swarmValidated: true,
      swarmNote: "Manual Code Blue — swarm validation bypassed.",
      whyExplanation: "Manual Code Blue triggered by clinical staff.",
      recommendedActions: ["Confirm airway is clear", "Call rapid response team immediately", "Prepare defibrillator", "IV access — 18G or larger", "Continuous ECG monitoring"],
    };

    this.alerts.set(alertId, alert);
    this.totalAlertsToday++;

    if (bed) {
      bed.activeAlertId = alertId;
      bed.assignedStaffId = assignee?.id || null;
      bed.assignedStaffName = assignee?.name || null;
    }

    this.appendLog({
      bedId,
      eventType: "manual_trigger",
      patientName,
      staffId: null,
      staffName: null,
      details: `Manual Code Blue triggered for ${patientName}.`,
      severity: "critical",
    });

    return alert;
  }

  toggleOffline(): boolean {
    this.offlineMode = !this.offlineMode;
    this.appendLog({
      bedId: "system",
      eventType: "offline_toggle",
      patientName: "System",
      staffId: null,
      staffName: null,
      details: `Offline mode ${this.offlineMode ? "enabled" : "disabled"}.`,
      severity: null,
    });
    return this.offlineMode;
  }

  getEventLog(): EventLogEntry[] {
    return this.eventLog.slice(0, 50);
  }

  getStaff(): StaffMember[] {
    return this.staff;
  }

  getSystemStatus() {
    const criticalAlerts = Array.from(this.alerts.values()).filter(
      (a) => a.severity === "critical" && (a.status === "active" || a.status === "accepted")
    ).length;

    return {
      offlineMode: this.offlineMode,
      uptime: (Date.now() - this.startTime) / 1000,
      connectedClients: this.connectedClients,
      totalAlertsToday: this.totalAlertsToday,
      criticalAlertsActive: criticalAlerts,
    };
  }
}

export const engine = new ReflectionEngine();
