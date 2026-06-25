import { useState } from "react";
import { useGetMyWagerTransactions, getGetMyWagerTransactionsQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronLeft, ChevronRight, Zap, TrendingUp, DollarSign, Percent } from "lucide-react";
import { formatNaira } from "@/lib/format";

const LIMIT = 20;

export default function WagerTransactions() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data, isLoading } = useGetMyWagerTransactions(
    { page, limit: LIMIT, username: debouncedSearch || undefined },
    { query: { queryKey: getGetMyWagerTransactionsQueryKey({ page, limit: LIMIT, username: debouncedSearch || undefined }) } }
  );

  const transactions = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout((window as any)._wagerSearchTimer);
    (window as any)._wagerSearchTimer = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 350);
  };

  const totalWagered = transactions.reduce((s, t) => s + t.wagerAmount, 0);
  const totalRevenue = transactions.reduce((s, t) => s + t.platformRevenue, 0);
  const totalCommission = transactions.reduce((s, t) => s + t.commissionEarned, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Wager History</h1>
        <p className="text-muted-foreground mt-1">Per-transaction breakdown of every bet placed by your referrals</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border bg-card">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Page Wagered</span>
              <Zap className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{formatNaira(totalWagered)}</p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Platform Revenue</span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{formatNaira(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Commission Earned</span>
              <DollarSign className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-primary tabular-nums">{formatNaira(totalCommission)}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-white text-base">Transaction Log</CardTitle>
              <CardDescription className="text-muted-foreground">{total.toLocaleString()} total transactions</CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Filter by username..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9 bg-background border-border text-white placeholder:text-muted-foreground"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground font-medium">Time</TableHead>
                  <TableHead className="text-muted-foreground font-medium">Player</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">Wager Amount</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">Platform Fee</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">Platform Revenue</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">Commission %</TableHead>
                  <TableHead className="text-muted-foreground font-medium text-right">You Earned</TableHead>
                  <TableHead className="text-muted-foreground font-medium">Game Ref</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i} className="border-border">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-full bg-muted" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : transactions.length === 0 ? (
                  <TableRow className="border-border">
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      No transactions yet. When your referrals place bets, each one appears here.
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((tx, i) => (
                    <motion.tr
                      key={tx.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-border hover:bg-accent/30 transition-colors"
                    >
                      <TableCell className="text-muted-foreground text-sm tabular-nums whitespace-nowrap">
                        {format(new Date(tx.createdAt), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-white">{tx.username}</span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-white tabular-nums">
                        {formatNaira(tx.wagerAmount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className="border-border text-muted-foreground font-mono text-xs">
                          {tx.platformFeePercent}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-white tabular-nums">
                        {formatNaira(tx.platformRevenue)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex items-center gap-1 text-primary font-mono text-sm">
                          <Percent className="w-3 h-3" />{tx.commissionPercent}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-bold text-primary tabular-nums font-mono">
                          {formatNaira(tx.commissionEarned)}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {tx.gameRef ? (
                          <Badge variant="outline" className="border-border text-xs">{tx.gameRef}</Badge>
                        ) : (
                          <span className="text-muted-foreground/50">—</span>
                        )}
                      </TableCell>
                    </motion.tr>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-border">
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages} ({total.toLocaleString()} records)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="border-border text-white hover:bg-accent hover:text-primary"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="border-border text-white hover:bg-accent hover:text-primary"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
