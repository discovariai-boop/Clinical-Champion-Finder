import { useGetEventLog } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function EventLog() {
  const { data: logs, isLoading } = useGetEventLog({
    query: { refetchInterval: 5000 }
  });

  if (isLoading) {
    return <div className="p-8 font-mono text-teal animate-pulse">Decrypting log ledger...</div>;
  }

  const getSeverityColor = (sev: string | null) => {
    if (sev === 'critical') return 'text-danger border-danger bg-danger/10';
    if (sev === 'warning') return 'text-warning border-warning bg-warning/10';
    return 'text-muted-foreground border-border bg-background';
  };

  const getEventTypeStyle = (type: string) => {
    switch(type) {
      case 'alert_fired': return 'text-danger';
      case 'alert_accepted': return 'text-teal';
      case 'alert_escalated': return 'text-warning';
      case 'intervention': return 'text-primary';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="flex-1 p-8 flex flex-col h-full overflow-hidden">
      <div className="mb-6 border-b border-border pb-4">
        <h2 className="text-3xl font-sans font-bold text-foreground uppercase tracking-widest">Immutable Event Log</h2>
        <p className="text-muted-foreground font-mono text-sm mt-2 tracking-wider">CRYPTOGRAPHICALLY VERIFIED AUDIT TRAIL OF ALL DECISIONS</p>
      </div>

      <div className="border border-border rounded-lg bg-card/40 flex-1 overflow-auto">
        <Table>
          <TableHeader className="bg-card/80 sticky top-0 z-10 backdrop-blur-md">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground w-[180px]">Timestamp</TableHead>
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Event Type</TableHead>
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Patient/Bed</TableHead>
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Severity</TableHead>
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground w-1/3">Details</TableHead>
              <TableHead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Staff</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="font-mono text-sm">
            {logs?.map((log) => (
              <TableRow key={log.id} className="border-border hover:bg-card/60 transition-colors">
                <TableCell className="text-muted-foreground text-xs">
                  {format(new Date(log.timestamp), "yyyy-MM-dd HH:mm:ss.SSS")}
                </TableCell>
                <TableCell className={`uppercase tracking-wider font-bold text-xs ${getEventTypeStyle(log.eventType)}`}>
                  {log.eventType.replace('_', ' ')}
                </TableCell>
                <TableCell>
                  <div className="text-foreground">{log.patientName}</div>
                  <div className="text-[10px] text-muted-foreground">ID: {log.bedId}</div>
                </TableCell>
                <TableCell>
                  {log.severity && (
                    <Badge variant="outline" className={`rounded-sm text-[10px] uppercase tracking-wider ${getSeverityColor(log.severity)}`}>
                      {log.severity}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-foreground/80 text-xs">
                  {log.details}
                </TableCell>
                <TableCell className="text-teal font-bold uppercase text-xs tracking-wider">
                  {log.staffName || '-'}
                </TableCell>
              </TableRow>
            ))}
            {(!logs || logs.length === 0) && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No events logged in the current window.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
