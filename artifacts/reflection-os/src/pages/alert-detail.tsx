import { useLocation, useParams } from "wouter";
import { useGetBedState, useAcceptAlert, useEscalateAlert, useLogIntervention, useManualTrigger } from "@workspace/api-client-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { LivingTwin } from "@/components/living-twin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, ShieldCheck, Zap, BrainCircuit, ExternalLink, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";

export default function AlertDetail() {
  const params = useParams();
  const bedId = params.bedId!;
  const [, setLocation] = useLocation();
  const { beds: wsBeds } = useWebSocket();
  const [interventionNote, setInterventionNote] = useState("");
  
  // Use WS if available, else API
  const wsBed = wsBeds.find(b => b.bedId === bedId);
  const { data: apiBed, isLoading } = useGetBedState(bedId, {
    query: { queryKey: ["bed", bedId], enabled: !wsBed }
  });

  const bed = wsBed || apiBed;

  const acceptMutation = useAcceptAlert();
  const escalateMutation = useEscalateAlert();
  const logMutation = useLogIntervention();
  const triggerMutation = useManualTrigger();

  if (!bed && isLoading) {
    return <div className="p-8 flex justify-center items-center h-full"><div className="w-8 h-8 border-2 border-teal border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (!bed) {
    return <div className="p-8 text-danger font-mono uppercase">Bed data not found or disconnected.</div>;
  }

  const isCritical = bed.twinState.status === 'critical';
  const isWarning = bed.twinState.status === 'warning';

  const handleAccept = () => {
    if (!bed.activeAlertId) return;
    acceptMutation.mutate({ 
      data: { alertId: bed.activeAlertId, staffId: "nurse_01" } 
    }, {
      onSuccess: () => toast.success("Alert Accepted", { description: "You have taken ownership of this alert." })
    });
  };

  const handleEscalate = () => {
    if (!bed.activeAlertId) return;
    escalateMutation.mutate({ 
      data: { alertId: bed.activeAlertId } 
    }, {
      onSuccess: () => toast.info("Alert Escalated", { description: "Doctor notified." })
    });
  };

  const handleLogIntervention = () => {
    if (!interventionNote) {
      toast.error("Please enter intervention details");
      return;
    }
    logMutation.mutate({
      data: { bedId: bed.bedId, staffId: "nurse_01", details: interventionNote }
    }, {
      onSuccess: () => {
        toast.success("Intervention Logged");
        setInterventionNote("");
      }
    });
  };

  const handleManualTrigger = () => {
    triggerMutation.mutate({
      data: { bedId: bed.bedId }
    }, {
      onSuccess: () => toast.error("CODE BLUE TRIGGERED manually.")
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex-1 p-6 flex flex-col gap-6 overflow-y-auto"
    >
      {/* Top Header */}
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-sans font-bold uppercase tracking-widest">{bed.latestVitals.patientName}</h1>
              <Badge className={`font-mono text-xs uppercase tracking-wider rounded-sm px-3 py-1 ${isCritical ? 'bg-danger text-danger-foreground animate-pulse' : isWarning ? 'bg-warning text-warning-foreground' : 'bg-teal/20 text-teal'}`}>
                {bed.twinState.status}
              </Badge>
              {bed.twinState.swarmValidated && (
                <Badge variant="outline" className="border-teal text-teal font-mono text-[10px] uppercase gap-1">
                  <ShieldCheck className="w-3 h-3" /> Swarm Validated
                </Badge>
              )}
            </div>
            <div className="text-muted-foreground font-mono text-sm mt-1 uppercase tracking-widest flex gap-4">
              <span>BED {bed.bedNumber}</span>
              <span>•</span>
              <span>{bed.latestVitals.age} Y/O {bed.latestVitals.gender}</span>
              <span>•</span>
              <span>ID: {bed.bedId}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            className="border-teal text-teal hover:bg-teal/20 font-mono uppercase tracking-widest text-xs h-10"
            onClick={() => setLocation(`/ar-overlay/${bed.bedId}`)}
          >
            <Zap className="w-4 h-4 mr-2" /> Launch AR Overlay
          </Button>
          <Button 
            variant="destructive" 
            className="font-mono uppercase tracking-widest text-xs h-10 bg-danger/80 hover:bg-danger text-white shadow-[0_0_15px_rgba(232,75,75,0.4)]"
            onClick={handleManualTrigger}
            disabled={triggerMutation.isPending}
          >
            <AlertTriangle className="w-4 h-4 mr-2" /> Manual Code Blue
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* Left Column: Vitals Panel */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="bg-card/40 border border-border p-4 rounded-lg flex-1">
            <h3 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-4 pb-2 border-b border-border">Live Telemetry</h3>
            <div className="flex flex-col gap-4">
              <VitalRow label="Heart Rate" value={bed.latestVitals.heartRate} unit="bpm" trend={bed.trends.heartRate} isCritical={bed.latestVitals.heartRate > 120 || bed.latestVitals.heartRate < 50} />
              <VitalRow label="SpO2" value={bed.latestVitals.spo2} unit="%" trend={bed.trends.spo2} isCritical={bed.latestVitals.spo2 < 90} />
              <VitalRow label="Resp Rate" value={bed.latestVitals.respiratoryRate} unit="rpm" trend={bed.trends.respiratoryRate} isCritical={bed.latestVitals.respiratoryRate > 25 || bed.latestVitals.respiratoryRate < 10} />
              <VitalRow label="Blood Pressure" value={`${bed.latestVitals.systolicBp}/${bed.latestVitals.diastolicBp}`} unit="mmHg" trend={bed.trends.systolicBp} isCritical={bed.latestVitals.systolicBp < 90} />
              <VitalRow label="Temperature" value={bed.latestVitals.temperature.toFixed(1)} unit="°C" trend={bed.trends.temperature} isCritical={bed.latestVitals.temperature > 38.5} />
              <VitalRow label="Voice Distress" value={bed.latestVitals.voiceDistressScore} unit="/100" trend="stable" isCritical={bed.latestVitals.voiceDistressScore > 70} />
            </div>
          </div>

          {bed.twinState.predictedCriticalMinutes && (
            <div className="bg-danger/10 border border-danger p-4 rounded-lg">
              <div className="text-[10px] font-bold text-danger tracking-widest uppercase mb-1 flex items-center gap-2">
                <BrainCircuit className="w-3 h-3" /> Predictive AI Alert
              </div>
              <div className="font-sans text-xl font-bold text-danger">
                Critical Event T-{bed.twinState.predictedCriticalMinutes}m
              </div>
            </div>
          )}
        </div>

        {/* Center Column: The Living Twin */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center bg-card/10 border border-border rounded-lg relative overflow-hidden">
          {/* Ambient background glow based on state */}
          <div className={`absolute inset-0 opacity-20 pointer-events-none transition-colors duration-1000 ${isCritical ? 'bg-danger/30' : isWarning ? 'bg-warning/20' : 'bg-teal/5'}`}></div>
          
          <div className="absolute top-4 left-4">
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">Deterioration Score</div>
            <div className={`text-4xl font-mono font-bold ${isCritical ? 'text-danger' : isWarning ? 'text-warning' : 'text-teal'}`}>
              {bed.twinState.deteriorationScore}
            </div>
          </div>

          <LivingTwin 
            size={300}
            status={bed.twinState.status}
            heartRate={bed.latestVitals.heartRate}
            spo2={bed.latestVitals.spo2}
            respiratoryRate={bed.latestVitals.respiratoryRate}
            glowZone={bed.twinState.twinGlowZone}
            pulseRate={bed.twinState.twinPulseRate}
          />
        </div>

        {/* Right Column: WHY Engine & Actions */}
        <div className="lg:col-span-4 flex flex-col gap-4 h-full">
          <div className="flex-1 bg-card/40 border border-border p-4 rounded-lg flex flex-col min-h-0 overflow-y-auto">
            <h3 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-4 pb-2 border-b border-border flex items-center gap-2">
              <BrainCircuit className="w-3 h-3 text-teal" /> Explainable AI (Why)
            </h3>
            
            <div className="mb-6">
              <div className="font-sans text-lg text-foreground font-medium leading-relaxed">
                {bed.twinState.whyExplanation}
              </div>
            </div>

            {bed.twinState.swarmNote && (
              <div className="bg-background border border-teal/30 p-3 rounded mb-6 text-sm font-mono text-teal/90 leading-tight">
                <span className="font-bold text-[10px] block mb-1 uppercase tracking-widest opacity-80">Swarm Intelligence Note:</span>
                {bed.twinState.swarmNote}
              </div>
            )}

            <div className="mt-auto">
              <h4 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-3">Recommended Protocol</h4>
              <ul className="flex flex-col gap-2">
                {bed.twinState.recommendedActions.map((action, idx) => (
                  <li key={idx} className="flex items-start gap-3 bg-background border border-border p-3 rounded-sm hover:border-teal transition-colors cursor-default">
                    <div className="w-5 h-5 rounded bg-teal/20 text-teal flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="font-mono text-sm leading-tight text-foreground/90">{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="h-12 border-teal text-teal hover:bg-teal/20 font-mono uppercase tracking-widest font-bold"
                onClick={handleAccept}
                disabled={!bed.activeAlertId || acceptMutation.isPending}
              >
                Accept Alert
              </Button>
              <Button 
                variant="outline" 
                className="h-12 border-warning text-warning hover:bg-warning/20 font-mono uppercase tracking-widest font-bold"
                onClick={handleEscalate}
                disabled={!bed.activeAlertId || escalateMutation.isPending}
              >
                Escalate
              </Button>
            </div>
            
            <div className="border border-border bg-card/40 p-3 rounded-lg flex flex-col gap-2">
              <Textarea 
                placeholder="Log rapid intervention details..." 
                className="min-h-[80px] font-mono text-sm bg-background resize-none border-border focus-visible:ring-teal"
                value={interventionNote}
                onChange={e => setInterventionNote(e.target.value)}
              />
              <Button 
                className="w-full bg-teal text-teal-foreground hover:bg-teal/80 font-mono uppercase tracking-widest font-bold"
                onClick={handleLogIntervention}
                disabled={logMutation.isPending || !interventionNote}
              >
                Log Intervention
              </Button>
            </div>
          </div>

        </div>
      </div>
    </motion.div>
  );
}

function VitalRow({ label, value, unit, trend, isCritical }: any) {
  const getTrendIcon = () => {
    if (trend === 'rising') return '↑';
    if (trend === 'falling') return '↓';
    return '→';
  };
  const trendColor = trend === 'rising' ? 'text-warning' : trend === 'falling' ? 'text-danger' : 'text-muted-foreground';

  return (
    <div className={`flex items-center justify-between p-2 rounded-sm border-l-2 ${isCritical ? 'border-danger bg-danger/5' : 'border-border'}`}>
      <div className="text-sm font-mono text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className="flex items-baseline gap-3">
        <div className={`font-mono text-2xl font-bold ${isCritical ? 'text-danger animate-pulse' : 'text-foreground'}`}>
          {value}
          <span className="text-[10px] ml-1 text-muted-foreground">{unit}</span>
        </div>
        <div className={`font-mono w-4 text-center ${trendColor}`}>{getTrendIcon()}</div>
      </div>
    </div>
  );
}
