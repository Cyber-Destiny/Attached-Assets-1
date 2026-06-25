import { useState } from "react";
import { useListAffiliates, getListAffiliatesQueryKey, useSuspendAffiliate, useActivateAffiliate } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, MoreVertical, Ban, CheckCircle, Eye } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { formatNaira } from "@/pages/affiliate/dashboard";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AdminAffiliates() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const debouncedSearch = useDebounce(search, 500);
  const limit = 10;
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListAffiliates(
    { 
      page, 
      limit, 
      search: debouncedSearch,
      ...(statusFilter !== 'all' ? { status: statusFilter } : {})
    },
    { query: { queryKey: getListAffiliatesQueryKey({ page, limit, search: debouncedSearch, status: statusFilter !== 'all' ? statusFilter : undefined }) } }
  );

  const suspendMutation = useSuspendAffiliate({
    mutation: {
      onSuccess: () => {
        toast({ title: "Affiliate Suspended" });
        queryClient.invalidateQueries({ queryKey: getListAffiliatesQueryKey() });
      }
    }
  });

  const activateMutation = useActivateAffiliate({
    mutation: {
      onSuccess: () => {
        toast({ title: "Affiliate Activated" });
        queryClient.invalidateQueries({ queryKey: getListAffiliatesQueryKey() });
      }
    }
  });

  const handleStatusChange = (id: number, currentStatus: string) => {
    if (currentStatus === 'active') {
      suspendMutation.mutate({ id });
    } else {
      activateMutation.mutate({ id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Affiliates Directory</h1>
          <p className="text-muted-foreground">Manage and monitor all platform partners.</p>
        </div>
        <Button className="bg-primary text-black hover:bg-primary/90">Add Affiliate</Button>
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row items-center gap-4 bg-card/50">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by username or email..." 
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-black border-border focus-visible:ring-primary text-white"
            />
          </div>
          <Select 
            value={statusFilter} 
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[180px] bg-black border-border">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-black/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Affiliate</TableHead>
                <TableHead className="text-muted-foreground">Join Date</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Signups</TableHead>
                <TableHead className="text-right text-muted-foreground">Rev. Generated</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground font-mono">
                    FETCHING DIRECTORY...
                  </TableCell>
                </TableRow>
              ) : data?.data && data.data.length > 0 ? (
                data.data.map((affiliate) => (
                  <TableRow key={affiliate.id} className="border-border hover:bg-accent/5">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-white">{affiliate.username}</span>
                        <span className="text-xs text-muted-foreground">{affiliate.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(affiliate.createdAt), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      {affiliate.status === 'active' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary border border-primary/20">Active</span>}
                      {affiliate.status === 'pending' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">Pending</span>}
                      {affiliate.status === 'suspended' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">Suspended</span>}
                    </TableCell>
                    <TableCell className="text-right font-mono">{affiliate.signups}</TableCell>
                    <TableCell className="text-right font-mono text-primary">{formatNaira(affiliate.revenueGenerated)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-card border-border">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/affiliates/${affiliate.id}`} className="cursor-pointer flex items-center gap-2">
                              <Eye className="w-4 h-4" /> View Details
                            </Link>
                          </DropdownMenuItem>
                          {affiliate.status === 'active' ? (
                            <DropdownMenuItem onClick={() => handleStatusChange(affiliate.id, affiliate.status)} className="text-destructive focus:text-destructive cursor-pointer flex items-center gap-2">
                              <Ban className="w-4 h-4" /> Suspend
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handleStatusChange(affiliate.id, affiliate.status)} className="text-primary focus:text-primary cursor-pointer flex items-center gap-2">
                              <CheckCircle className="w-4 h-4" /> Activate
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No affiliates found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        {data && data.total > 0 && (
          <div className="p-4 border-t border-border flex items-center justify-between bg-card/50">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-white">{((page - 1) * limit) + 1}</span> to <span className="font-medium text-white">{Math.min(page * limit, data.total)}</span> of <span className="font-medium text-white">{data.total}</span>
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
