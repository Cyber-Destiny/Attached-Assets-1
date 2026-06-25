import { useState } from "react";
import { useListWithdrawals, getListWithdrawalsQueryKey, useApproveWithdrawal, useRejectWithdrawal } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock } from "lucide-react";
import { formatNaira } from "@/pages/affiliate/dashboard";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AdminWithdrawals() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("pending");
  const limit = 10;
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListWithdrawals(
    { 
      page, 
      limit, 
      ...(statusFilter !== 'all' ? { status: statusFilter } : {})
    },
    { query: { queryKey: getListWithdrawalsQueryKey({ page, limit, status: statusFilter !== 'all' ? statusFilter : undefined }) } }
  );

  const approveMutation = useApproveWithdrawal({
    mutation: {
      onSuccess: () => {
        toast({ title: "Transfer Approved", description: "Funds have been released." });
        queryClient.invalidateQueries({ queryKey: getListWithdrawalsQueryKey() });
      }
    }
  });

  const rejectMutation = useRejectWithdrawal({
    mutation: {
      onSuccess: () => {
        toast({ title: "Transfer Rejected", description: "Funds have been returned to balance." });
        queryClient.invalidateQueries({ queryKey: getListWithdrawalsQueryKey() });
      }
    }
  });

  const handleApprove = (id: number) => {
    // In a real app we'd ask for transaction ID
    approveMutation.mutate({ id, data: { transactionId: `TXN-${Date.now()}` } });
  };

  const handleReject = (id: number) => {
    rejectMutation.mutate({ id, data: { reason: "Admin rejected" } });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-primary/10 text-primary border border-primary/20"><CheckCircle2 className="w-3 h-3"/> Approved</span>;
      case 'rejected':
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20"><XCircle className="w-3 h-3"/> Rejected</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20"><Clock className="w-3 h-3"/> Pending</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Payout Requests</h1>
          <p className="text-muted-foreground">Review and process affiliate withdrawals.</p>
        </div>
        
        <Select 
          value={statusFilter} 
          onValueChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[180px] bg-card border-border">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Requests</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-black/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Affiliate</TableHead>
                <TableHead className="text-muted-foreground">Bank Details</TableHead>
                <TableHead className="text-right text-muted-foreground">Amount</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground font-mono">
                    FETCHING REQUESTS...
                  </TableCell>
                </TableRow>
              ) : data?.data && data.data.length > 0 ? (
                data.data.map((withdrawal) => (
                  <TableRow key={withdrawal.id} className="border-border hover:bg-accent/5">
                    <TableCell className="text-white whitespace-nowrap">
                      {format(new Date(withdrawal.createdAt), 'MMM dd, HH:mm')}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-white">{withdrawal.affiliateUsername}</span>
                        <span className="text-xs text-muted-foreground">{withdrawal.affiliateName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col max-w-[200px]">
                        <span className="font-medium text-white truncate">{withdrawal.bankName}</span>
                        <span className="text-xs text-muted-foreground font-mono">{withdrawal.accountNumber}</span>
                        <span className="text-xs text-muted-foreground truncate">{withdrawal.accountName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-white">
                      {formatNaira(withdrawal.amount)}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(withdrawal.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      {withdrawal.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-8 border-destructive text-destructive hover:bg-destructive/10"
                            onClick={() => handleReject(withdrawal.id)}
                            disabled={rejectMutation.isPending || approveMutation.isPending}
                          >
                            Reject
                          </Button>
                          <Button 
                            size="sm" 
                            className="h-8 bg-primary text-black hover:bg-primary/90"
                            onClick={() => handleApprove(withdrawal.id)}
                            disabled={rejectMutation.isPending || approveMutation.isPending}
                          >
                            Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No payout requests found.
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
