import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent, Input } from "@/components/ui/primitives";

type CafeItem = {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  isActive: boolean;
  createdAt: string;
};

export default function CafeItemsPage() {
  const { isAuthenticated, isCafeOwner } = useAuth();
  const [items, setItems] = useState<CafeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", price: "" });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/cafe/items");
    const json = await res.json();
    setItems(Array.isArray(json) ? json : []);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const price = parseFloat(form.price);
    if (!form.name.trim() || !Number.isFinite(price)) {
      setError("Name and price are required.");
      return;
    }
    const res = await fetch("/api/cafe/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: form.name, description: form.description || undefined, price }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError((j as any).message || "Failed to add item.");
      return;
    }
    setForm({ name: "", description: "", price: "" });
    await load();
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Items</h2>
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
            <h2 className="text-2xl font-black mb-2">Cafe Items</h2>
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
            <h1 className="font-display font-black text-3xl text-white">Cafe Items</h1>
            <p className="text-muted-foreground text-sm">Add items and pricing for your venue cafe.</p>
          </div>
          <Link href="/cafe"><Button variant="outline">Back</Button></Link>
        </div>

        <Card className="border-white/10 mb-6">
          <CardContent>
            <form onSubmit={addItem} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              <Input placeholder="Price" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
              <Button type="submit">Add</Button>
              <div className="md:col-span-3">
                <Input placeholder="Description (optional)" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
              </div>
              {error && <div className="md:col-span-3 text-sm font-bold text-destructive">{error}</div>}
            </form>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent>
            {loading ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : items.length === 0 ? (
              <div className="text-muted-foreground">No items yet.</div>
            ) : (
              <div className="space-y-2">
                {items.map((it) => (
                  <div key={it.id} className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{it.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{it.description || "—"}</div>
                    </div>
                    <div className="font-bold text-primary">PKR {Number(it.price || 0).toLocaleString()}</div>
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

