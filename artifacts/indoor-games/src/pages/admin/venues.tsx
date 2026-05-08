import { useState, useEffect, useMemo } from "react";
import { useListVenues, useCreateVenue, useDeleteVenue } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, Badge, Input } from "@/components/ui/primitives";
import { Plus, Trash2, Edit, Mail } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Link } from "wouter";

export default function AdminVenues() {
  const { isAdmin } = useAuth();
  const { data, refetch } = useListVenues({ limit: 100 });
  const deleteMutation = useDeleteVenue();

  const venues = data?.venues ?? [];
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteVenueId, setInviteVenueId] = useState<number | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState("");
  const [inviteSending, setInviteSending] = useState(false);

  useEffect(() => {
    if (venues.length && inviteVenueId == null) {
      setInviteVenueId(venues[0].id);
    }
  }, [venues, inviteVenueId]);

  const inputClass = useMemo(
    () =>
      "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary text-sm",
    [],
  );

  const handleDelete = async (id: number) => {
    if (confirm("Delete venue forever?")) {
      await deleteMutation.mutateAsync({ venueId: id });
      refetch();
    }
  };

  const sendCafeInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteFeedback("");
    const vid = inviteVenueId ?? venues[0]?.id;
    if (!vid || !inviteEmail.trim()) {
      setInviteFeedback("Pick a venue and enter an email.");
      return;
    }
    setInviteSending(true);
    try {
      const res = await fetch("/api/admin/invites", {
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
      const base = import.meta.env.BASE_URL || "/";
      const prefix = base === "/" ? "" : base.replace(/\/$/, "");
      const full =
        link && typeof window !== "undefined"
          ? `${window.location.origin}${prefix}${link.startsWith("/") ? link : `/${link}`}`
          : link;
      setInviteFeedback(full ? `Invite created. Share:\n${full}` : "Invite created.");
      setInviteEmail("");
    } catch (err: unknown) {
      setInviteFeedback(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setInviteSending(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">
        Admin only.
        <div className="mt-4">
          <Link href="/">
            <Button variant="outline">Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black">Manage Venues</h1>
        <Button>
          <Plus className="w-5 h-5 mr-2" /> Add Venue
        </Button>
      </div>

      <Card className="border-white/5 overflow-hidden mb-10">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-white/5 text-muted-foreground uppercase tracking-wider text-xs font-bold">
              <tr>
                <th className="p-4">Venue</th>
                <th className="p-4">City</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {venues.map((v) => (
                <tr key={v.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-bold">{v.name}</td>
                  <td className="p-4">{v.city}</td>
                  <td className="p-4 text-primary font-bold">{formatCurrency(v.pricePerHour)}/hr</td>
                  <td className="p-4">
                    <Badge variant={v.isActive ? "success" : "default"}>{v.isActive ? "Active" : "Inactive"}</Badge>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <Button variant="ghost" size="sm" className="h-8 px-2">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="danger" size="sm" className="h-8 px-2" onClick={() => handleDelete(v.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {venues.length > 0 && (
        <Card className="border-white/5 p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-2">
            <Mail className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-black text-white">Invite cafe owner (super admin)</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Same as venue manager flow: binds <span className="font-mono text-xs text-white">cafe_owner</span> to the
            selected venue after they accept <span className="font-mono text-xs">/invite?token=…</span>.
          </p>
          <form onSubmit={sendCafeInvite} className="grid sm:grid-cols-2 gap-4 max-w-2xl">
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
              <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Email</label>
              <Input
                type="email"
                required
                placeholder="cafe@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={inviteSending}>
                {inviteSending ? "Sending…" : "Create invite"}
              </Button>
              {inviteFeedback && (
                <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap break-words">{inviteFeedback}</p>
              )}
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
