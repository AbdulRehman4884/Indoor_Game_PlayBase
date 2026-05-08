import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent, Input } from "@/components/ui/primitives";

type CafePurchase = {
  id: number;
  title: string;
  vendor?: string | null;
  amount: number;
  purchasedAt: string;
};

export default function CafePurchasesPage() {
  const { isAuthenticated, isCafeOwner } = useAuth();
  const [rows, setRows] = useState<CafePurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", vendor: "", amount: "" });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/cafe/purchases");
    const json = await res.json();
    setRows(Array.isArray(json) ? json : []);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  async function addPurchase(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amount = parseFloat(form.amount);
    if (!form.title.trim() || !Number.isFinite(amount)) {
      setError("Title and amount are required.");
      return;
    }
    const res = await fetch("/api/cafe/purchases", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: form.title, vendor: form.vendor || undefined, amount }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError((j as any).message || "Failed to add purchase.");
      return;
    }
    setForm({ title: "", vendor: "", amount: "" });
    await load();
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Purchases</h2>
            <p className="text-muted-foreground mb-6">Please login to continue.</p>
            <Link href="/auth"><Button className="w-full">Login</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isCafeOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Purchases</h2>
            <p className="text-muted-foreground mb-6">You don't have cafe owner access.</p>
            <Link href="/"><Button className="w-full" variant="outline">Go Home</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display font-black text-3xl text-white">Cafe Purchases</h1>
            <p className="text-muted-foreground text-sm">Track cafe purchases for your venue.</p>
          </div>
          <Link href="/cafe"><Button variant="outline">Back</Button></Link>
        </div>

        <Card className="border-white/10 mb-6">
          <CardContent>
            <form onSubmit={addPurchase} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input placeholder="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              <Input placeholder="Amount" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} />
              <Button type="submit">Add</Button>
              <div className="md:col-span-3">
                <Input placeholder="Vendor (optional)" value={form.vendor} onChange={(e) => setForm((p) => ({ ...p, vendor: e.target.value }))} />
              </div>
              {error && <div className="md:col-span-3 text-sm font-bold text-destructive">{error}</div>}
            </form>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent>
            {loading ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : rows.length === 0 ? (
              <div className="text-muted-foreground">No purchases yet.</div>
            ) : (
              <div className="space-y-2">
                {rows.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{p.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{p.vendor || "—"}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary">PKR {Number(p.amount || 0).toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(p.purchasedAt).toLocaleString("en-PK")}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

