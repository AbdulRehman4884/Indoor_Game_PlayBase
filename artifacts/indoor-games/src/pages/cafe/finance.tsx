import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent } from "@/components/ui/primitives";

type CafeFinanceSummary = {
  venueId: number;
  venueName: string;
  ownerSharePercentage: number;
  totalPurchases: number;
};

export default function CafeFinancePage() {
  const { isAuthenticated, isCafeOwner, isVenueManager, isAdmin } = useAuth();
  const [data, setData] = useState<CafeFinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/cafe/finance/summary");
        const j = await res.json();
        if (!mounted) return;
        setData(j && typeof j === "object" ? (j as any) : null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Finance</h2>
            <p className="text-muted-foreground mb-6">Please login to continue.</p>
            <Link href="/auth"><Button className="w-full">Login</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // cafe finance is handled by venue owner/venue manager (commission reflected there).
  if (isCafeOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Finance</h2>
            <p className="text-muted-foreground mb-6">Finance is handled by venue owner.</p>
            <Link href="/cafe/items">
              <Button className="w-full" variant="outline">
                Back to items
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isVenueManager && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-white/10">
          <CardContent>
            <h2 className="text-2xl font-black mb-2">Cafe Finance</h2>
            <p className="text-muted-foreground mb-6">Access denied.</p>
            <Link href="/venues">
              <Button className="w-full" variant="outline">
                Go to venues
              </Button>
            </Link>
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
            <h1 className="font-display font-black text-3xl text-white">Cafe Finance</h1>
            <p className="text-muted-foreground text-sm">Separate cafe finance view.</p>
          </div>
          <Link href="/cafe"><Button variant="outline">Back</Button></Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-white/10">
            <CardContent>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Venue</div>
              <div className="text-xl font-black text-white mt-2">{loading ? "—" : (data?.venueName || "—")}</div>
            </CardContent>
          </Card>
          <Card className="border-white/10">
            <CardContent>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Owner Share %</div>
              <div className="text-xl font-black text-white mt-2">{loading ? "—" : `${data?.ownerSharePercentage ?? 0}%`}</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 md:col-span-2">
            <CardContent>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total Purchases</div>
              <div className="text-3xl font-black text-white mt-2">
                {loading ? "—" : `PKR ${(data?.totalPurchases ?? 0).toLocaleString()}`}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

