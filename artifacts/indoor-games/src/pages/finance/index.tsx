import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { useGetVenueManagerStats, getGetVenueManagerStatsQueryKey } from "@workspace/api-client-react";
import { 
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Filter,
  Settings,
  TrendingUp,
  TrendingDown,
  Wallet,
  FileText,
  Calendar
} from "lucide-react";

const MOCK_TRANSACTIONS = [
  { id: 1, type: "income", head: "Court Booking", description: "Booking #101 - Ahmed Khan", amount: 4000, date: "2026-04-20", reference: "BK-101" },
  { id: 2, type: "income", head: "Cafe Income", description: "Cafe sales - Water, Energy drinks", amount: 650, date: "2026-04-20", reference: "CF-045" },
  { id: 3, type: "expense", head: "Electricity Bill", description: "April electricity bill", amount: 45000, date: "2026-04-20", reference: "EL-APR" },
  { id: 4, type: "income", head: "Court Booking", description: "Booking #102 - Sara Ali", amount: 2500, date: "2026-04-19", reference: "BK-102" },
  { id: 5, type: "expense", head: "Ball Purchase", description: "20 new padel balls", amount: 8000, date: "2026-04-19", reference: "INV-234" },
  { id: 6, type: "income", head: "Academy Fee", description: "Monthly fee - Batch A", amount: 45000, date: "2026-04-18", reference: "AC-018" },
  { id: 7, type: "expense", head: "Salary Expense", description: "Staff salary - March", amount: 120000, date: "2026-04-15", reference: "SAL-MAR" },
  { id: 8, type: "income", head: "Court Booking", description: "Weekend bookings summary", amount: 32000, date: "2026-04-14", reference: "BK-SUM" },
];

const INCOME_HEADS = [
  "Court Booking", "Cafe Income", "Academy Fee", "Event Income", 
  "Tournament Income", "Membership Income", "Sponsorship", "Miscellaneous"
];

const EXPENSE_HEADS = [
  "Salary Expense", "Electricity Bill", "Gas Bill", "Water Bill", "Internet Bill",
  "Rent", "Ball Purchase", "Racket Purchase", "Court Maintenance", 
  "Cafe Purchase", "Marketing", "Miscellaneous"
];

export default function FinancePage() {
  const { isAuthenticated, isPlayer, isCafeOwner, isVenueManager, isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [headFilter, setHeadFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense">("income");

  const { data: venueManagerStats, isLoading: isVenueManagerStatsLoading } = useGetVenueManagerStats({
    query: { queryKey: getGetVenueManagerStatsQueryKey(), enabled: !!isAuthenticated && !!isVenueManager },
  });

  type CafeCommissionByDay = { day: string; commissionAmount: number };
  type CafeCommissionSummary = {
    totalCafePurchases: number;
    totalCommission: number;
    ownerSharePercentage: number;
    commissionByDay: CafeCommissionByDay[];
  };

  const [commissionSummary, setCommissionSummary] = useState<CafeCommissionSummary | null>(null);
  const [isCommissionLoading, setIsCommissionLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !isVenueManager) return;

    const controller = new AbortController();
    setIsCommissionLoading(true);

    (async () => {
      try {
        const params = new URLSearchParams();
        if (dateFrom) params.append("from", dateFrom);
        if (dateTo) params.append("to", dateTo);
        const qs = params.toString();
        const url = `/api/venue-manager/finance/cafe-commission${qs ? `?${qs}` : ""}`;

        const res = await fetch(url, { signal: controller.signal });
        const j = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error((j && (j.message || j.error)) || "Failed to load cafe commission");
        }
        setCommissionSummary(j);
      } catch (err) {
        if (!controller.signal.aborted) {
          setCommissionSummary(null);
        }
      } finally {
        if (!controller.signal.aborted) setIsCommissionLoading(false);
      }
    })();

    return () => controller.abort();
  }, [isAuthenticated, isVenueManager, dateFrom, dateTo]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access finance</h2>
          <Link href="/auth">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isPlayer) {
    setLocation("/venues");
    return null;
  }
  if (isCafeOwner) {
    setLocation("/cafe");
    return null;
  }

  if (isVenueManager) {
    if (isVenueManagerStatsLoading || isCommissionLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center text-muted-foreground">
          Loading finance…
        </div>
      );
    }

    const bookingRevenue = venueManagerStats?.totalRevenue ?? 0;
    const totalCommission = commissionSummary?.totalCommission ?? 0;
    const totalCafePurchases = commissionSummary?.totalCafePurchases ?? 0;

    return (
      <div className="min-h-screen bg-background py-6 sm:py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-4 mb-6">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">VENUE FINANCE</h1>
              <p className="text-muted-foreground text-sm mt-1">
                Booking revenue + cafe owner commission (ledger mode)
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:items-end sm:justify-between">
              <div className="flex gap-3">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                    From
                  </label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                    To
                  </label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                {commissionSummary?.ownerSharePercentage != null && (
                  <>Owner share snapshot: <span className="text-white font-bold">{commissionSummary.ownerSharePercentage}%</span></>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <Card className="border-white/10">
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Booking revenue</div>
                <div className="text-3xl font-black text-white mt-2">
                  PKR {bookingRevenue.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-white/10 sm:col-span-2">
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                  Cafe commission to venue owner
                </div>
                <div className="flex items-baseline justify-between gap-4 mt-2">
                  <div className="text-3xl font-black text-white">
                    PKR {totalCommission.toLocaleString()}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Purchases: <span className="text-white font-bold">{totalCafePurchases}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="padel-card p-4 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-white">Cafe commission by day</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Based on `cafe_commissions` ledger rows created at purchase time.
                </p>
              </div>
            </div>

            {commissionSummary?.commissionByDay?.length ? (
              <div className="space-y-2">
                {commissionSummary.commissionByDay.map((r) => (
                  <div
                    key={r.day}
                    className="flex items-center justify-between p-3 bg-background rounded-lg border border-border"
                  >
                    <div className="font-bold text-white text-sm">{r.day}</div>
                    <div className="font-black text-primary text-sm">
                      PKR {Number(r.commissionAmount ?? 0).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground text-sm py-6 text-center">
                No cafe commission rows found for this range.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Admin: finance page still uses legacy mock data until admin finance endpoints are wired.
  if (isAdmin) {
    // fall through to legacy UI below
  }

  const filteredTransactions = MOCK_TRANSACTIONS.filter(t => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (headFilter && t.head !== headFilter) return false;
    return true;
  });

  const totalIncome = MOCK_TRANSACTIONS.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = MOCK_TRANSACTIONS.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  const netPosition = totalIncome - totalExpense;

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">FINANCE</h1>
              <p className="text-muted-foreground text-sm mt-1">Track income and expenses</p>
            </div>
            <div className="flex gap-2">
              <Link href="/finance/heads">
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Manage Heads</span>
                </Button>
              </Link>
              <Button size="sm" onClick={() => setShowAddModal(true)}>
                <Plus className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Add Transaction</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="stat-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Total Income</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-400">
              PKR {totalIncome.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Total Expenses</span>
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                <TrendingDown className="w-4 h-4 text-red-400" />
              </div>
            </div>
            <div className="text-2xl font-black text-red-400">
              PKR {totalExpense.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Net Position</span>
              <div className={`w-8 h-8 rounded-lg ${netPosition >= 0 ? 'bg-primary/10' : 'bg-red-500/10'} flex items-center justify-center`}>
                <Wallet className={`w-4 h-4 ${netPosition >= 0 ? 'text-primary' : 'text-red-400'}`} />
              </div>
            </div>
            <div className={`text-2xl font-black ${netPosition >= 0 ? 'text-primary' : 'text-red-400'}`}>
              PKR {netPosition.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="padel-card p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-2">
              {(["all", "income", "expense"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition-all ${
                    typeFilter === type 
                      ? type === "income" ? "bg-emerald-500/20 text-emerald-400" 
                        : type === "expense" ? "bg-red-500/20 text-red-400"
                        : "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:bg-white/5"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={headFilter}
                onChange={(e) => setHeadFilter(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
              >
                <option value="">All Heads</option>
                <optgroup label="Income">
                  {INCOME_HEADS.map(h => <option key={h} value={h}>{h}</option>)}
                </optgroup>
                <optgroup label="Expense">
                  {EXPENSE_HEADS.map(h => <option key={h} value={h}>{h}</option>)}
                </optgroup>
              </select>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                placeholder="From"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                placeholder="To"
              />
            </div>
          </div>
        </div>

        {/* Transactions List */}
        <div className="space-y-3">
          {filteredTransactions.length === 0 ? (
            <div className="padel-card p-12 text-center">
              <Wallet className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No transactions found</p>
            </div>
          ) : (
            filteredTransactions.map((transaction) => (
              <div key={transaction.id} className="padel-card p-4 sm:p-5">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    transaction.type === 'income' 
                      ? 'bg-emerald-500/10' 
                      : 'bg-red-500/10'
                  }`}>
                    {transaction.type === 'income' 
                      ? <ArrowUpRight className="w-5 h-5 text-emerald-400" />
                      : <ArrowDownRight className="w-5 h-5 text-red-400" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-white text-sm">{transaction.head}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-muted-foreground">
                        {transaction.reference}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {transaction.description}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-lg font-black ${
                      transaction.type === 'income' ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}PKR {transaction.amount.toLocaleString()}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(transaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Transaction Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="padel-card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="font-bold text-xl text-white mb-6">Add Transaction</h2>
              
              <div className="space-y-4">
                {/* Type Selection */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setTransactionType("income")}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                      transactionType === "income" 
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" 
                        : "bg-background text-muted-foreground border border-border"
                    }`}
                  >
                    <ArrowUpRight className="w-5 h-5 mx-auto mb-1" />
                    Income
                  </button>
                  <button
                    onClick={() => setTransactionType("expense")}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                      transactionType === "expense" 
                        ? "bg-red-500/20 text-red-400 border border-red-500/40" 
                        : "bg-background text-muted-foreground border border-border"
                    }`}
                  >
                    <ArrowDownRight className="w-5 h-5 mx-auto mb-1" />
                    Expense
                  </button>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    {transactionType === "income" ? "Income" : "Expense"} Head *
                  </label>
                  <select className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary">
                    <option value="">Select head</option>
                    {(transactionType === "income" ? INCOME_HEADS : EXPENSE_HEADS).map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Amount (PKR) *
                  </label>
                  <input
                    type="number"
                    placeholder="Enter amount"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Description
                  </label>
                  <textarea
                    placeholder="Transaction details..."
                    rows={2}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Reference / Invoice #
                  </label>
                  <input
                    type="text"
                    placeholder="Optional reference"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Attach Document
                  </label>
                  <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors cursor-pointer">
                    <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload invoice or receipt</p>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1">
                    Save Transaction
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
