import { ShieldCheck, BookOpen, AlertTriangle, ArrowRight, Zap, Target } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Patents() {
  return (
    <div className="flex-1 overflow-auto bg-background">
      <div className="max-w-4xl mx-auto p-8 lg:p-12">
        <header className="mb-12 border-b border-border pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal/10 border border-teal/30 text-teal text-xs font-mono uppercase tracking-widest rounded-sm mb-4">
            <ShieldCheck className="w-3.5 h-3.5" /> Confidential Intellectual Property
          </div>
          <h1 className="text-4xl lg:text-5xl font-sans font-bold text-foreground uppercase tracking-tighter mb-4">
            Defensive Patent Strategy
          </h1>
          <p className="text-lg text-muted-foreground font-mono tracking-wide max-w-2xl">
            Protecting the sovereign IP of the Living Digital Mirror before international deployment. South African provisional filing strategy.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Patent 1 */}
          <div className="border border-border bg-card p-6 rounded-lg relative overflow-hidden group hover:border-teal/50 transition-colors">
            <div className="absolute top-0 right-0 w-32 h-32 bg-teal/5 rounded-full blur-3xl group-hover:bg-teal/10 transition-colors pointer-events-none"></div>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-teal/10 border border-teal/30 rounded flex items-center justify-center text-teal">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Core Claim 01</div>
                <h3 className="text-xl font-sans font-bold uppercase tracking-wide">Vital Fingerprint Baseline</h3>
              </div>
            </div>
            
            <p className="text-sm text-foreground/80 font-mono leading-relaxed mb-6">
              A method for establishing an individualized, continuously updating physiological baseline (the "fingerprint") for a patient, recognizing that normal for an 80yo smoker is critical for a 20yo athlete.
            </p>
            
            <div className="space-y-3 font-mono text-xs border-t border-border pt-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Status:</span>
                <span className="text-teal font-bold">Drafting</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Filing Jurisdiction:</span>
                <span className="text-foreground">CIPC (South Africa)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Estimated Cost:</span>
                <span className="text-foreground font-bold">ZAR 8,000</span>
              </div>
            </div>
          </div>

          {/* Patent 2 */}
          <div className="border border-border bg-card p-6 rounded-lg relative overflow-hidden group hover:border-warning/50 transition-colors">
            <div className="absolute top-0 right-0 w-32 h-32 bg-warning/5 rounded-full blur-3xl group-hover:bg-warning/10 transition-colors pointer-events-none"></div>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-warning/10 border border-warning/30 rounded flex items-center justify-center text-warning">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Core Claim 02</div>
                <h3 className="text-xl font-sans font-bold uppercase tracking-wide">Swarm Engine Validation</h3>
              </div>
            </div>
            
            <p className="text-sm text-foreground/80 font-mono leading-relaxed mb-6">
              A distributed consensus mechanism where edge nodes communicate laterally to cross-validate alerts, drastically reducing alarm fatigue by catching sensor artifacts and false positives before alerting staff.
            </p>
            
            <div className="space-y-3 font-mono text-xs border-t border-border pt-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Status:</span>
                <span className="text-warning font-bold">Concept Finalized</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Filing Jurisdiction:</span>
                <span className="text-foreground">CIPC (South Africa)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Estimated Cost:</span>
                <span className="text-foreground font-bold">ZAR 8,000</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card/40 border border-border rounded-lg p-6 flex flex-col md:flex-row gap-6 items-center">
          <div className="flex-shrink-0 w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center">
            <BookOpen className="w-8 h-8 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <h4 className="text-lg font-bold uppercase tracking-widest mb-2 font-sans">Timeline & Investment</h4>
            <p className="text-sm font-mono text-muted-foreground leading-relaxed mb-4">
              Filing two provisional patents with CIPC secures a 12-month priority window worldwide under the Paris Convention. This creates an immediate asset for valuation while delaying the massive costs of PCT/international filing until Series A funding is secured.
            </p>
            <div className="flex items-center gap-4 text-xs font-mono font-bold uppercase tracking-widest">
              <div className="text-teal">Total CapEx: ZAR 16,000</div>
              <div className="text-muted-foreground">•</div>
              <div className="text-foreground">ROI: Protected IP Moat</div>
            </div>
          </div>
          <div className="flex-shrink-0 w-full md:w-auto">
            <Button className="w-full md:w-auto bg-teal text-teal-foreground hover:bg-teal/80 font-mono uppercase tracking-widest font-bold">
              View Legal Drafts <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
