import { useGetMyNotifications, getGetMyNotificationsQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Info, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";

export default function AffiliateNotifications() {
  const { data: notifications, isLoading } = useGetMyNotifications({
    query: { queryKey: getGetMyNotificationsQueryKey() }
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
      case 'approved':
        return <CheckCircle2 className="w-5 h-5 text-primary" />;
      case 'warning':
      case 'pending':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'error':
      case 'rejected':
      case 'suspended':
        return <ShieldAlert className="w-5 h-5 text-destructive" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 p-2 rounded-lg border border-primary/20">
          <Bell className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">System Alerts</h1>
          <p className="text-muted-foreground">Recent events and communications.</p>
        </div>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="h-32 flex items-center justify-center border border-border rounded-xl bg-card">
            <div className="text-primary font-mono animate-pulse tracking-widest">RECEIVING TRANSMISSIONS...</div>
          </div>
        ) : notifications && notifications.length > 0 ? (
          notifications.map((notification, i) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className={`border-border bg-card overflow-hidden ${!notification.read ? 'border-l-2 border-l-primary' : ''}`}>
                <CardContent className="p-4 sm:p-6 flex gap-4">
                  <div className="mt-1 flex-shrink-0">
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className={`text-sm sm:text-base ${!notification.read ? 'text-white font-medium' : 'text-gray-300'}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {format(new Date(notification.createdAt), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                  {!notification.read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2"></div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))
        ) : (
          <Card className="border-border bg-card">
            <CardContent className="p-12 text-center flex flex-col items-center">
              <Bell className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
              <p className="text-muted-foreground">No alerts in your inbox.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
