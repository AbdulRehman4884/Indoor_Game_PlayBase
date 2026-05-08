import { useState, useRef, useEffect } from "react";
import { useListCommunityMessages, usePostCommunityMessage, useDeleteCommunityMessage, usePinCommunityMessage } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { MessageSquare, Send, Pin, Trash2, Megaphone, ChevronDown } from "lucide-react";

const ROLE_BADGE: Record<string, { label: string; color: string }> = {
  admin: { label: "Admin", color: "bg-red-500/20 text-red-400" },
  super_admin: { label: "Super Admin", color: "bg-sky-500/20 text-sky-300" },
  venue_manager: { label: "Manager", color: "bg-blue-500/20 text-blue-400" },
  cafe_owner: { label: "Cafe Owner", color: "bg-amber-500/20 text-amber-300" },
  player: { label: "Player", color: "bg-green-500/20 text-green-400" },
};

export default function CommunityPage() {
  const { user, isAuthenticated } = useAuth();
  const [message, setMessage] = useState("");
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, refetch } = useListCommunityMessages({});
  const postMutation = usePostCommunityMessage();
  const deleteMutation = useDeleteCommunityMessage();
  const pinMutation = usePinCommunityMessage();

  const messages = [...(data?.messages || [])].reverse();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(refetch, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    await postMutation.mutateAsync({
      data: { content: message.trim(), type: isAnnouncement ? "announcement" : "chat" }
    });
    setMessage("");
    setIsAnnouncement(false);
    refetch();
  };

  const handleDelete = async (id: number) => {
    await deleteMutation.mutateAsync({ messageId: id });
    refetch();
  };

  const handlePin = async (id: number) => {
    await pinMutation.mutateAsync({ messageId: id });
    refetch();
  };

  const pinnedMessages = messages.filter(m => m.isPinned);
  const chatMessages = messages.filter(m => !m.isPinned);

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return "Today";
    return d.toLocaleDateString("en-PK", { day: "numeric", month: "short" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-white/5 py-6 sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-black text-3xl text-white">
                COMMU<span className="text-primary">NITY</span>
              </h1>
              <p className="text-muted-foreground text-sm">PlayBase chat & announcements</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <span className="text-sm text-muted-foreground">{data?.total || 0} messages</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 container mx-auto px-4 py-6 max-w-4xl">
        {/* Pinned Announcements */}
        {pinnedMessages.length > 0 && (
          <div className="mb-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider">
              <Pin className="w-4 h-4 text-primary" /> Pinned
            </div>
            {pinnedMessages.map(msg => (
              <div key={msg.id} className="bg-primary/10 border border-primary/20 rounded-2xl px-5 py-4 flex items-start gap-3">
                <Megaphone className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-white text-sm">{msg.authorName}</span>
                    <span className="text-xs text-primary font-bold">Admin</span>
                  </div>
                  <p className="text-white">{msg.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Messages */}
        {isLoading ? (
          <div className="text-center py-12"><div className="text-muted-foreground animate-pulse">Loading messages...</div></div>
        ) : chatMessages.length === 0 ? (
          <div className="text-center py-20">
            <MessageSquare className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-muted-foreground mb-2">No messages yet</h3>
            <p className="text-muted-foreground/60">Be the first to say something!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((msg, i) => {
              const isMe = user?.id === msg.authorId;
              const badge = ROLE_BADGE[msg.authorRole] || ROLE_BADGE.player;
              const showDate = i === 0 || formatDate(chatMessages[i - 1]?.createdAt) !== formatDate(msg.createdAt);

              return (
                <div key={msg.id}>
                  {showDate && (
                    <div className="text-center my-4">
                      <span className="bg-card border border-border text-muted-foreground text-xs px-3 py-1 rounded-full">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${isMe ? "flex-row-reverse" : "flex-row"}`}
                  >
                    <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {msg.authorName[0]?.toUpperCase()}
                    </div>
                    <div className={`max-w-[70%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                      <div className={`flex items-center gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                        <span className="text-sm font-bold text-white">{msg.authorName}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${badge.color}`}>{badge.label}</span>
                      </div>
                      {msg.type === "announcement" && (
                        <div className="flex items-center gap-1 text-xs text-primary mb-1">
                          <Megaphone className="w-3 h-3" /> Announcement
                        </div>
                      )}
                      <div className={`rounded-2xl px-4 py-3 ${isMe ? "bg-primary text-white rounded-tr-sm" : "bg-card border border-border text-white rounded-tl-sm"}`}>
                        <p className="text-sm leading-relaxed">{msg.content}</p>
                      </div>
                      <div className={`flex items-center gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                        <span className="text-xs text-muted-foreground">{formatTime(msg.createdAt)}</span>
                        {(isMe || user?.role === "admin" || user?.role === "super_admin") && (
                          <button onClick={() => handleDelete(msg.id)} className="text-muted-foreground/40 hover:text-destructive transition-colors">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                        {(user?.role === "admin" || user?.role === "super_admin") && (
                          <button onClick={() => handlePin(msg.id)} className="text-muted-foreground/40 hover:text-primary transition-colors">
                            <Pin className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Message Input */}
      <div className="sticky bottom-0 bg-background/95 backdrop-blur border-t border-white/5 py-4">
        <div className="container mx-auto px-4 max-w-4xl">
          {!isAuthenticated ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-3">Login to join the conversation</p>
              <Link href="/auth"><Button size="sm">Login</Button></Link>
            </div>
          ) : (
            <form onSubmit={handleSend} className="flex items-end gap-3">
              <div className="flex-1">
                {(user?.role === "admin" || user?.role === "super_admin") && (
                  <div className="flex items-center gap-3 mb-2">
                    <button
                      type="button"
                      onClick={() => setIsAnnouncement(!isAnnouncement)}
                      className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${isAnnouncement ? "bg-primary text-white" : "bg-card border border-border text-muted-foreground"}`}
                    >
                      <Megaphone className="w-3 h-3" /> Announcement
                    </button>
                  </div>
                )}
                <div className="relative">
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                    placeholder="Type a message... (Enter to send)"
                    rows={2}
                    className="w-full bg-card border border-border rounded-2xl px-4 py-3 pr-12 text-white placeholder-muted-foreground focus:outline-none focus:border-primary resize-none text-sm"
                  />
                </div>
              </div>
              <Button type="submit" size="icon" disabled={postMutation.isPending || !message.trim()}
                className="h-12 w-12 rounded-2xl shrink-0">
                <Send className="w-5 h-5" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
