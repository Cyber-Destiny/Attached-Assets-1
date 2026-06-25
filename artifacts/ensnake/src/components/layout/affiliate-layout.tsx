import { useAuth } from "@/hooks/use-auth";
import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useGetMe } from "@workspace/api-client-react";
import { getGetMeQueryKey } from "@workspace/api-client-react";
import { 
  LayoutDashboard, 
  BarChart3, 
  Users, 
  Wallet, 
  Bell, 
  LogOut, 
  Activity,
  ClipboardList
} from "lucide-react";

export function AffiliateLayout({ children }: { children: ReactNode }) {
  const { logout, role } = useAuth();
  const [, setLocation] = useLocation();
  const { data: me } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: role === "affiliate",
    }
  });

  if (role !== "affiliate") {
    setLocation("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col hidden md:flex sticky top-0 h-screen">
        <div className="p-6 border-b border-border flex items-center gap-3">
          <Activity className="text-primary w-8 h-8" />
          <span className="font-bold text-xl tracking-wider text-white">ENSNAKE</span>
        </div>
        <nav className="flex-1 py-6 px-3 space-y-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors data-[active=true]:bg-accent data-[active=true]:text-primary">
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </Link>
          <Link href="/stats" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors">
            <BarChart3 className="w-5 h-5" />
            <span className="font-medium">Analytics</span>
          </Link>
          <Link href="/referred-users" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors">
            <Users className="w-5 h-5" />
            <span className="font-medium">Referrals</span>
          </Link>
          <Link href="/withdrawals" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors">
            <Wallet className="w-5 h-5" />
            <span className="font-medium">Payouts</span>
          </Link>
          <Link href="/wager-history" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors">
            <ClipboardList className="w-5 h-5" />
            <span className="font-medium">Wager History</span>
          </Link>
          <Link href="/notifications" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-accent hover:text-primary transition-colors">
            <Bell className="w-5 h-5" />
            <span className="font-medium">Alerts</span>
          </Link>
        </nav>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-accent text-primary flex items-center justify-center font-bold">
              {me?.username?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{me?.username || 'Affiliate'}</p>
              <p className="text-xs text-muted-foreground truncate">{me?.email}</p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur flex items-center px-6 sticky top-0 z-10 md:hidden">
          <div className="flex items-center gap-2">
            <Activity className="text-primary w-6 h-6" />
            <span className="font-bold text-lg text-white">ENSNAKE</span>
          </div>
        </header>
        <div className="flex-1 p-6 md:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
