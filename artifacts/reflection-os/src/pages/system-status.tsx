import { useGetSystemStatus, useToggleOffline } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Server, WifiOff, Activity, Users, ShieldAlert, Cpu, HardDrive } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function SystemStatus() {
  const { data: status, isLoading } = useGetSystemStatus({
    query: { refetchInterval: 5000 }
  });

  const toggleOffline = useToggleOffline();

  if (isLoading || !status) {
    return <div className="p-8 font-mono text-teal animate-pulse">Querying core diagnostics...</div>;
  }

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600*24));
    const h = Math.floor(seconds % (3600*24) / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    return `${d}d ${h}h ${m}m`;
  };

  return (
    <div className="flex-1 overflow-auto bg-background p-8 font-mono">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10 flex justify-between items-end border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-sans font-bold text-foreground uppercase tracking-widest flex items-center gap-3">
              <Server className="w-8 h-8 text-muted-foreground" /> Core Diagnostics
            </h1>
            <p className="text-muted-foreground text-sm mt-2 tracking-wider">SYSTEM HEALTH & GATEWAY METRICS</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className={`px-3 py-1.5 border rounded uppercase tracking-widest text-xs font-bold flex items-center gap-2 ${
              status.offlineMode ? 'border-warning text-warning bg-warning/10' : 'border-teal text-teal bg-teal/10'
            }`}>
              <div className={`w-2 h-2 rounded-full ${status.offlineMode ? 'bg-warning animate-pulse' : 'bg-teal'}`}></div>
              {status.offlineMode ? 'Local Mode Active' : 'Cloud Synced'}
            </div>
            
            <Button 
              variant="outline"
              className={`h-9 font-mono uppercase tracking-widest text-xs ${
                status.offlineMode ? 'border-teal text-teal hover:bg-teal/20' : 'border-warning text-warning hover:bg-warning/20'
              }`}
              onClick={() => toggleOffline.mutate({})}
              disabled={toggleOffline.isPending}
            >
              {status.offlineMode ? 'Reconnect to Cloud' : 'Force Airgap Mode'}
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <MetricCard 
            icon={<Activity className="text-teal" />}
            label="Gateway Uptime"
            value={formatUptime(status.uptime)}
            subtext="Since last hard reset"
          />
          <MetricCard 
            icon={<Users className="text-primary" />}
            label="Connected Clients"
            value={status.connectedClients}
            subtext="Active tablet/monitor sessions"
          />
          <MetricCard 
            icon={<ShieldAlert className={status.criticalAlertsActive > 0 ? "text-danger animate-pulse" : "text-muted-foreground"} />}
            label="Active Critical"
            value={status.criticalAlertsActive}
            subtext="Unresolved code blue/red"
            isAlert={status.criticalAlertsActive > 0}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-border bg-card/30 p-6 rounded-lg">
            <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6 flex items-center gap-2">
              <HardDrive className="w-4 h-4" /> Edge Node Resources
            </h3>
            <div className="space-y-6">
              <ResourceBar label="CPU Load (Swarm Processing)" percent={42} color="bg-teal" />
              <ResourceBar label="Memory (Local Buffer)" percent={68} color="bg-warning" />
              <ResourceBar label="Disk Space (Event Ledger)" percent={12} color="bg-teal" />
            </div>
          </div>

          <div className="border border-border bg-card/30 p-6 rounded-lg flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                <WifiOff className="w-4 h-4" /> Sovereign Mode Rules
              </h3>
              <p className="text-xs text-foreground/70 leading-relaxed mb-4">
                If the hospital loses internet connectivity (load shedding, cable theft), this local gateway automatically airgaps. 
                All data is buffered to the local SQLite ledger. The Swarm Engine continues to validate alerts purely via local network.
              </p>
            </div>
            
            <div className="bg-background border border-border p-4 rounded">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Total Alerts Handled Today</div>
              <div className="text-3xl font-bold text-foreground">{status.totalAlertsToday}</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, subtext, isAlert }: any) {
  return (
    <div className={`border bg-card/40 p-5 rounded-lg flex flex-col justify-between ${isAlert ? 'border-danger shadow-[0_0_15px_rgba(232,75,75,0.15)]' : 'border-border'}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</div>
        {icon}
      </div>
      <div>
        <div className={`text-3xl font-bold leading-none mb-2 ${isAlert ? 'text-danger' : 'text-foreground'}`}>{value}</div>
        <div className="text-[10px] text-muted-foreground uppercase">{subtext}</div>
      </div>
    </div>
  );
}

function ResourceBar({ label, percent, color }: any) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-2">
        <span className="text-foreground uppercase tracking-wider">{label}</span>
        <span className="text-muted-foreground">{percent}%</span>
      </div>
      <div className="h-1.5 w-full bg-background border border-border rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}
