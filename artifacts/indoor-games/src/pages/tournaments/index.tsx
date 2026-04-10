import { useState, useEffect } from "react";
import { Link, useSearch } from "wouter";
import { useListTournaments } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { motion } from "framer-motion";
import { Trophy, Plus, Calendar, Users, MapPin, DollarSign } from "lucide-react";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft: { label: "Draft", color: "text-gray-400 bg-gray-400/10" },
  registration_open: { label: "Registration Open", color: "text-green-400 bg-green-400/10" },
  in_progress: { label: "Live", color: "text-yellow-400 bg-yellow-400/10" },
  completed: { label: "Completed", color: "text-blue-400 bg-blue-400/10" },
  cancelled: { label: "Cancelled", color: "text-red-400 bg-red-400/10" },
};

export default function TournamentsPage() {
  const { isAuthenticated } = useAuth();
  const search = useSearch();
  const [sport, setSport] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [kindFilter, setKindFilter] = useState<"" | "tournament" | "league">("");

  useEffect(() => {
    const q = new URLSearchParams(search);
    const s = q.get("status");
    if (s) setStatusFilter(s);
  }, [search]);

  const { data, isLoading } = useListTournaments({
    sport,
    status: statusFilter,
    ...(kindFilter ? { kind: kindFilter } : {}),
  });
  const tournaments = data?.tournaments || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-gradient-to-b from-card to-background border-b border-white/5 py-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h1 className="font-display font-black text-4xl md:text-5xl text-white mb-2">
                TOURNA<span className="text-primary">MENTS</span> & LEAGUES
              </h1>
              <p className="text-muted-foreground text-lg">Compete, win, and claim glory</p>
            </div>
            {isAuthenticated && (
              <Link href="/tournaments/create">
                <Button><Plus className="w-4 h-4 mr-2" /> Create Tournament</Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <select value={sport} onChange={e => setSport(e.target.value)}
            className="bg-card border border-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary">
            <option value="">All Sports</option>
            {["Cricket", "Badminton", "Football", "Basketball", "Squash", "Snooker"].map(s => (
              <option key={s} value={s.toLowerCase()}>{s}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="bg-card border border-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary">
            <option value="">All Status</option>
            <option value="registration_open">Registration Open</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <select
            value={kindFilter}
            onChange={(e) => {
              const v = e.target.value;
              setKindFilter(v === "" ? "" : (v as "tournament" | "league"));
            }}
            className="bg-card border border-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary"
          >
            <option value="">Tournaments & leagues</option>
            <option value="tournament">Tournaments only</option>
            <option value="league">Leagues only</option>
          </select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <div key={i} className="h-64 bg-card rounded-2xl animate-pulse" />)}
          </div>
        ) : tournaments.length === 0 ? (
          <div className="text-center py-20">
            <Trophy className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-muted-foreground mb-2">No competitions found</h3>
            {isAuthenticated && (
              <Link href="/tournaments/create"><Button className="mt-4"><Plus className="w-4 h-4 mr-2" /> Create one</Button></Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.map((t, i) => {
              const status = STATUS_CONFIG[t.status] || STATUS_CONFIG.draft;
              const spotsLeft = t.maxTeams - t.registeredTeams;
              return (
                <motion.div key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/tournaments/${t.id}`}>
                    <div className="bg-card border border-border rounded-2xl p-6 hover:border-primary/50 transition-all hover:-translate-y-1 cursor-pointer group">
                      <div className="flex items-start justify-between mb-4 gap-2">
                        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                          <Trophy className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          {(t.competitionKind || "tournament") === "league" ? (
                            <span className="text-xs font-bold px-3 py-1 rounded-full text-cyan-300 bg-cyan-400/10">
                              League
                            </span>
                          ) : (
                            <span className="text-xs font-bold px-3 py-1 rounded-full text-primary/90 bg-primary/10">
                              Tournament
                            </span>
                          )}
                          <span className={`text-xs font-bold px-3 py-1 rounded-full ${status.color}`}>{status.label}</span>
                        </div>
                      </div>

                      <h3 className="font-display font-black text-xl text-white mb-1 group-hover:text-primary transition-colors">{t.name}</h3>
                      <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                        <span className="capitalize font-bold text-primary/80">{t.sport}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{t.city}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-background rounded-xl p-3 text-center">
                          <div className="text-lg font-black text-white">{t.registeredTeams}<span className="text-muted-foreground text-sm">/{t.maxTeams}</span></div>
                          <div className="text-xs text-muted-foreground">Teams</div>
                        </div>
                        <div className="bg-background rounded-xl p-3 text-center">
                          <div className="text-lg font-black text-primary">PKR {t.prizePool.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">Prize Pool</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span>{t.startDate} → {t.endDate}</span>
                      </div>

                      {t.status === "registration_open" && (
                        <div className="mt-4 bg-primary/10 border border-primary/20 rounded-xl px-3 py-2 text-center">
                          <span className="text-primary font-bold text-sm">{spotsLeft} spots left</span>
                        </div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
