import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  Check,
  X
} from "lucide-react";

const MOCK_INCOME_HEADS = [
  { id: 1, name: "Court Booking", active: true, transactionCount: 156 },
  { id: 2, name: "Cafe Income", active: true, transactionCount: 89 },
  { id: 3, name: "Academy Fee", active: true, transactionCount: 24 },
  { id: 4, name: "Event Income", active: true, transactionCount: 12 },
  { id: 5, name: "Tournament Income", active: true, transactionCount: 8 },
  { id: 6, name: "Membership Income", active: true, transactionCount: 45 },
  { id: 7, name: "Sponsorship", active: true, transactionCount: 3 },
  { id: 8, name: "Miscellaneous Income", active: true, transactionCount: 15 },
];

const MOCK_EXPENSE_HEADS = [
  { id: 101, name: "Salary Expense", active: true, transactionCount: 36 },
  { id: 102, name: "Electricity Bill", active: true, transactionCount: 12 },
  { id: 103, name: "Gas Bill", active: true, transactionCount: 12 },
  { id: 104, name: "Water Bill", active: true, transactionCount: 12 },
  { id: 105, name: "Internet Bill", active: true, transactionCount: 12 },
  { id: 106, name: "Rent", active: true, transactionCount: 12 },
  { id: 107, name: "Ball Purchase", active: true, transactionCount: 18 },
  { id: 108, name: "Racket Purchase", active: true, transactionCount: 6 },
  { id: 109, name: "Court Maintenance", active: true, transactionCount: 8 },
  { id: 110, name: "Cafe Purchase", active: true, transactionCount: 24 },
  { id: 111, name: "Branding Expense", active: true, transactionCount: 4 },
  { id: 112, name: "Marketing Expense", active: true, transactionCount: 7 },
  { id: 113, name: "Miscellaneous Expense", active: true, transactionCount: 22 },
];

export default function FinanceHeads() {
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [headType, setHeadType] = useState<"income" | "expense">("income");
  const [newHeadName, setNewHeadName] = useState("");

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to manage heads</h2>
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

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/finance">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">FINANCE HEADS</h1>
              <p className="text-muted-foreground text-sm mt-1">Configure income and expense categories</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Add Head</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Income Heads */}
          <div className="padel-card p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <h2 className="font-bold text-white">Income Heads</h2>
              <span className="text-xs text-muted-foreground ml-auto">{MOCK_INCOME_HEADS.length} heads</span>
            </div>

            <div className="space-y-2">
              {MOCK_INCOME_HEADS.map(head => (
                <div key={head.id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${head.active ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                    <span className="text-sm font-medium text-white">{head.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{head.transactionCount} txns</span>
                    <button className="p-1 hover:bg-white/5 rounded">
                      <Edit className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Expense Heads */}
          <div className="padel-card p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                <TrendingDown className="w-4 h-4 text-red-400" />
              </div>
              <h2 className="font-bold text-white">Expense Heads</h2>
              <span className="text-xs text-muted-foreground ml-auto">{MOCK_EXPENSE_HEADS.length} heads</span>
            </div>

            <div className="space-y-2">
              {MOCK_EXPENSE_HEADS.map(head => (
                <div key={head.id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${head.active ? 'bg-red-400' : 'bg-gray-500'}`} />
                    <span className="text-sm font-medium text-white">{head.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{head.transactionCount} txns</span>
                    <button className="p-1 hover:bg-white/5 rounded">
                      <Edit className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Add Head Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="padel-card p-6 w-full max-w-md">
              <h2 className="font-bold text-xl text-white mb-6">Add Finance Head</h2>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => setHeadType("income")}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                      headType === "income" 
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" 
                        : "bg-background text-muted-foreground border border-border"
                    }`}
                  >
                    Income Head
                  </button>
                  <button
                    onClick={() => setHeadType("expense")}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                      headType === "expense" 
                        ? "bg-red-500/20 text-red-400 border border-red-500/40" 
                        : "bg-background text-muted-foreground border border-border"
                    }`}
                  >
                    Expense Head
                  </button>
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Head Name *
                  </label>
                  <input
                    type="text"
                    value={newHeadName}
                    onChange={(e) => setNewHeadName(e.target.value)}
                    placeholder="Enter head name"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1">
                    Add Head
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
