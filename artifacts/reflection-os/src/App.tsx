import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import WardDashboard from "@/pages/ward-dashboard";
import AlertDetail from "@/pages/alert-detail";
import ArOverlay from "@/pages/ar-overlay";
import EventLog from "@/pages/event-log";
import StaffRoster from "@/pages/staff-roster";
import Patents from "@/pages/patents";
import Architecture from "@/pages/architecture";
import SystemStatus from "@/pages/system-status";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={WardDashboard} />
      <Route path="/alert/:bedId" component={AlertDetail} />
      <Route path="/ar-overlay/:bedId" component={ArOverlay} />
      <Route path="/log" component={EventLog} />
      <Route path="/staff" component={StaffRoster} />
      <Route path="/patents" component={Patents} />
      <Route path="/architecture" component={Architecture} />
      <Route path="/system" component={SystemStatus} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Layout>
            <Router />
          </Layout>
        </WouterRouter>
        <Toaster />
        <SonnerToaster theme="dark" position="top-right" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
