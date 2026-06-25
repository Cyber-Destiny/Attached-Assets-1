import { useState } from "react";
import { useGetMyReferredUsers, getGetMyReferredUsersQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNaira } from "@/lib/format";
import { Search, ChevronLeft, ChevronRight, User } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

export default function AffiliateReferredUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const limit = 10;

  const { data, isLoading } = useGetMyReferredUsers(
    { page, limit, search: debouncedSearch },
    { query: { queryKey: getGetMyReferredUsersQueryKey({ page, limit, search: debouncedSearch }) } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Referred Players</h1>
        <p className="text-muted-foreground">Manage and track your acquired user base.</p>
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex items-center gap-4 bg-card/50">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by username..." 
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1); // Reset page on search
              }}
              className="pl-9 bg-black border-border focus-visible:ring-primary text-white"
            />
          </div>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-black/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">User</TableHead>
                <TableHead className="text-muted-foreground">Join Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Total Wagered</TableHead>
                <TableHead className="text-right text-muted-foreground">Rev. Generated</TableHead>
                <TableHead className="text-right text-primary">Your Commission</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground font-mono">
                    FETCHING RECORDS...
                  </TableCell>
                </TableRow>
              ) : data?.data && data.data.length > 0 ? (
                data.data.map((user) => (
                  <TableRow key={user.id} className="border-border hover:bg-accent/5">
                    <TableCell className="font-medium text-white flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-primary">
                        <User className="w-4 h-4" />
                      </div>
                      {user.username}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.joinDate), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      {user.hasDeposited ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                          Deposited
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground border border-border">
                          Registered
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatNaira(user.totalWagered)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatNaira(user.revenueGenerated)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-primary font-bold">
                      {formatNaira(user.commissionGenerated)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No players found matching your criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        {data && data.total > 0 && (
          <div className="p-4 border-t border-border flex items-center justify-between bg-card/50">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-white">{((page - 1) * limit) + 1}</span> to <span className="font-medium text-white">{Math.min(page * limit, data.total)}</span> of <span className="font-medium text-white">{data.total}</span> users
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="border-border text-white hover:bg-accent"
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Prev
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => p + 1)}
                disabled={page * limit >= data.total}
                className="border-border text-white hover:bg-accent"
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
