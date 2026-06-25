import { useState } from "react";
import { useGetMyWithdrawals, getGetMyWithdrawalsQueryKey, useRequestWithdrawal, useGetMyStats, getGetMyStatsQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { formatNaira } from "@/lib/format";
import { Wallet, ArrowRightLeft, Clock, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const withdrawalSchema = z.object({
  amount: z.coerce.number().min(5000, { message: "Minimum withdrawal is ₦5,000" }),
  bankName: z.string().min(2, { message: "Bank name is required" }),
  accountNumber: z.string().min(10, { message: "Invalid account number" }),
  accountName: z.string().min(2, { message: "Account name is required" }),
});

export default function AffiliateWithdrawals() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: withdrawals, isLoading: withdrawalsLoading } = useGetMyWithdrawals({
    query: { queryKey: getGetMyWithdrawalsQueryKey() }
  });

  const { data: stats } = useGetMyStats({
    query: { queryKey: getGetMyStatsQueryKey() }
  });

  const form = useForm<z.infer<typeof withdrawalSchema>>({
    resolver: zodResolver(withdrawalSchema),
    defaultValues: {
      amount: 0,
      bankName: "",
      accountNumber: "",
      accountName: "",
    },
  });

  const requestWithdrawal = useRequestWithdrawal({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Withdrawal Requested",
          description: "Your payout request has been submitted for processing.",
        });
        setIsOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getGetMyWithdrawalsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyStatsQueryKey() });
      },
      onError: (error: any) => {
        toast({
          title: "Request Failed",
          description: error?.data?.message || "There was an error processing your request.",
          variant: "destructive",
        });
      }
    }
  });

  function onSubmit(values: z.infer<typeof withdrawalSchema>) {
    if (stats && values.amount > stats.availableBalance) {
      form.setError("amount", { message: "Amount exceeds available balance" });
      return;
    }
    requestWithdrawal.mutate({ data: values });
  }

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
          <h1 className="text-3xl font-bold tracking-tight text-white">Payout Operations</h1>
          <p className="text-muted-foreground">Manage your funds and withdrawal history.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-black hover:bg-primary/90 font-bold tracking-wider">
              <Wallet className="w-4 h-4 mr-2" />
              REQUEST PAYOUT
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-primary/20 sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-xl">Initiate Transfer</DialogTitle>
              <DialogDescription>
                Available funds: <span className="text-primary font-bold font-mono">{formatNaira(stats?.availableBalance || 0)}</span>
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Amount (₦)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="5000" className="bg-black border-border focus-visible:ring-primary text-white font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="bankName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Bank Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Guarantee Trust Bank" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="accountNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Account Number</FormLabel>
                      <FormControl>
                        <Input placeholder="0123456789" className="bg-black border-border focus-visible:ring-primary text-white font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="accountName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Account Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full bg-primary text-black hover:bg-primary/90 font-bold uppercase tracking-wider mt-2"
                  disabled={requestWithdrawal.isPending || !stats || stats.availableBalance < 5000}
                >
                  {requestWithdrawal.isPending ? "Processing..." : "Confirm Transfer"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-muted-foreground">Available Balance</p>
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <p className="text-3xl font-bold font-mono text-white tracking-tight">
              {formatNaira(stats?.availableBalance || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-muted-foreground">Total Paid Out</p>
              <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-3xl font-bold font-mono text-white tracking-tight">
              {formatNaira(stats?.totalPaid || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-muted-foreground">Pending Transfers</p>
              <Clock className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-3xl font-bold font-mono text-white tracking-tight">
              {withdrawalsLoading ? "..." : withdrawals?.filter(w => w.status === 'pending').length || 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <CardHeader className="bg-black/50 border-b border-border pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-primary" />
            Transfer Ledger
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-black/20">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Date</TableHead>
                <TableHead className="text-muted-foreground">Bank Details</TableHead>
                <TableHead className="text-muted-foreground">Transaction ID</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withdrawalsLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground font-mono">
                    FETCHING LEDGER...
                  </TableCell>
                </TableRow>
              ) : withdrawals && withdrawals.length > 0 ? (
                withdrawals.map((withdrawal) => (
                  <TableRow key={withdrawal.id} className="border-border hover:bg-accent/5">
                    <TableCell className="text-white">
                      {format(new Date(withdrawal.createdAt), 'MMM dd, yyyy HH:mm')}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-white">{withdrawal.bankName}</span>
                        <span className="text-xs text-muted-foreground font-mono">{withdrawal.accountNumber} ({withdrawal.accountName})</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {withdrawal.transactionId || '-'}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(withdrawal.status)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-white">
                      {formatNaira(withdrawal.amount)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No payout records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
