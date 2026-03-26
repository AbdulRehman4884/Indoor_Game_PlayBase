import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateClub } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { ArrowLeft, Users } from "lucide-react";
import { Link } from "wouter";

export default function CreateClubPage() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [form, setForm] = useState({
    name: "", sport: "", city: "", description: "", logoUrl: "", isPublic: true,
  });
  const [error, setError] = useState("");
  const createMutation = useCreateClub();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login to create a club</p>
          <Link href="/auth"><Button>Login</Button></Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.sport || !form.city) {
      setError("Name, sport, and city are required");
      return;
    }
    try {
      const club = await createMutation.mutateAsync({ data: form });
      navigate(`/clubs/${club.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create club");
    }
  };

  const inputClass = "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary";

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <Link href="/clubs" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Clubs
        </Link>

        <div className="bg-card border border-border rounded-2xl p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center">
              <Users className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h1 className="font-display font-black text-3xl text-white">CREATE CLUB</h1>
              <p className="text-muted-foreground">Build your sports community</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Club Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Lahore Cricket Stars"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-2">Sport *</label>
                <select
                  value={form.sport}
                  onChange={e => setForm(f => ({ ...f, sport: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">Select Sport</option>
                  {["Cricket", "Badminton", "Football", "Basketball", "Squash", "Snooker", "Tennis", "Volleyball"].map(s => (
                    <option key={s} value={s.toLowerCase()}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">City *</label>
              <select
                value={form.city}
                onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                className={inputClass}
              >
                <option value="">Select City</option>
                {["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Description</label>
              <textarea
                placeholder="Tell people about your club..."
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3}
                className={inputClass + " resize-none"}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-muted-foreground mb-2">Logo URL (optional)</label>
              <input
                type="url"
                placeholder="https://example.com/logo.png"
                value={form.logoUrl}
                onChange={e => setForm(f => ({ ...f, logoUrl: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div className="flex items-center justify-between bg-background rounded-xl px-4 py-3">
              <div>
                <div className="font-bold text-white">Public Club</div>
                <div className="text-sm text-muted-foreground">Anyone can discover this club</div>
              </div>
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, isPublic: !f.isPublic }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isPublic ? 'bg-primary' : 'bg-border'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.isPublic ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            {error && <p className="text-destructive text-sm font-bold bg-destructive/10 rounded-xl px-4 py-3">{error}</p>}

            <Button type="submit" className="w-full py-4" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Club"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
