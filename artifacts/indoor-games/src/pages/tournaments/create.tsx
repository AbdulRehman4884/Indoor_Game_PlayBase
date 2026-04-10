import { useState, useEffect } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useCreateTournament } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { ArrowLeft, Trophy } from "lucide-react";

export default function CreateTournamentPage() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const search = useSearch();
  const [form, setForm] = useState({
    name: "", sport: "", city: "", description: "", venueName: "",
    maxTeams: 8, entryFee: 0, prizePool: 0,
    startDate: "", endDate: "", registrationDeadline: "",
    rules: "", isPublic: true,
    competitionKind: "tournament" as "tournament" | "league",
  });
  const [error, setError] = useState("");
  const createMutation = useCreateTournament();

  useEffect(() => {
    const kind = new URLSearchParams(search).get("kind");
    if (kind === "league" || kind === "tournament") {
      setForm((f) => ({ ...f, competitionKind: kind }));
    }
  }, [search]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login to create a tournament</p>
          <Link href="/auth"><Button>Login</Button></Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.sport || !form.city || !form.startDate || !form.endDate || !form.registrationDeadline) {
      setError("Please fill all required fields");
      return;
    }
    try {
      const t = await createMutation.mutateAsync({ data: form });
      navigate(`/tournaments/${t.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create tournament");
    }
  };

  const inputClass = "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary";

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-3xl">
        <Link href="/tournaments" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Tournaments
        </Link>

        <div className="bg-card border border-border rounded-2xl p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h1 className="font-display font-black text-3xl text-white">CREATE COMPETITION</h1>
              <p className="text-muted-foreground">Tournament or league — your choice</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Name *</label>
              <input type="text" placeholder="e.g. Karachi Badminton Open 2026" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputClass} />
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Type *</label>
              <select
                value={form.competitionKind}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    competitionKind: e.target.value as "tournament" | "league",
                  }))
                }
                className={inputClass}
              >
                <option value="tournament">Tournament (knockout / cup style)</option>
                <option value="league">League (round-robin / season)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Sport *</label>
                <select value={form.sport} onChange={e => setForm(f => ({ ...f, sport: e.target.value }))} className={inputClass}>
                  <option value="">Select Sport</option>
                  {["Cricket", "Badminton", "Football", "Basketball", "Squash", "Snooker", "Tennis", "Volleyball", "Padel", "Table tennis"].map(s => (
                    <option key={s} value={s.toLowerCase()}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">City *</label>
                <select value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className={inputClass}>
                  <option value="">Select City</option>
                  {["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Venue Name</label>
              <input type="text" placeholder="e.g. City Sports Complex" value={form.venueName}
                onChange={e => setForm(f => ({ ...f, venueName: e.target.value }))} className={inputClass} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Max Teams *</label>
                <select value={form.maxTeams} onChange={e => setForm(f => ({ ...f, maxTeams: parseInt(e.target.value) }))} className={inputClass}>
                  {[4, 8, 16, 32].map(n => <option key={n} value={n}>{n} teams</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Entry Fee (PKR)</label>
                <input type="number" placeholder="0" value={form.entryFee}
                  onChange={e => setForm(f => ({ ...f, entryFee: parseInt(e.target.value) || 0 }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Prize Pool (PKR)</label>
                <input type="number" placeholder="0" value={form.prizePool}
                  onChange={e => setForm(f => ({ ...f, prizePool: parseInt(e.target.value) || 0 }))} className={inputClass} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Registration Deadline *</label>
                <input type="date" value={form.registrationDeadline}
                  onChange={e => setForm(f => ({ ...f, registrationDeadline: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Start Date *</label>
                <input type="date" value={form.startDate}
                  onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">End Date *</label>
                <input type="date" value={form.endDate}
                  onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Description</label>
              <textarea placeholder="Tell players about this tournament..." value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3} className={inputClass + " resize-none"} />
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Rules</label>
              <textarea placeholder="Tournament rules and format..." value={form.rules}
                onChange={e => setForm(f => ({ ...f, rules: e.target.value }))}
                rows={4} className={inputClass + " resize-none"} />
            </div>

            {error && <p className="text-destructive text-sm font-bold bg-destructive/10 rounded-xl px-4 py-3">{error}</p>}

            <Button type="submit" className="w-full py-4" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
