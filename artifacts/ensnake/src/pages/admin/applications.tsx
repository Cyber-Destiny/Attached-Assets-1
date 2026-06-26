import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, Clock, User } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { motion } from "framer-motion";

const LIMIT = 20;

interface Application {
  id: number;
  fullName: string;
  email: string;
  username: string;
  referralCode: string;
  commissionPercent: number;
  createdAt: string;
}

async function fetchApplications(page: number): Promise<{ data: Application[]; total: number }> {
  const token = localStorage.getItem("ensnake_token");
  const res = await fetch(`/api/admin/applications?page=${page}&limit=${LIMIT}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

async function approveApplication(id: number, commissionPercent: number): Promise<void> {
  const token = localStorage.getItem("ensnake_token");
  const res = await fetch(`/api/admin/affiliates/${id}/approve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ commissionPercent }),
  });
  if (!res.ok) throw new Error("Failed to approve");
}

async function rejectApplication(id: number): Promise<void> {
  const token = localStorage.getItem("ensnake_token");
  const res = await fetch(`/api/admin/affiliates/${id}/reject`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to reject");
}

export default function AdminApplications() {
  const [page, setPage] = useState(1);
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [approveDialog, setApproveDialog] = useState<Application | null>(null);
  const [commission, setCommission] = useState("20");
  const [acting, setActing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const load = async (p = page) => {
    setLoading(true);
    try {
      const result = await fetchApplications(p);
      setApplications(result.data);
      setTotal(result.total);
    } catch {
      toast({ title: "Failed to load applications", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useState(() => { load(1); });

  const handleApprove = async () => {
    if (!approveDialog) return;
    setActing(true);
    try {
      await approveApplication(approveDialog.id, parseFloat(commission));
      toast({ title: "Application approved", description: `${approveDialog.fullName} is now an active affiliate.` });
      setApproveDialog(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      load(page);
    } catch {
      toast({ title: "Failed to approve", variant: "destructive" });
    } finally {
      setActing(false);
    }
  };

  const handleReject = async (app: Application) => {
    setActing(true);
    try {
      await rejectApplication(app.id);
      toast({ title: "Application rejected", description: `${app.fullName}'s application has been removed.` });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      load(page);
    } catch {
      toast({ title: "Failed to reject", variant: "destructive" });
    } finally {
      setActing(false);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Affiliate Applications</h1>
        <p className="text-muted-foreground mt-1">Review and approve incoming affiliate requests.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Pending Review</p>
              <p className="text-2xl font-bold text-white">{total}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="bg-card border-border">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <div className="text-center space-y-2">
                <Clock className="w-8 h-8 mx-auto animate-pulse text-primary" />
                <p className="text-xs uppercase tracking-widest font-mono">Loading Applications...</p>
              </div>
            </div>
          ) : applications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
              <CheckCircle className="w-12 h-12 text-primary/40" />
              <p className="text-sm font-medium">No pending applications</p>
              <p className="text-xs">All caught up — new applications will appear here.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">Applicant</TableHead>
                  <TableHead className="text-muted-foreground">Email</TableHead>
                  <TableHead className="text-muted-foreground">Ref Code</TableHead>
                  <TableHead className="text-muted-foreground">Applied</TableHead>
                  <TableHead className="text-muted-foreground text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((app, i) => (
                  <motion.tr
                    key={app.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-border hover:bg-accent/30 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                          {app.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{app.fullName}</p>
                          <p className="text-xs text-muted-foreground">@{app.username}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{app.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-primary/30 text-primary font-mono text-xs">
                        {app.referralCode}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(app.createdAt), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          className="bg-primary text-black hover:bg-primary/90 font-bold h-8 px-3 text-xs"
                          onClick={() => { setApproveDialog(app); setCommission("20"); }}
                          disabled={acting}
                        >
                          <CheckCircle className="w-3.5 h-3.5 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-destructive/40 text-destructive hover:bg-destructive/10 h-8 px-3 text-xs"
                          onClick={() => handleReject(app)}
                          disabled={acting}
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{total} total applications</p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => { setPage(p => p - 1); load(page - 1); }} disabled={page === 1}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
            <Button size="sm" variant="outline" onClick={() => { setPage(p => p + 1); load(page + 1); }} disabled={page === totalPages}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Approve Dialog */}
      <Dialog open={!!approveDialog} onOpenChange={(o) => !o && setApproveDialog(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-white">Approve Application</DialogTitle>
          </DialogHeader>
          {approveDialog && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 p-3 bg-accent/30 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
                  {approveDialog.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-white">{approveDialog.fullName}</p>
                  <p className="text-xs text-muted-foreground">{approveDialog.email} · @{approveDialog.username}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">Commission Rate (%)</Label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={commission}
                  onChange={(e) => setCommission(e.target.value)}
                  className="bg-black border-border text-white"
                />
                <p className="text-xs text-muted-foreground">Affiliate earns this % of platform revenue from their referrals.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)} className="border-border">Cancel</Button>
            <Button
              onClick={handleApprove}
              disabled={acting}
              className="bg-primary text-black hover:bg-primary/90 font-bold"
            >
              {acting ? "Approving..." : "Confirm Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
