import { useLocation } from "wouter";
import { useGetWardState } from "@workspace/api-client-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { BedState } from "@workspace/api-client-react/src/generated/api.schemas";
import { LivingTwin } from "@/components/living-twin";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Heart, Wind, Droplets, Activity, AlertCircle } from "lucide-react";

export default function WardDashboard() {
  const [, setLocation] = useLocation();
  const { beds: wsBeds, isConnected } = useWebSocket();
  
  // Fallback polling
  const { data: wardState } = useGetWardState({
    query: {
      queryKey: ["wardState"],
      refetchInterval: 2000,
      enabled: !isConnected
    }
  });

  // Use WS data if available, else fallback to API polling
  const bedsData = (wsBeds.length > 0 ? wsBeds : wardState?.beds) || [];
  
  // Sort beds by bed number
  const sortedBeds = [...bedsData].sort((a, b) => a.bedNumber - b.bedNumber);

  return (
    <div className="flex-1 p-6 flex flex-col h-full bg-background overflow-hidden">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-sans font-bold text-foreground uppercase tracking-widest">Trauma ICU Ward</h2>
          <p className="text-muted-foreground font-mono text-xs mt-1 tracking-wider">REAL-TIME MULTI-MODAL PHYSIOLOGICAL MONITORING</p>
        </div>
        <div className="flex gap-4">
          <div className="text-right">
            <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Active Critical</div>
            <div className="text-danger font-mono text-xl leading-none">
              {bedsData.filter(b => b.twinState.status === 'critical').length}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Total Beds</div>
            <div className="text-teal font-mono text-xl leading-none">4</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 flex-1">
        {sortedBeds.map(bed => (
          <BedCard key={bed.bedId} bed={bed} onClick={() => setLocation(`/alert/${bed.bedId}`)} />
        ))}
        {sortedBeds.length === 0 && (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="border border-border rounded-lg bg-card/20 animate-pulse h-full min-h-[400px]"></div>
          ))
        )}
      </div>
    </div>
  );
}

function BedCard({ bed, onClick }: { bed: BedState; onClick: () => void }) {
  const isCritical = bed.twinState.status === 'critical';
  const isWarning = bed.twinState.status === 'warning';
  
  const borderClass = isCritical 
    ? 'border-danger shadow-[0_0_15px_rgba(232,75,75,0.2)]' 
    : isWarning 
      ? 'border-warning shadow-[0_0_10px_rgba(245,166,35,0.1)]' 
      : 'border-border hover:border-teal/50';

  const badgeClass = isCritical
    ? 'bg-danger text-danger-foreground animate-pulse'
    : isWarning
      ? 'bg-warning text-warning-foreground'
      : 'bg-teal/20 text-teal';

  return (
    <motion.div
      layoutId={`bed-${bed.bedId}`}
      onClick={onClick}
      className={`relative cursor-pointer rounded-lg border bg-card/40 backdrop-blur-sm p-4 flex flex-col transition-all duration-300 ${borderClass} group hover:bg-card/80`}
      whileHover={{ y: -4 }}
    >
      {/* Top Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-[10px] font-bold tracking-widest text-muted-foreground mb-1">BED {bed.bedNumber}</div>
          <div className="font-sans text-xl font-bold truncate max-w-[150px]">{bed.latestVitals.patientName}</div>
          <div className="text-xs text-muted-foreground">{bed.latestVitals.age}{bed.latestVitals.gender}</div>
        </div>
        <Badge className={`font-mono text-[10px] uppercase tracking-wider rounded-sm px-2 py-0.5 ${badgeClass}`}>
          {bed.twinState.status}
        </Badge>
      </div>

      {/* Primary Issue Banner if applicable */}
      {bed.twinState.primaryIssue && (
        <div className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 mb-4 rounded-sm flex items-center justify-center gap-2 ${
          isCritical ? 'bg-danger/20 text-danger border border-danger/50' : 'bg-warning/20 text-warning border border-warning/50'
        }`}>
          <AlertCircle className="w-3 h-3" />
          {bed.twinState.primaryIssue} ISSUE DETECTED
        </div>
      )}

      {/* Center: Living Twin */}
      <div className="flex-1 flex items-center justify-center py-4 relative">
        <LivingTwin 
          size={120}
          status={bed.twinState.status}
          heartRate={bed.latestVitals.heartRate}
          spo2={bed.latestVitals.spo2}
          respiratoryRate={bed.latestVitals.respiratoryRate}
          glowZone={bed.twinState.twinGlowZone}
          pulseRate={bed.twinState.twinPulseRate}
        />
        
        {/* Score overlay */}
        <div className="absolute top-0 right-0 text-right">
          <div className="text-[9px] text-muted-foreground font-bold tracking-widest uppercase">Deterioration</div>
          <div className={`font-mono text-2xl font-bold leading-none ${isCritical ? 'text-danger' : isWarning ? 'text-warning' : 'text-teal'}`}>
            {Math.round(bed.twinState.deteriorationScore * 100)}
            <span className="text-xs text-muted-foreground ml-1">/100</span>
          </div>
        </div>
      </div>

      {/* Bottom: Mini Vitals Grid */}
      <div className="grid grid-cols-2 gap-2 mt-auto">
        <VitalMini icon={<Heart className="w-3 h-3"/>} label="HR" value={Math.round(bed.latestVitals.heartRate)} unit="bpm" trend={bed.trends.heartRate} isAlarm={isCritical && bed.twinState.primaryIssue === 'cardiac'} />
        <VitalMini icon={<Droplets className="w-3 h-3"/>} label="SpO2" value={bed.latestVitals.spo2.toFixed(1)} unit="%" trend={bed.trends.spo2} isAlarm={isCritical && bed.twinState.primaryIssue === 'respiratory'} />
        <VitalMini icon={<Activity className="w-3 h-3"/>} label="BP" value={`${Math.round(bed.latestVitals.systolicBp)}/${Math.round(bed.latestVitals.diastolicBp)}`} unit="mmHg" trend={bed.trends.systolicBp} />
        <VitalMini icon={<Wind className="w-3 h-3"/>} label="RR" value={Math.round(bed.latestVitals.respiratoryRate)} unit="rpm" trend={bed.trends.respiratoryRate} />
      </div>

      {/* Action overlay on hover */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center rounded-lg border border-teal z-10">
        <div className="text-teal font-sans font-bold text-lg tracking-widest uppercase flex items-center gap-2">
          View Detail <Activity className="w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}

function VitalMini({ icon, label, value, unit, trend, isAlarm = false }: any) {
  const getTrendIcon = () => {
    if (trend === 'rising') return '↑';
    if (trend === 'falling') return '↓';
    return '→';
  };
  
  const getTrendColor = () => {
    if (trend === 'rising') return 'text-warning';
    if (trend === 'falling') return 'text-danger';
    return 'text-muted-foreground';
  };

  return (
    <div className={`bg-background/50 border rounded-sm p-2 flex flex-col justify-between ${isAlarm ? 'border-danger/50 bg-danger/10' : 'border-border/50'}`}>
      <div className="flex items-center justify-between mb-1 text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
        <div className="flex items-center gap-1">
          <span className={isAlarm ? 'text-danger' : ''}>{icon}</span>
          <span>{label}</span>
        </div>
        <span className={getTrendColor()}>{getTrendIcon()}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`font-mono text-lg font-bold leading-none ${isAlarm ? 'text-danger' : 'text-foreground'}`}>{value}</span>
        <span className="text-[9px] text-muted-foreground font-mono">{unit}</span>
      </div>
    </div>
  );
}
