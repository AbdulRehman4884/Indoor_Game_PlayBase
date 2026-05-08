import { useState } from "react";
import { Link } from "wouter";
import { useListClubs, useGetMyClubs, useJoinClub, getGetMyClubsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { motion } from "framer-motion";
import { Users, Plus, Trophy, MapPin, Search, Lock, Hash } from "lucide-react";

const SPORT_COLORS: Record<string, string> = {
  cricket: "from-green-600 to-green-800",
  badminton: "from-yellow-500 to-orange-600",
  football: "from-blue-600 to-blue-800",
  basketball: "from-orange-500 to-red-600",
  squash: "from-slate-600 to-blue-900",
  snooker: "from-emerald-600 to-teal-800",
  default: "from-primary to-primary/60",
};

export default function ClubsPage() {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinMsg, setJoinMsg] = useState("");

  const { data, isLoading } = useListClubs({ sport, search });
  const { data: myClubs } = useGetMyClubs({
    query: { queryKey: getGetMyClubsQueryKey(), enabled: isAuthenticated },
  });
  const joinMutation = useJoinClub();

  const handleJoin = async () => {
    if (!inviteCode.trim()) return;
    try {
      const res = await joinMutation.mutateAsync({ data: { inviteCode: inviteCode.trim().toUpperCase() } });
      setJoinMsg(res.message || "Joined successfully!");
      setInviteCode("");
    } catch (err: any) {
      setJoinMsg(err?.response?.data?.message || "Invalid invite code");
    }
  };

  const clubs = data?.clubs || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-gradient-to-b from-card to-background border-b border-white/5 py-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h1 className="font-display font-black text-4xl md:text-5xl text-white mb-2">
                SPORTS <span className="text-primary">CLUBS</span>
              </h1>
              <p className="text-muted-foreground text-lg">Join a club, find teammates, play together</p>
            </div>
            <div className="flex gap-3">
              {isAuthenticated && (
                <>
                  <Button variant="outline" onClick={() => setShowJoinModal(true)}>
                    <Hash className="w-4 h-4 mr-2" /> Join with Code
                  </Button>
                  <Link href="/clubs/create">
                    <Button><Plus className="w-4 h-4 mr-2" /> Create Club</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* My Clubs */}
        {isAuthenticated && myClubs && myClubs.length > 0 && (
          <div className="mb-10">
            <h2 className="font-display font-black text-xl text-white mb-4">MY CLUBS</h2>
            <div className="flex gap-4 flex-wrap">
              {myClubs.map(club => (
                <Link key={club.id} href={`/clubs/${club.id}`}>
                  <div className="bg-primary/20 border border-primary/30 rounded-xl px-5 py-3 flex items-center gap-3 hover:bg-primary/30 transition-colors cursor-pointer">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-black text-sm">
                      {club.name[0]}
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">{club.name}</div>
                      <div className="text-xs text-muted-foreground">{club.sport}</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search clubs..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
          <select
            value={sport}
            onChange={e => setSport(e.target.value)}
            className="bg-card border border-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary"
          >
            <option value="">All Sports</option>
            {["Cricket", "Badminton", "Football", "Basketball", "Squash", "Snooker", "Tennis", "Volleyball"].map(s => (
              <option key={s} value={s.toLowerCase()}>{s}</option>
            ))}
          </select>
        </div>

        {/* Clubs Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-card rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : clubs.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-muted-foreground mb-2">No clubs found</h3>
            <p className="text-muted-foreground/60 mb-6">Be the first to create one!</p>
            {isAuthenticated && (
              <Link href="/clubs/create"><Button><Plus className="w-4 h-4 mr-2" /> Create Club</Button></Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clubs.map((club, i) => {
              const grad = SPORT_COLORS[club.sport.toLowerCase()] || SPORT_COLORS.default;
              return (
                <motion.div
                  key={club.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link href={`/clubs/${club.id}`}>
                    <div className="bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/50 transition-all hover:-translate-y-1 cursor-pointer group">
                      <div className={`h-24 bg-gradient-to-br ${grad} flex items-center justify-center relative`}>
                        <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-3xl font-black text-white">
                          {club.logoUrl ? <img src={club.logoUrl} className="w-full h-full rounded-full object-cover" alt="" /> : club.name[0]}
                        </div>
                        {!club.isPublic && (
                          <div className="absolute top-3 right-3 bg-black/40 rounded-full p-1">
                            <Lock className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <h3 className="font-display font-black text-lg text-white group-hover:text-primary transition-colors">{club.name}</h3>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="capitalize">{club.sport}</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{club.city}</span>
                        </div>
                        {club.description && (
                          <p className="text-sm text-muted-foreground/70 mt-2 line-clamp-2">{club.description}</p>
                        )}
                        <div className="mt-4 flex items-center gap-2 text-sm">
                          <Users className="w-4 h-4 text-primary" />
                          <span className="font-bold text-white">{club.memberCount}</span>
                          <span className="text-muted-foreground">members</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Join with Code Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-8 w-full max-w-sm"
          >
            <h2 className="font-display font-black text-2xl text-white mb-2">JOIN CLUB</h2>
            <p className="text-muted-foreground text-sm mb-6">Enter the invite code shared by the club admin</p>
            <input
              type="text"
              placeholder="e.g. ABC123"
              value={inviteCode}
              onChange={e => { setInviteCode(e.target.value); setJoinMsg(""); }}
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary mb-4 uppercase tracking-wider font-mono"
            />
            {joinMsg && (
              <p className={`text-sm mb-4 font-bold ${joinMsg.includes("success") || joinMsg.includes("Joined") ? "text-green-400" : "text-destructive"}`}>
                {joinMsg}
              </p>
            )}
            <div className="flex gap-3">
              <Button className="flex-1" onClick={handleJoin} disabled={joinMutation.isPending}>
                {joinMutation.isPending ? "Joining..." : "Join Club"}
              </Button>
              <Button variant="outline" onClick={() => { setShowJoinModal(false); setJoinMsg(""); }}>
                Cancel
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
