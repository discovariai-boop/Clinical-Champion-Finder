import { useGetStaff } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, Clock, AlertCircle } from "lucide-react";

export default function StaffRoster() {
  const { data: staff, isLoading } = useGetStaff({
    query: { refetchInterval: 10000 }
  });

  if (isLoading) {
    return <div className="p-8 font-mono text-teal animate-pulse">Loading roster matrix...</div>;
  }

  const getLoadColor = (score: number) => {
    if (score > 80) return "bg-danger";
    if (score > 60) return "bg-warning";
    return "bg-teal";
  };

  return (
    <div className="flex-1 p-8 flex flex-col h-full overflow-hidden">
      <div className="mb-8 border-b border-border pb-4 max-w-5xl">
        <h2 className="text-3xl font-sans font-bold text-foreground uppercase tracking-widest flex items-center gap-3">
          <BrainCircuit className="w-8 h-8 text-teal" /> Staff Cognitive Load Matrix
        </h2>
        <p className="text-muted-foreground font-mono text-sm mt-2 tracking-wider">MONITORING TEAM FATIGUE AND TASK DISTRIBUTION IN REAL-TIME</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl">
        {staff?.map(member => (
          <div key={member.id} className="border border-border bg-card/40 rounded-lg p-5 flex flex-col gap-4 relative overflow-hidden group hover:border-teal/50 transition-colors">
            
            {member.cognitiveLoadScore > 80 && (
              <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden">
                <div className="absolute top-2 -right-6 bg-danger text-white text-[8px] font-bold py-1 px-8 transform rotate-45 uppercase tracking-widest text-center shadow-lg w-[100px]">
                  Overload
                </div>
              </div>
            )}

            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-sans text-xl font-bold text-foreground uppercase tracking-widest">{member.name}</h3>
                <div className="text-xs font-mono text-muted-foreground mt-1 uppercase tracking-widest flex items-center gap-2">
                  <Badge variant="outline" className={`rounded-sm text-[9px] px-1.5 py-0 border-border ${member.role === 'doctor' ? 'text-teal border-teal/30 bg-teal/10' : ''}`}>
                    {member.role}
                  </Badge>
                  ID: {member.id}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-2">
              <div className="bg-background/50 border border-border rounded p-3 text-center">
                <AlertCircle className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                <div className="text-2xl font-mono font-bold text-foreground leading-none">{member.activeAlerts}</div>
                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Active Alerts</div>
              </div>
              <div className="bg-background/50 border border-border rounded p-3 text-center">
                <Clock className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                <div className="text-2xl font-mono font-bold text-foreground leading-none">{member.shiftHours}<span className="text-xs text-muted-foreground">h</span></div>
                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Shift Duration</div>
              </div>
            </div>

            <div className="mt-2">
              <div className="flex justify-between items-end mb-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Cognitive Load Index</span>
                <span className={`font-mono font-bold ${member.cognitiveLoadScore > 80 ? 'text-danger' : member.cognitiveLoadScore > 60 ? 'text-warning' : 'text-teal'}`}>
                  {member.cognitiveLoadScore}%
                </span>
              </div>
              <div className="h-2 w-full bg-background rounded-full overflow-hidden border border-border">
                <div 
                  className={`h-full ${getLoadColor(member.cognitiveLoadScore)} transition-all duration-1000 ease-out`}
                  style={{ width: `${member.cognitiveLoadScore}%` }}
                />
              </div>
            </div>
            
            {member.cognitiveLoadScore > 80 && (
              <div className="mt-2 text-xs font-mono text-danger border border-danger/30 bg-danger/10 p-2 rounded text-center uppercase tracking-wider">
                Recommendation: Mandate Break
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
