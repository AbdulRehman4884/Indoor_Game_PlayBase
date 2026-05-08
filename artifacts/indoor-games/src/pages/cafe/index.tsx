import { useEffect, useMemo, useState } from "react";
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

type CafePurchase = {
  id: number;
  title: string;
  vendor?: string | null;
  amount: number;
  purchasedAt: string;
};

export default function CafeDashboard() {
  const { isAuthenticated, isCafeOwner } = useAuth();
  const [items, setItems] = useState<CafeItem[]>([]);
  const [purchases, setPurchases] = useState<CafePurchase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [itemsRes, purchasesRes] = await Promise.all([
          fetch("/api/cafe/items"),
          fetch("/api/cafe/purchases"),
        ]);
        const [itemsJson, purchasesJson] = await Promise.all([itemsRes.json(), purchasesRes.json()]);
        if (!mounted) return;
        setItems(Array.isArray(itemsJson) ? itemsJson : []);
        setPurchases(Array.isArray(purchasesJson) ? purchasesJson : []);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const totals = useMemo(() => {
    const purchaseTotal = purchases.reduce((s, p) => s + (p.amount || 0), 0);
    return { purchaseTotal };
  }, [purchases]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Portal</h2>
            <p className="text-muted-foreground mb-6">Please login to continue.</p>
            <Link href="/auth"><Button className="w-full">Login</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isCafeOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Portal</h2>
            <p className="text-muted-foreground mb-6">You don't have cafe owner access.</p>
            <Link href="/"><Button className="w-full" variant="outline">Go Home</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-b from-card to-background border-b border-white/5 py-10">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground text-sm mb-1">Cafe Owner Portal</p>
            <h1 className="font-display font-black text-4xl text-white">
              CAFE <span className="text-primary">DASHBOARD</span>
            </h1>
            <p className="text-muted-foreground mt-1">Manage items and purchases.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/cafe/items"><Button variant="outline">Items</Button></Link>
            <Link href="/cafe/purchases"><Button>Purchases</Button></Link>
            {/* Finance separate handled by venue owner */}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-white/10">
          <CardContent>
            <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total Purchases</div>
            <div className="text-3xl font-black text-white mt-2">{loading ? "—" : `PKR ${totals.purchaseTotal.toLocaleString()}`}</div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-white/10">
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div className="font-black text-white">Latest Items</div>
              <Link href="/cafe/items"><Button size="sm" variant="outline">Manage</Button></Link>
            </div>
            {loading ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : items.length === 0 ? (
              <div className="text-muted-foreground">No items yet.</div>
            ) : (
              <div className="space-y-2">
                {items.slice(0, 5).map((it) => (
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

