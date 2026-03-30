import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useToggleOffline, useGetSystemStatus } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, Activity, WifiOff, Users, BookOpen, Server, FileText } from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { isConnected } = useWebSocket();
  const toggleOffline = useToggleOffline();
  
  const { data: sysStatus } = useGetSystemStatus({
    query: {
      queryKey: ["sysStatus"],
      refetchInterval: 5000,
    }
  });

  const isOffline = sysStatus?.offlineMode;

  const handleToggleOffline = () => {
    toggleOffline.mutate({});
  };

  const navItems = [
    { path: "/", label: "Ward", icon: Activity },
    { path: "/log", label: "Event Log", icon: FileText },
    { path: "/staff", label: "Staff", icon: Users },
    { path: "/patents", label: "Patents", icon: BookOpen },
    { path: "/architecture", label: "Architecture", icon: Server },
    { path: "/system", label: "System Status", icon: Activity },
  ];

  // If we're on an alert detail page, add it temporarily to nav
  const isAlertRoute = location.startsWith('/alert/');
  if (isAlertRoute) {
    navItems.splice(1, 0, { path: location, label: "Alert Detail", icon: AlertCircle });
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-mono overflow-hidden">
      {/* Scanline overlay */}
      <div className="scanline"></div>
      
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-warning text-warning-foreground py-1.5 px-4 text-center font-bold text-sm tracking-widest uppercase flex items-center justify-center gap-2 z-50">
          <WifiOff className="w-4 h-4" />
          OFFLINE MODE — Edge node operating autonomously
        </div>
      )}

      {/* Top Nav */}
      <header className="border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex h-14 items-center px-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-8 h-8">
              <div className="absolute w-full h-full border-2 border-teal rounded-sm rotate-45 opacity-50"></div>
              <div className="w-2 h-2 bg-teal rounded-full animate-pulse"></div>
            </div>
            <h1 className="font-sans text-xl font-bold tracking-widest text-teal uppercase">
              Reflection OS
            </h1>
          </div>

          <nav className="flex items-center gap-1 flex-1 px-4">
            {navItems.map((item) => {
              const active = location === item.path;
              return (
                <Link key={item.path} href={item.path}>
                  <Button 
                    variant={active ? "secondary" : "ghost"}
                    className={`h-9 px-4 rounded-none border-b-2 font-semibold uppercase tracking-wider text-xs transition-all ${
                      active 
                        ? "border-teal text-teal bg-teal/10" 
                        : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5 mr-2" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-2 border border-border px-3 py-1.5 rounded bg-background">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-teal animate-pulse' : 'bg-danger'}`}></div>
              <span className={isConnected ? 'text-teal' : 'text-danger'}>
                {isConnected ? 'LIVE WS' : 'RECONNECTING...'}
              </span>
            </div>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleToggleOffline}
              className={`h-8 uppercase tracking-widest text-[10px] font-bold ${
                isOffline 
                  ? 'border-warning text-warning hover:bg-warning/10' 
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {isOffline ? 'Go Online' : 'Force Offline'}
            </Button>
            
            <div className="flex items-center gap-2 border-l border-border pl-4">
              <div className="text-right leading-none">
                <div className="text-[10px] text-muted-foreground">ID</div>
                <div className="font-bold text-teal">NURSE_01</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 crt flex flex-col">
        {children}
      </main>
    </div>
  );
}
