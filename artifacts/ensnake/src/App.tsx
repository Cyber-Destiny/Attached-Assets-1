import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@workspace/api-client-react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import { AffiliateLayout } from "@/components/layout/affiliate-layout";
import { AdminLayout } from "@/components/layout/admin-layout";

// Auth Pages
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import ForgotPassword from "@/pages/auth/forgot-password";

// Affiliate Pages
import AffiliateDashboard from "@/pages/affiliate/dashboard";
import AffiliateStats from "@/pages/affiliate/stats";
import AffiliateReferredUsers from "@/pages/affiliate/referred-users";
import AffiliateWithdrawals from "@/pages/affiliate/withdrawals";
import AffiliateNotifications from "@/pages/affiliate/notifications";
import WagerTransactions from "@/pages/affiliate/wager-transactions";

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminAffiliates from "@/pages/admin/affiliates/index";
import AdminAffiliateDetail from "@/pages/admin/affiliates/detail";
import AdminWithdrawals from "@/pages/admin/withdrawals";
import AdminApplications from "@/pages/admin/applications";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status === 401) return false;
        return failureCount < 2;
      },
      staleTime: 30_000,
    },
  },
});

function ProtectedRoute({ component: Component, allowedRole }: { component: any, allowedRole?: "admin" | "affiliate" }) {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) return <Redirect to="/login" />;
  if (allowedRole && role !== allowedRole) {
    return <Redirect to={role === "admin" ? "/admin" : "/dashboard"} />;
  }

  return <Component />;
}

function Router() {
  const { isAuthenticated, role } = useAuth();

  return (
    <Switch>
      <Route path="/">
        {isAuthenticated ? (
          <Redirect to={role === "admin" ? "/admin" : "/dashboard"} />
        ) : (
          <Redirect to="/login" />
        )}
      </Route>

      {/* Auth Routes */}
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />

      {/* Affiliate Routes */}
      <Route path="/dashboard">
        <AffiliateLayout>
          <ProtectedRoute component={AffiliateDashboard} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>
      <Route path="/stats">
        <AffiliateLayout>
          <ProtectedRoute component={AffiliateStats} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>
      <Route path="/referred-users">
        <AffiliateLayout>
          <ProtectedRoute component={AffiliateReferredUsers} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>
      <Route path="/withdrawals">
        <AffiliateLayout>
          <ProtectedRoute component={AffiliateWithdrawals} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>
      <Route path="/wager-history">
        <AffiliateLayout>
          <ProtectedRoute component={WagerTransactions} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>
      <Route path="/notifications">
        <AffiliateLayout>
          <ProtectedRoute component={AffiliateNotifications} allowedRole="affiliate" />
        </AffiliateLayout>
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <AdminLayout>
          <ProtectedRoute component={AdminDashboard} allowedRole="admin" />
        </AdminLayout>
      </Route>
      <Route path="/admin/affiliates">
        <AdminLayout>
          <ProtectedRoute component={AdminAffiliates} allowedRole="admin" />
        </AdminLayout>
      </Route>
      <Route path="/admin/affiliates/:id">
        <AdminLayout>
          <ProtectedRoute component={AdminAffiliateDetail} allowedRole="admin" />
        </AdminLayout>
      </Route>
      <Route path="/admin/withdrawals">
        <AdminLayout>
          <ProtectedRoute component={AdminWithdrawals} allowedRole="admin" />
        </AdminLayout>
      </Route>
      <Route path="/admin/applications">
        <AdminLayout>
          <ProtectedRoute component={AdminApplications} allowedRole="admin" />
        </AdminLayout>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
