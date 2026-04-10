import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type NotificationRow = {
  id: number;
  title: string;
  body: string;
  read: boolean;
  type: string | null;
  createdAt: string;
};

type NotificationsPayload = {
  notifications: NotificationRow[];
  unreadCount: number;
};

async function fetchNotifications(): Promise<NotificationsPayload> {
  const res = await fetch("/api/notifications");
  if (!res.ok) throw new Error("Failed to load notifications");
  return res.json();
}

export function NotificationBell() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["/api/notifications"],
    queryFn: fetchNotifications,
    refetchInterval: 60_000,
  });

  const markRead = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      if (!res.ok) throw new Error("Failed to mark read");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const unread = data?.unreadCount ?? 0;
  const list = data?.notifications ?? [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative shrink-0" title="Notifications">
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-[10px] font-black text-primary-foreground flex items-center justify-center">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0 border-white/10 bg-card">
        <div className="px-4 py-3 border-b border-white/10 font-black text-sm uppercase tracking-wider">
          Notifications
        </div>
        <div className="max-h-80 overflow-y-auto">
          {isLoading && (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          )}
          {!isLoading && list.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">No notifications yet.</p>
          )}
          {list.map((n) => (
            <button
              key={n.id}
              type="button"
              disabled={markRead.isPending}
              onClick={() => {
                if (!n.read) markRead.mutate(n.id);
              }}
              className={cn(
                "w-full text-left px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors",
                !n.read && "bg-primary/5",
              )}
            >
              <div className="font-bold text-sm text-white">{n.title}</div>
              {n.body && <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{n.body}</p>}
              <div className="text-[10px] text-muted-foreground/70 mt-2 uppercase tracking-wider">
                {new Date(n.createdAt).toLocaleString()}
              </div>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
