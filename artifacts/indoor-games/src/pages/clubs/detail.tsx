import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import {
  useGetClub,
  useLeaveClub,
  useCreateClubEvent,
  useGetMyClubs,
  type CreateClubEventRequest,
  type CreateClubEventRequestEventType,
} from "@workspace/api-client-react";

type ClubEventFormState = Pick<
  CreateClubEventRequest,
  "title" | "eventType" | "eventDate" | "startTime" | "endTime" | "description" | "venueName"
>;
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { motion } from "framer-motion";
import { Users, Calendar, ArrowLeft, Crown, Plus, MapPin, Clock, Trophy, LogOut, Hash, Copy } from "lucide-react";

const EVENT_TYPE_COLOR: Record<string, string> = {
  practice: "bg-blue-500/20 text-blue-400",
  match: "bg-green-500/20 text-green-400",
  tournament: "bg-yellow-500/20 text-yellow-400",
  other: "bg-gray-500/20 text-gray-400",
};

export default function ClubDetailPage() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data, isLoading, refetch } = useGetClub(parseInt(id!));
  const leaveMutation = useLeaveClub();
  const createEventMutation = useCreateClubEvent();
  const [showEventForm, setShowEventForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [eventForm, setEventForm] = useState<ClubEventFormState>({
    title: "",
    eventType: "practice",
    eventDate: "",
    startTime: "",
    endTime: "",
    description: "",
    venueName: "",
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-muted-foreground animate-pulse">Loading...</div></div>;
  }

  if (!data) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Club not found</p></div>;
  }

  const { club, members, events, myRole } = data;
  const isOwner = myRole === "owner";
  const isMember = !!myRole;

  const handleLeave = async () => {
    if (!confirm("Leave this club?")) return;
    await leaveMutation.mutateAsync({ clubId: club.id });
    navigate("/clubs");
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(club.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    await createEventMutation.mutateAsync({ clubId: club.id, data: eventForm });
    setShowEventForm(false);
    setEventForm({
      title: "",
      eventType: "practice",
      eventDate: "",
      startTime: "",
      endTime: "",
      description: "",
      venueName: "",
    });
    refetch();
  };

  const inputClass = "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary text-sm";

  return (
    <div className="min-h-screen bg-background">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-primary/30 via-card to-background border-b border-white/5 py-12">
        <div className="container mx-auto px-4">
          <Link href="/clubs" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Clubs
          </Link>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-4xl font-black text-white">
              {club.logoUrl ? <img src={club.logoUrl} className="w-full h-full rounded-2xl object-cover" alt="" /> : club.name[0]}
            </div>
            <div className="flex-1">
              <h1 className="font-display font-black text-4xl text-white">{club.name}</h1>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-muted-foreground">
                <span className="capitalize font-bold text-primary">{club.sport}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{club.city}</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{club.memberCount} members</span>
              </div>
              {club.description && <p className="text-muted-foreground mt-2">{club.description}</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              {isOwner && (
                <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-xl px-4 py-2">
                  <Hash className="w-4 h-4 text-primary" />
                  <span className="font-mono font-bold text-primary">{club.inviteCode}</span>
                  <button onClick={copyInviteCode} className="text-muted-foreground hover:text-white ml-2">
                    <Copy className="w-4 h-4" />
                  </button>
                  {copied && <span className="text-green-400 text-xs">Copied!</span>}
                </div>
              )}
              {isMember && !isOwner && (
                <Button variant="danger" onClick={handleLeave} disabled={leaveMutation.isPending}>
                  <LogOut className="w-4 h-4 mr-2" /> Leave Club
                </Button>
              )}
            </div>
          </div>
          {myRole && (
            <div className="mt-4 inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2">
              {myRole === "owner" && <Crown className="w-4 h-4 text-yellow-400" />}
              <span className="text-sm font-bold text-white capitalize">{myRole}</span>
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Events */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-black text-2xl text-white">EVENTS</h2>
            {isMember && (
              <Button size="sm" onClick={() => setShowEventForm(!showEventForm)}>
                <Plus className="w-4 h-4 mr-2" /> Add Event
              </Button>
            )}
          </div>

          {/* Event Form */}
          {showEventForm && (
            <form onSubmit={handleCreateEvent} className="bg-card border border-border rounded-2xl p-6 mb-6 space-y-4">
              <h3 className="font-bold text-white">New Event</h3>
              <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="Event title" value={eventForm.title}
                  onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))}
                  className={inputClass} required />
                <select value={eventForm.eventType}
                  onChange={e => setEventForm(f => ({ ...f, eventType: e.target.value as CreateClubEventRequestEventType }))}
                  className={inputClass}>
                  <option value="practice">Practice</option>
                  <option value="match">Match</option>
                  <option value="tournament">Tournament</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <input type="date" value={eventForm.eventDate}
                  onChange={e => setEventForm(f => ({ ...f, eventDate: e.target.value }))}
                  className={inputClass} required />
                <input type="time" value={eventForm.startTime}
                  onChange={e => setEventForm(f => ({ ...f, startTime: e.target.value }))}
                  className={inputClass} required />
                <input type="time" value={eventForm.endTime}
                  onChange={e => setEventForm(f => ({ ...f, endTime: e.target.value }))}
                  className={inputClass} required />
              </div>
              <input type="text" placeholder="Venue name (optional)" value={eventForm.venueName}
                onChange={e => setEventForm(f => ({ ...f, venueName: e.target.value }))}
                className={inputClass} />
              <textarea placeholder="Description" value={eventForm.description}
                onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                rows={2} className={inputClass + " resize-none"} />
              <div className="flex gap-3">
                <Button type="submit" size="sm" disabled={createEventMutation.isPending}>
                  {createEventMutation.isPending ? "Creating..." : "Create Event"}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowEventForm(false)}>Cancel</Button>
              </div>
            </form>
          )}

          {events.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <Calendar className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No events scheduled yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map(event => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-card border border-border rounded-2xl p-5 hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-white">{event.title}</h3>
                        <span className={`text-xs font-bold px-2 py-1 rounded-full capitalize ${EVENT_TYPE_COLOR[event.eventType] || EVENT_TYPE_COLOR.other}`}>
                          {event.eventType}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {event.eventDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {event.startTime} – {event.endTime}
                        </span>
                        {event.venueName && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {event.venueName}
                          </span>
                        )}
                      </div>
                      {event.description && <p className="text-sm text-muted-foreground/70 mt-2">{event.description}</p>}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Members */}
        <div>
          <h2 className="font-display font-black text-2xl text-white mb-6">MEMBERS <span className="text-primary">({members.length})</span></h2>
          <div className="space-y-3">
            {members.map(member => (
              <div key={member.id} className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-white font-bold">
                  {member.userName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white text-sm truncate">{member.userName}</div>
                  <div className="text-xs text-muted-foreground truncate">{member.userEmail}</div>
                </div>
                {member.role === "owner" && <Crown className="w-4 h-4 text-yellow-400 shrink-0" />}
                {member.role === "manager" && <Trophy className="w-4 h-4 text-blue-400 shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
