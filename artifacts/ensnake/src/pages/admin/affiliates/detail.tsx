import { useParams, Link } from "wouter";
import { useGetAffiliate, getGetAffiliateQueryKey, useGetAffiliateStats, getGetAffiliateStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNaira } from "@/pages/affiliate/dashboard";
import { ArrowLeft, User, Mail, Calendar, Percent, Link as LinkIcon, Activity } from "lucide-react";
import { format } from "date-fns";

export default function AdminAffiliateDetail() {
  const { id } = useParams();
  const affiliateId = parseInt(id || "0");

  const { data: affiliate, isLoading: affiliateLoading } = useGetAffiliate(affiliateId, {
    query: { queryKey: getGetAffiliateQueryKey(affiliateId), enabled: !!affiliateId }
  });

  const { data: stats, isLoading: statsLoading } = useGetAffiliateStats(affiliateId, {
    query: { queryKey: getGetAffiliateStatsQueryKey(affiliateId), enabled: !!affiliateId }
  });

  if (affiliateLoading || statsLoading) {
    return (
      <div className="h-[400px] flex items-center justify-center">
        <div className="text-primary font-mono animate-pulse tracking-widest">LOADING PROFILE DATA...</div>
      </div>
    );
  }

  if (!affiliate) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-white mb-2">Affiliate Not Found</h2>
        <Link href="/admin/affiliates" className="text-primary hover:underline">Return to directory</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/affiliates">
          <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-white hover:border-primary transition-colors cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </div>
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-white">{affiliate.username}</h1>
            {affiliate.status === 'active' && <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary border border-primary/20">Active</span>}
            {affiliate.status === 'pending' && <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">Pending</span>}
            {affiliate.status === 'suspended' && <span className="px-2 py-0.5 rounded text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">Suspended</span>}
          </div>
          <p className="text-muted-foreground">{affiliate.fullName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border bg-card md:col-span-1">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <span className="text-white">{affiliate.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-white">ID: #{affiliate.id}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-white">Joined {format(new Date(affiliate.createdAt), 'MMM dd, yyyy')}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Percent className="w-4 h-4 text-muted-foreground" />
              <span className="text-white">{affiliate.commissionPercent}% Commission Rate</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <LinkIcon className="w-4 h-4 text-muted-foreground" />
              <span className="text-primary font-mono truncate">{affiliate.referralCode}</span>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground mb-2">Total Signups</p>
              <p className="text-3xl font-bold font-mono text-white tracking-tight">{stats?.totalSignups || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground mb-2">Depositors</p>
              <p className="text-3xl font-bold font-mono text-white tracking-tight">{stats?.depositors || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground mb-2">Platform Revenue</p>
              <p className="text-3xl font-bold font-mono text-primary tracking-tight">{formatNaira(stats?.platformRevenue || 0)}</p>
            </CardContent>
          </Card>
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground mb-2">Total Commissions</p>
              <p className="text-3xl font-bold font-mono text-white tracking-tight">{formatNaira(stats?.totalCommission || 0)}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
