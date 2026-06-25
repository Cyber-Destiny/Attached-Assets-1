import { useGetMyStats, getGetMyStatsQueryKey, useGetMyDailyStats, getGetMyDailyStatsQueryKey, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MousePointerClick, UserPlus, Coins, Activity, TrendingUp, DollarSign, ArrowUpRight, Wallet, Copy, Check } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function AffiliateDashboard() {
  const [copied, setCopied] = useState(false);

  const { data: me } = useGetMe({
    query: { queryKey: getGetMeQueryKey() }
  });

  const { data: stats, isLoading: statsLoading } = useGetMyStats({
    query: { queryKey: getGetMyStatsQueryKey() }
  });

  const { data: dailyStats, isLoading: dailyLoading } = useGetMyDailyStats({days: 7}, {
    query: { queryKey: getGetMyDailyStatsQueryKey({days: 7}) }
  });

  const copyLink = () => {
    if (me?.referralLink) {
      navigator.clipboard.writeText(me.referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const statCards = [
    { title: "Total Clicks", value: stats?.totalClicks || 0, icon: <MousePointerClick className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, prefix: "" },
    { title: "Total Signups", value: stats?.totalSignups || 0, icon: <UserPlus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, prefix: "" },
    { title: "Depositors", value: stats?.depositors || 0, icon: <Coins className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, prefix: "" },
    { title: "Total Wagered", value: stats?.totalWagered || 0, icon: <Activity className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, isCurrency: true },
    { title: "Platform Revenue", value: stats?.platformRevenue || 0, icon: <TrendingUp className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, isCurrency: true },
    { title: "Total Commission", value: stats?.totalCommission || 0, icon: <DollarSign className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, isCurrency: true },
    { title: "Total Paid", value: stats?.totalPaid || 0, icon: <ArrowUpRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />, isCurrency: true },
    { title: "Available Balance", value: stats?.availableBalance || 0, icon: <Wallet className="w-5 h-5 text-primary" />, isCurrency: true, highlight: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Operations Center</h1>
          <p className="text-muted-foreground">Monitor your performance matrix and revenue generation.</p>
        </div>
        
        <div className="bg-card border border-border p-2 rounded-lg flex items-center gap-3">
          <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold px-2">Referral Link</div>
          <div className="bg-black text-white px-3 py-1.5 rounded text-sm font-mono border border-border/50 min-w-[200px] truncate">
            {me?.referralLink || "Loading..."}
          </div>
          <Button size="icon" variant="ghost" onClick={copyLink} className="hover:bg-primary/20 hover:text-primary">
            {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className={`group relative overflow-hidden transition-all duration-300 hover:border-primary/50 ${card.highlight ? 'border-primary/30 shadow-[0_0_15px_rgba(0,255,65,0.1)]' : ''}`}>
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl -mr-10 -mt-10 transition-opacity group-hover:bg-primary/10"></div>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
                {card.icon}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono tracking-tight text-white">
                  {statsLoading ? "..." : (card.isCurrency ? formatNaira(card.value) : card.value.toLocaleString())}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Commission Genesis (7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {dailyLoading ? (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono">Loading data stream...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyStats || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickFormatter={(val) => `₦${(val/1000)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff' }}
                      formatter={(value: number) => [formatNaira(value), 'Commission']}
                      labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                    />
                    <Line type="monotone" dataKey="commissions" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--card))', stroke: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, fill: 'hsl(var(--primary))' }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Acquisition Funnel (7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {dailyLoading ? (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono">Loading data stream...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyStats || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickFormatter={(val) => format(new Date(val), 'MMM dd')}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff' }}
                      labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                    />
                    <Line type="monotone" dataKey="clicks" name="Clicks" stroke="hsl(var(--muted-foreground))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="signups" name="Signups" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
