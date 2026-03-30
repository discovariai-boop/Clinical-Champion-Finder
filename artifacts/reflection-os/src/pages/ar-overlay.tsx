import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetBedState } from "@workspace/api-client-react";
import { LivingTwin } from "@/components/living-twin";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2 } from "lucide-react";

const PROTOCOL_STEPS = [
  "Verify Airway Patency",
  "Administer High-Flow O2",
  "Secure IV Access (x2)",
  "Draw Stat Labs (VBG, Lactate)",
  "Prepare Push-Dose Pressors"
];

export default function ArOverlay() {
  const params = useParams();
  const bedId = params.bedId!;
  const [, setLocation] = useLocation();
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const { data: bed } = useGetBedState(bedId, {
    query: { queryKey: ["bed", bedId], refetchInterval: 2000 }
  });

  if (!bed) return null;

  const toggleStep = (idx: number) => {
    setCompletedSteps(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const isComplete = completedSteps.size === PROTOCOL_STEPS.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center font-mono overflow-hidden">
      
      {/* Exit Button */}
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute top-6 right-6 text-muted-foreground hover:text-white border border-border hover:border-white z-50 rounded-full"
        onClick={() => setLocation(`/alert/${bedId}`)}
      >
        <X className="w-6 h-6" />
      </Button>

      {/* AR HUD Elements */}
      <div className="absolute top-6 left-6 text-teal opacity-70">
        <div className="text-xs uppercase tracking-[0.3em] font-bold">AR SIMULATION HUD</div>
        <div className="text-[10px]">FOV: 45° • LATENCY: 12ms</div>
      </div>

      <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end text-muted-foreground text-[10px] tracking-widest uppercase opacity-50">
        <div>SYS: REFLECTION_OS v0.1</div>
        <div>CALIBRATED FOR: {bed.latestVitals.patientName}</div>
      </div>

      {/* Center Graphic */}
      <div className="relative w-full max-w-4xl h-[600px] flex items-center justify-center">
        
        {/* Reticle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
          <div className="w-[500px] h-[500px] border border-teal rounded-full border-dashed animate-[spin_60s_linear_infinite]"></div>
          <div className="absolute w-[400px] h-[400px] border border-teal rounded-full border-dotted animate-[spin_40s_linear_reverse_infinite]"></div>
        </div>

        {/* Large Twin */}
        <div className="relative z-10 scale-125 drop-shadow-[0_0_30px_rgba(0,196,167,0.2)]">
          <LivingTwin 
            size={400}
            status={bed.twinState.status}
            heartRate={bed.latestVitals.heartRate}
            spo2={bed.latestVitals.spo2}
            respiratoryRate={bed.latestVitals.respiratoryRate}
            glowZone={bed.twinState.twinGlowZone}
            pulseRate={bed.twinState.twinPulseRate}
          />
        </div>

        {/* Floating Protocol Cards */}
        <div className="absolute inset-0 pointer-events-none">
          {PROTOCOL_STEPS.map((step, idx) => {
            // Position cards in a rough circle around the center
            const angle = (idx / PROTOCOL_STEPS.length) * Math.PI * 2 - Math.PI / 2;
            const radius = 350;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const isDone = completedSteps.has(idx);

            return (
              <motion.div
                key={idx}
                className="absolute left-1/2 top-1/2 pointer-events-auto"
                style={{ 
                  x: `calc(-50% + ${x}px)`, 
                  y: `calc(-50% + ${y}px)` 
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <div 
                  onClick={() => toggleStep(idx)}
                  className={`
                    cursor-pointer p-4 rounded-lg border backdrop-blur-md transition-all duration-300 w-64
                    ${isDone 
                      ? 'bg-teal/10 border-teal/50 text-teal/50' 
                      : 'bg-card/40 border-warning/50 text-foreground hover:bg-card/60 hover:border-warning hover:shadow-[0_0_15px_rgba(245,166,35,0.2)]'
                    }
                  `}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 shrink-0 ${isDone ? 'text-teal' : 'text-warning'}`}>
                      {isDone ? <CheckCircle2 className="w-5 h-5" /> : <div className="w-5 h-5 border-2 border-warning rounded-sm flex items-center justify-center text-[10px] font-bold">{idx + 1}</div>}
                    </div>
                    <div className={`text-sm font-bold uppercase tracking-wider leading-snug ${isDone ? 'line-through' : ''}`}>
                      {step}
                    </div>
                  </div>
                </div>
                
                {/* Connector line to center */}
                <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] h-[200%] pointer-events-none -z-10 opacity-30">
                  <line 
                    x1="50%" y1="50%" 
                    x2={`${50 - Math.cos(angle)*100}%`} 
                    y2={`${50 - Math.sin(angle)*100}%`} 
                    stroke={isDone ? '#00c4a7' : '#f5a623'} 
                    strokeWidth="1" strokeDasharray="4 4"
                  />
                </svg>
              </motion.div>
            );
          })}
        </div>
      </div>

      {isComplete && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-teal text-teal-foreground px-8 py-4 rounded font-bold text-xl uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(0,196,167,0.5)] flex items-center gap-3"
        >
          <CheckCircle2 className="w-6 h-6" /> Protocol Complete
        </motion.div>
      )}
    </div>
  );
}
