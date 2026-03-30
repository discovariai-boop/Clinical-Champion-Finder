import { Server, Cpu, Network, Database, Lock, Globe, Smartphone, ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Architecture() {
  return (
    <div className="flex-1 overflow-auto bg-background p-8 lg:p-12 font-mono">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 border-b border-border pb-6">
          <h1 className="text-3xl lg:text-4xl font-sans font-bold text-foreground uppercase tracking-widest mb-2">
            System Architecture
          </h1>
          <p className="text-sm text-teal tracking-widest uppercase">
            RESILIENT • EDGE-FIRST • SOVEREIGN
          </p>
        </header>

        <div className="relative mb-20">
          {/* Central Line */}
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border -translate-x-1/2 hidden md:block"></div>

          <div className="flex flex-col gap-12">
            
            {/* Edge Layer */}
            <ArchNode 
              icon={<Cpu className="w-6 h-6 text-foreground" />}
              title="01 / Edge Sensor Layer"
              color="border-border"
              align="left"
            >
              <p className="text-sm text-muted-foreground mb-4">Hardened microcontrollers running custom C++ firmware attached to existing dumb hospital hardware (BP cuffs, pulse ox).</p>
              <ul className="text-xs text-foreground/80 space-y-2">
                <li>• 100Hz local sampling rate</li>
                <li>• Real-time artifact rejection</li>
                <li>• Battery backed (48h runtime)</li>
              </ul>
            </ArchNode>

            {/* Gateway Layer */}
            <ArchNode 
              icon={<Network className="w-6 h-6 text-teal" />}
              title="02 / Ward Gateway (The Swarm)"
              color="border-teal/50"
              align="right"
              highlight="teal"
            >
              <p className="text-sm text-muted-foreground mb-4">Local Raspberry Pi / NUC in each ward acting as the primary brain. Operates 100% offline if internet drops.</p>
              <ul className="text-xs text-foreground/80 space-y-2">
                <li>• WebSocket multiplexing</li>
                <li>• Local SQLite / Drizzle ORM</li>
                <li>• Inter-bed Swarm Validation Engine</li>
              </ul>
              <Badge variant="outline" className="mt-4 border-teal text-teal text-[10px] uppercase tracking-widest rounded-sm bg-teal/5">
                Current Operational Mode
              </Badge>
            </ArchNode>

            {/* Application Layer */}
            <ArchNode 
              icon={<Smartphone className="w-6 h-6 text-warning" />}
              title="03 / Reflection OS Interface"
              color="border-warning/50"
              align="left"
              highlight="warning"
            >
              <p className="text-sm text-muted-foreground mb-4">React/Vite web application accessed via locked-down tablets or central nurse station monitors.</p>
              <ul className="text-xs text-foreground/80 space-y-2">
                <li>• Living Twin SVG Rendering Engine</li>
                <li>• WebGL accelerated charting</li>
                <li>• Military-grade dark UI</li>
              </ul>
            </ArchNode>

            {/* Cloud/Core Layer */}
            <ArchNode 
              icon={<Server className="w-6 h-6 text-primary" />}
              title="04 / Core Cloud Aggregator"
              color="border-border"
              align="right"
            >
              <p className="text-sm text-muted-foreground mb-4">Centralized PostgreSQL database for longitudinal analytics, machine learning model training, and NHI reporting.</p>
              <ul className="text-xs text-foreground/80 space-y-2">
                <li>• Asynchronous sync from edge nodes</li>
                <li>• Immutable event ledger</li>
                <li>• Predictive AI model generation</li>
              </ul>
            </ArchNode>
          </div>
        </div>

        {/* Phase 2 Roadmap */}
        <div className="border border-teal/30 bg-teal/5 rounded-lg p-8 mt-12">
          <h3 className="text-xl font-sans font-bold text-teal uppercase tracking-widest mb-6 border-b border-teal/20 pb-4">
            Phase 2: R&D Roadmap
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <RoadmapItem title="TensorFlow Lite Edge AI" desc="Moving predictive models directly onto the ward gateway for zero-latency deterioration forecasting." />
            <RoadmapItem title="ARCore Heads-up Display" desc="Smart glasses integration allowing nurses to see the Living Twin overlaid directly above the physical bed." />
            <RoadmapItem title="SA Voice Model (11 Lang)" desc="Local NLP model capable of parsing patient distress vocalizations in all 11 official South African languages." />
            <RoadmapItem title="NHI FHIR Bridge" desc="Automated compliance reporting module formatting data to HL7 FHIR standards for government integration." />
          </div>
        </div>

      </div>
    </div>
  );
}

function ArchNode({ icon, title, children, align, color, highlight }: any) {
  const isLeft = align === 'left';
  return (
    <div className={`flex flex-col md:flex-row w-full ${isLeft ? 'md:justify-start' : 'md:justify-end'} relative`}>
      <div className={`w-full md:w-5/12 border ${color} bg-card/40 backdrop-blur-sm p-6 rounded-lg relative z-10 
        ${highlight === 'teal' ? 'shadow-[0_0_20px_rgba(0,196,167,0.1)]' : highlight === 'warning' ? 'shadow-[0_0_20px_rgba(245,166,35,0.1)]' : ''}
      `}>
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded bg-background border border-border flex items-center justify-center shrink-0">
            {icon}
          </div>
          <h3 className="text-lg font-bold uppercase tracking-widest text-foreground">{title}</h3>
        </div>
        {children}
      </div>
      
      {/* Connector line to center */}
      <div className={`hidden md:block absolute top-1/2 -translate-y-1/2 w-[8.33%] h-px border-t border-dashed ${color}
        ${isLeft ? 'right-1/2 translate-x-full' : 'left-1/2 -translate-x-full'}
      `}></div>
      
      {/* Center Node */}
      <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-background border-2 border-border z-20 items-center justify-center">
        <div className={`w-1.5 h-1.5 rounded-full ${highlight === 'teal' ? 'bg-teal' : highlight === 'warning' ? 'bg-warning' : 'bg-muted-foreground'}`}></div>
      </div>
    </div>
  );
}

function RoadmapItem({ title, desc }: { title: string, desc: string }) {
  return (
    <div className="border border-teal/20 bg-background/50 p-4 rounded hover:border-teal/50 transition-colors">
      <div className="text-sm font-bold text-foreground uppercase tracking-widest mb-2 flex items-center gap-2">
        <div className="w-1.5 h-1.5 bg-teal rounded-full animate-pulse"></div>
        {title}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {desc}
      </p>
    </div>
  );
}
