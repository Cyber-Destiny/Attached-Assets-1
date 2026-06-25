import { useGetAdminStats, getGetAdminStatsQueryKey, useGetAdminDailyStats, getGetAdminDailyStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNaira } from "@/pages/affiliate/dashboard";
import { Users, UserCheck, UserPlus, Coins, Activity, TrendingUp, DollarSign, Wallet } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area } from "recharts";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey() }
  });

  const { data: dailyStats, isLoading: dailyLoading } = useGetAdminDailyStats({ days: 30 }, {
    query: { queryKey: getGetAdminDailyStatsQueryKey({ days: 30 }) }
  });

  const statCards = [
    { title: "Total Affiliates", value: stats?.totalAffiliates || 0, icon: <Users className="w-5 h-5 text-muted-foreground" />, prefix: "" },
    { title: "Active Affiliates", value: stats?.activeAffiliates || 0, icon: <UserCheck className="w-5 h-5 text-muted-foreground" />, prefix: "" },
    { title: "Total Signups", value: stats?.totalSignups || 0, icon: <UserPlus className="w-5 h-5 text-muted-foreground" />, prefix: "" },
    { title: "Total Deposits", value: stats?.totalDeposits || 0, icon: <Coins className="w-5 h-5 text-muted-foreground" />, prefix: "" },
    { title: "Total Wagered", value: stats?.totalWagered || 0, icon: <Activity className="w-5 h-5 text-muted-foreground" />, isCurrency: true },
    { title: "Platform Revenue", value: stats?.totalPlatformRevenue || 0, icon: <TrendingUp className="w-5 h-5 text-muted-foreground" />, isCurrency: true },
    { title: "Commissions Owed", value: stats?.totalCommissionsOwed || 0, icon: <DollarSign className="w-5 h-5 text-muted-foreground" />, isCurrency: true },
    { title: "Pending Withdrawals", value: stats?.pendingWithdrawals || 0, icon: <Wallet className="w-5 h-5 text-amber-500" />, highlight: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">System Overview</h1>
        <p className="text-muted-foreground">Global platform metrics and affiliate performance.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className={`group relative overflow-hidden transition-all duration-300 ${card.highlight ? 'border-amber-500/30 bg-amber-500/5' : 'bg-card border-border hover:border-primary/30'}`}>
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
            <CardTitle className="text-lg">Global Revenue (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {dailyLoading ? (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono">LOADING...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyStats || []}>
                    <defs>
                      <linearGradient id="colorGlobalRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(val) => `₦${(val/1000000)}m`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff' }}
                      formatter={(value: number) => [formatNaira(value), 'Revenue']}
                      labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorGlobalRev)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Global Acquisition (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {dailyLoading ? (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono">LOADING...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyStats || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(val) => format(new Date(val), 'MMM dd')} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: '#fff' }}
                      labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                    />
                    <Line type="monotone" dataKey="signups" name="Signups" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="deposits" name="Deposits" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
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
