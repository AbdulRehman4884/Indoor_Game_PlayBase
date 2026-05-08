import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { useGetMyVenues } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input } from "@/components/ui/primitives";
import { Mail, ArrowLeft, Users } from "lucide-react";

export default function VenueManagerUsersPage() {
  const { isVenueManager } = useAuth();
  const { data: venues, isLoading } = useGetMyVenues();

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteVenueId, setInviteVenueId] = useState<number | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [inviteSending, setInviteSending] = useState(false);

  useEffect(() => {
    if (venues?.length && inviteVenueId == null) {
      setInviteVenueId(venues[0].id);
    }
  }, [venues, inviteVenueId]);

  const inputClass = useMemo(
    () =>
      "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary text-sm",
    [],
  );

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteFeedback("");

    const vid = inviteVenueId ?? venues?.[0]?.id;
    if (!vid || !inviteEmail.trim()) {
      setInviteFeedback("Pick a venue and enter the cafe manager’s email.");
      return;
    }

    setInviteSending(true);
    try {
      const res = await fetch("/api/venue-manager/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail.trim().toLowerCase(),
          venueId: vid,
          role: "cafe_owner",
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || body.error || "Invite failed");

      const link = typeof body.inviteLink === "string" ? body.inviteLink : "";
      if (!link) {
        setInviteFeedback("Invite created, but token link not returned by server.");
        return;
      }

      const base = import.meta.env.BASE_URL || "/";
      const prefix = base === "/" ? "" : base.replace(/\/$/, "");
      const full =
        typeof window !== "undefined"
          ? `${window.location.origin}${prefix}${link.startsWith("/") ? link : `/${link}`}`
          : link;

      setInviteFeedback(`Invite created. Share this link:\n${full}`);
      setInviteEmail("");
    } catch (err: unknown) {
      setInviteFeedback(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setInviteSending(false);
    }
  };

  if (!isVenueManager) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Access denied</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-10">
      <div className="container mx-auto px-4">
        <Link
          href="/venue-manager"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-2 mb-2">
          <Users className="w-5 h-5 text-primary" />
          <h1 className="font-display font-black text-3xl text-white">User Management</h1>
        </div>
        <p className="text-sm text-muted-foreground mb-8">
          Create invite tokens for <span className="text-white font-bold">cafe owner</span>. They accept
          on <span className="font-mono text-xs text-white">/invite?token=…</span> and will be bound to your selected venue.
        </p>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          {isLoading ? (
            <p className="text-muted-foreground">Loading your venues…</p>
          ) : !venues?.length ? (
            <div className="text-center py-10">
              <Mail className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
              <p className="text-muted-foreground font-bold mb-2">No venues found</p>
              <p className="text-muted-foreground text-sm">Add a venue first, then invite the cafe owner.</p>
            </div>
          ) : (
            <form onSubmit={handleSendInvite} className="grid sm:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Venue</label>
                <select
                  className={inputClass}
                  value={inviteVenueId ?? ""}
                  onChange={(e) => setInviteVenueId(parseInt(e.target.value, 10) || null)}
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Their email</label>
                <Input
                  type="email"
                  required
                  placeholder="cafe.manager@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-3">
                <Button type="submit" disabled={inviteSending}>
                  {inviteSending ? "Sending…" : "Create cafe invite"}
                </Button>
                {inviteFeedback && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words">
                    {inviteFeedback}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

