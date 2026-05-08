import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetTournament, useRegisterForTournament, useGenerateBracket,
  useUpdateTournamentStatus, useUpdateMatchResult,
} from "@workspace/api-client-react";
import type { TournamentMatch, TournamentTeam } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { motion } from "framer-motion";
import { Trophy, Users, Calendar, MapPin, DollarSign, ArrowLeft, Zap, CheckCircle, Clock } from "lucide-react";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft: { label: "Draft", color: "text-gray-400 bg-gray-400/10" },
  registration_open: { label: "Registration Open", color: "text-green-400 bg-green-400/10" },
  in_progress: { label: "Live", color: "text-yellow-400 bg-yellow-400/10" },
  completed: { label: "Completed", color: "text-blue-400 bg-blue-400/10" },
  cancelled: { label: "Cancelled", color: "text-red-400 bg-red-400/10" },
};

const MATCH_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  scheduled: { label: "Scheduled", color: "text-muted-foreground" },
  in_progress: { label: "Live", color: "text-yellow-400" },
  completed: { label: "Done", color: "text-green-400" },
  bye: { label: "Bye", color: "text-blue-400" },
};

function MatchCard({ match, onUpdate, canEdit }: {
  match: TournamentMatch;
  onUpdate?: (matchId: number, data: any) => void;
  canEdit?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [score1, setScore1] = useState(match.team1Score ?? 0);
  const [score2, setScore2] = useState(match.team2Score ?? 0);

  const statusCfg = MATCH_STATUS_CONFIG[match.status] || MATCH_STATUS_CONFIG.scheduled;

  const handleSave = () => {
    const winnerId = score1 > score2 ? match.team1Id : match.team2Id;
    const winnerName = score1 > score2 ? match.team1Name : match.team2Name;
    onUpdate?.(match.id, { team1Score: score1, team2Score: score2, winnerId, winnerName, status: "completed" });
    setEditing(false);
  };

  if (match.status === "bye") {
    return (
      <div className="bg-card border border-border rounded-xl p-4 opacity-60">
        <div className="text-xs text-blue-400 font-bold mb-2">BYE</div>
        <div className="font-bold text-white">{match.team1Name}</div>
        <div className="text-sm text-muted-foreground">Advances automatically</div>
      </div>
    );
  }

  return (
    <div className={`bg-card border rounded-xl p-4 ${match.status === "completed" ? "border-green-500/30" : "border-border"}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold">M{match.matchNumber}</span>
        <span className={`text-xs font-bold ${statusCfg.color}`}>{statusCfg.label}</span>
      </div>

      <div className="space-y-2">
        {/* Team 1 */}
        <div className={`flex items-center justify-between p-2 rounded-lg ${match.winnerId === match.team1Id ? "bg-primary/20" : "bg-background"}`}>
          <span className={`font-bold text-sm ${match.winnerId === match.team1Id ? "text-primary" : "text-white"}`}>
            {match.team1Name || "TBD"}
          </span>
          {editing ? (
            <input type="number" value={score1} onChange={e => setScore1(parseInt(e.target.value) || 0)}
              className="w-12 bg-background border border-border rounded px-2 py-1 text-center text-white text-sm" />
          ) : (
            <span className={`font-black text-lg ${match.winnerId === match.team1Id ? "text-primary" : "text-muted-foreground"}`}>
              {match.team1Score ?? "-"}
            </span>
          )}
        </div>

        <div className="text-center text-xs text-muted-foreground font-bold">VS</div>

        {/* Team 2 */}
        <div className={`flex items-center justify-between p-2 rounded-lg ${match.winnerId === match.team2Id ? "bg-primary/20" : "bg-background"}`}>
          <span className={`font-bold text-sm ${match.winnerId === match.team2Id ? "text-primary" : "text-white"}`}>
            {match.team2Name || "TBD"}
          </span>
          {editing ? (
            <input type="number" value={score2} onChange={e => setScore2(parseInt(e.target.value) || 0)}
              className="w-12 bg-background border border-border rounded px-2 py-1 text-center text-white text-sm" />
          ) : (
            <span className={`font-black text-lg ${match.winnerId === match.team2Id ? "text-primary" : "text-muted-foreground"}`}>
              {match.team2Score ?? "-"}
            </span>
          )}
        </div>
      </div>

      {match.scheduledDate && (
        <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          {match.scheduledDate} {match.scheduledTime}
        </div>
      )}

      {canEdit && match.status !== "completed" && (
        <div className="mt-3 flex gap-2">
          {editing ? (
            <>
              <Button size="sm" onClick={handleSave} className="flex-1 text-xs py-1">Save</Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)} className="text-xs py-1">Cancel</Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)} className="w-full text-xs py-1">Update Score</Button>
          )}
        </div>
      )}
    </div>
  );
}

export default function TournamentDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { data, isLoading, refetch } = useGetTournament(parseInt(id!));
  const registerMutation = useRegisterForTournament();
  const bracketMutation = useGenerateBracket();
  const statusMutation = useUpdateTournamentStatus();
  const matchMutation = useUpdateMatchResult();

  const [teamName, setTeamName] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [regError, setRegError] = useState("");

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-muted-foreground">Loading...</div></div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Tournament not found</p></div>;

  const { tournament, teams, matches, isRegistered } = data;
  const isOrganizer = user && tournament.organizerId === user.id;
  const canEdit = isOrganizer || user?.role === "admin" || user?.role === "super_admin";

  const status = STATUS_CONFIG[tournament.status] || STATUS_CONFIG.draft;
  const rounds = matches.length > 0 ? [...new Set(matches.map(m => m.round))].sort((a, b) => a - b) : [];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) { setRegError("Team name required"); return; }
    try {
      await registerMutation.mutateAsync({ tournamentId: tournament.id, data: { teamName } });
      setShowRegister(false);
      setTeamName("");
      refetch();
    } catch (err: any) {
      setRegError(err?.response?.data?.message || "Registration failed");
    }
  };

  const handleGenerateBracket = async () => {
    if (!confirm("Generate bracket? This will shuffle and pair all registered teams.")) return;
    await bracketMutation.mutateAsync({ tournamentId: tournament.id });
    refetch();
  };

  const handleUpdateMatch = async (matchId: number, data: any) => {
    await matchMutation.mutateAsync({ tournamentId: tournament.id, matchId, data });
    refetch();
  };

  const getRoundName = (round: number, totalRounds: number) => {
    const remaining = totalRounds - round + 1;
    if (remaining === 1) return "Final";
    if (remaining === 2) return "Semi-Final";
    if (remaining === 3) return "Quarter-Final";
    return `Round ${round}`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-b from-card to-background border-b border-white/5 py-12">
        <div className="container mx-auto px-4">
          <Link href="/tournaments" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Tournaments
          </Link>

          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${status.color}`}>{status.label}</span>
                <span className="text-muted-foreground capitalize font-bold text-sm">{tournament.sport}</span>
              </div>
              <h1 className="font-display font-black text-4xl text-white mb-4">{tournament.name}</h1>
              <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{tournament.city}</span>
                {tournament.venueName && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{tournament.venueName}</span>}
                <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{tournament.startDate} → {tournament.endDate}</span>
              </div>
              {tournament.description && <p className="text-muted-foreground mt-4">{tournament.description}</p>}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 lg:w-72">
              <div className="bg-card border border-border rounded-2xl p-4 text-center">
                <div className="text-3xl font-black text-white">{teams.length}<span className="text-muted-foreground text-lg">/{tournament.maxTeams}</span></div>
                <div className="text-sm text-muted-foreground mt-1">Teams</div>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4 text-center">
                <div className="text-2xl font-black text-primary">PKR {tournament.prizePool.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground mt-1">Prize Pool</div>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4 text-center">
                <div className="text-2xl font-black text-white">PKR {tournament.entryFee.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground mt-1">Entry Fee</div>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4 text-center">
                <div className="text-lg font-black text-white">{tournament.registrationDeadline}</div>
                <div className="text-sm text-muted-foreground mt-1">Deadline</div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3 mt-6">
            {isAuthenticated && tournament.status === "registration_open" && !isRegistered && !isOrganizer && (
              <Button onClick={() => setShowRegister(true)}>
                <Users className="w-4 h-4 mr-2" /> Register Team
              </Button>
            )}
            {isRegistered && <div className="flex items-center gap-2 text-green-400 font-bold"><CheckCircle className="w-4 h-4" /> Registered</div>}
            {canEdit && (
              <>
                {teams.length >= 2 && matches.length === 0 && (
                  <Button variant="outline" onClick={handleGenerateBracket} disabled={bracketMutation.isPending}>
                    <Zap className="w-4 h-4 mr-2" /> {bracketMutation.isPending ? "Generating..." : "Generate Bracket"}
                  </Button>
                )}
                <select
                  value={tournament.status}
                  onChange={e => statusMutation.mutateAsync({ tournamentId: tournament.id, data: { status: e.target.value as any } }).then(() => refetch())}
                  className="bg-card border border-border rounded-xl px-4 py-2 text-white focus:outline-none focus:border-primary text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="registration_open">Registration Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-8 w-full max-w-sm">
            <h2 className="font-display font-black text-2xl text-white mb-6">REGISTER TEAM</h2>
            <form onSubmit={handleRegister} className="space-y-4">
              <input type="text" placeholder="Team name" value={teamName}
                onChange={e => { setTeamName(e.target.value); setRegError(""); }}
                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary" />
              {regError && <p className="text-destructive text-sm font-bold">{regError}</p>}
              <div className="flex gap-3">
                <Button type="submit" className="flex-1" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? "Registering..." : "Register"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowRegister(false)}>Cancel</Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <div className="container mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Bracket */}
        <div className="lg:col-span-2">
          <h2 className="font-display font-black text-2xl text-white mb-6">BRACKET</h2>
          {matches.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <Trophy className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground mb-2">No bracket generated yet</p>
              {canEdit && teams.length < 2 && <p className="text-sm text-muted-foreground/60">Need at least 2 registered teams</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="flex gap-6 pb-4" style={{ minWidth: rounds.length * 220 + "px" }}>
                {rounds.map(round => (
                  <div key={round} style={{ minWidth: 200 }}>
                    <h3 className="font-bold text-primary text-center mb-4 text-sm uppercase tracking-wider">
                      {getRoundName(round, rounds.length)}
                    </h3>
                    <div className="space-y-4">
                      {matches.filter(m => m.round === round).map(match => (
                        <MatchCard key={match.id} match={match} canEdit={canEdit} onUpdate={handleUpdateMatch} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Teams */}
        <div>
          <h2 className="font-display font-black text-2xl text-white mb-6">
            TEAMS <span className="text-primary">({teams.length})</span>
          </h2>
          {teams.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 text-center">
              <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No teams registered</p>
            </div>
          ) : (
            <div className="space-y-3">
              {teams.sort((a, b) => b.points - a.points).map((team, i) => (
                <div key={team.id} className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${i === 0 ? "bg-yellow-500 text-black" : "bg-secondary text-white"}`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-white text-sm truncate">{team.teamName}</div>
                    <div className="text-xs text-muted-foreground">{team.captainName}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-white">{team.wins}W {team.losses}L</div>
                    <div className="text-xs text-primary font-bold">{team.points}pts</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tournament.rules && (
            <div className="mt-6 bg-card border border-border rounded-2xl p-5">
              <h3 className="font-bold text-white mb-3">Rules</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{tournament.rules}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
