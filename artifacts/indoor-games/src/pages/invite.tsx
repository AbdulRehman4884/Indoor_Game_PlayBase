import { useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import type { User } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { homeForUser } from "@/lib/home-for-user";
import { Button, Input, Card, CardContent } from "@/components/ui/primitives";

type AcceptInviteResponse = { token: string; user: User };

export default function InvitePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const token = useMemo(() => new URLSearchParams(search).get("token") || "", [search]);
  const { setToken, setUser } = useAuth();

  const [form, setForm] = useState({ name: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function acceptInvite(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token,
          name: form.name,
          password: form.password,
          phone: form.phone || undefined,
        }),
      });
      const data = (await res.json()) as AcceptInviteResponse & { message?: string; error?: string };
      if (!res.ok) throw new Error((data as any).message || "Failed to accept invite");

      localStorage.setItem("auth_token", data.token);
      setToken(data.token);
      // Reuse /me sync in useAuth; still set user now for instant redirect
      setUser(data.user);
      setLocation(homeForUser(data.user));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to accept invite");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-white/10">
        <CardContent>
          <h2 className="text-3xl font-black mb-2">Accept Invite</h2>
          <p className="text-muted-foreground mb-6">
            Create your account using the invite link from your venue manager.
          </p>

          {!token ? (
            <div className="space-y-4">
              <div className="bg-destructive/20 border border-destructive text-destructive px-4 py-3 rounded-xl text-sm font-bold">
                Invite token missing.
              </div>
              <Link href="/auth">
                <Button className="w-full">Go to Login</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={acceptInvite} className="space-y-4">
              {error && (
                <div className="bg-destructive/20 border border-destructive text-destructive px-4 py-3 rounded-xl text-sm font-bold">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Full Name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Phone (Optional)
                </label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Password
                </label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  required
                  minLength={6}
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Processing..." : "Accept Invite"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

