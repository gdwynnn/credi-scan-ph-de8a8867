import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Cloud, Cpu, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  selectVerificationTier,
  useVerificationUsage,
  VERIFICATION_LIMITS,
  type VerificationTier,
} from "@/lib/verification-quota";
import { selectVerificationMode, useVerificationMode } from "@/lib/verification-mode";

const NAV = [
  { to: "/", label: "Investigate" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const usage = useVerificationUsage();
  const mode = useVerificationMode();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const limit = VERIFICATION_LIMITS[usage.tier];
  const tierLabel = usage.tier === "paid-demo" ? "Paid demo" : "Basic";

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-40">
      <div className="px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="logo-mark h-8 w-8 rounded-md bg-primary text-primary-foreground grid place-items-center">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="font-serif text-lg">SURI</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Unbiased Research &amp; Verification
            </div>
          </div>
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto text-sm">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="nav-link rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              activeProps={{ className: "bg-muted text-foreground font-medium" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 px-2 sm:px-3" aria-label={`${mode === "hybrid-local" ? "Hybrid Local Check" : "Cloud verification"} tier and daily usage`}>
                {mode === "hybrid-local" ? <Cpu className="h-4 w-4" /> : <Cloud className="h-4 w-4" />}
                <span className="hidden md:inline">{tierLabel}</span>
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">{usage.used}/{limit}</Badge>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Processing mode</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(value) => {
                  if (value === "cloud" || value === "hybrid-local") selectVerificationMode(value);
                }}
              >
                <DropdownMenuRadioItem value="cloud" className="items-start py-2.5">
                  <span><span className="block">Cloud official check</span><span className="block text-xs font-normal text-muted-foreground">Live evidence determines the official result</span></span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="hybrid-local" className="items-start py-2.5">
                  <span><span className="block">Hybrid Local Check</span><span className="block text-xs font-normal text-muted-foreground">This device checks wording; cloud evidence still sets the verdict</span></span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Cloud verification · thesis demo</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={usage.tier}
                onValueChange={(value) => {
                  if (value === "basic" || value === "paid-demo") selectVerificationTier(value as VerificationTier);
                }}
              >
                <DropdownMenuRadioItem value="basic" className="items-start py-2.5">
                  <span><span className="block">Basic</span><span className="block text-xs font-normal text-muted-foreground">5 official reports per Manila day</span></span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuItem onSelect={() => setUpgradeOpen(true)} className="items-start py-2.5">
                <span><span className="block">Paid tier simulation</span><span className="block text-xs text-muted-foreground">100 official reports/day · no payment</span></span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <p className="px-2 py-1.5 text-[11px] leading-relaxed text-muted-foreground">Hybrid wording signals are supplemental only; they do not prove a claim or change the official cloud verdict. Demo limits are stored in this browser only.</p>
            </DropdownMenuContent>
          </DropdownMenu>
          <ThemeToggle />
        </div>
      </div>
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activate the paid-tier simulation?</DialogTitle>
            <DialogDescription>This is a presentation demo only. It will not ask for payment or charge anyone.</DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-3"><span className="font-semibold">Researcher demo</span><span className="font-mono text-sm">₱0 · no charge</span></div>
            <p className="mt-2 text-sm text-muted-foreground">Up to 100 official verification reports each Manila calendar day. Casual conversations and clarification questions remain unlimited.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpgradeOpen(false)}>Stay on Basic</Button>
            <Button onClick={() => { selectVerificationTier("paid-demo"); setUpgradeOpen(false); }}>Activate demo tier</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}

export function SiteFooter() {
  return null;
}
