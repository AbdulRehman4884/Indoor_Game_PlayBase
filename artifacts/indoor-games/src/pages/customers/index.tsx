import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  Search, 
  Plus,
  User,
  Phone,
  Mail,
  CalendarDays,
  Eye,
  Edit,
  MoreVertical
} from "lucide-react";

const MOCK_CUSTOMERS = [
  { id: 1, name: "Ahmed Khan", phone: "0300-1234567", email: "ahmed@example.com", totalBookings: 24, lastVisit: "2026-04-20", totalSpent: 96000, status: "active" },
  { id: 2, name: "Sara Ali", phone: "0321-7654321", email: "sara@example.com", totalBookings: 18, lastVisit: "2026-04-19", totalSpent: 72000, status: "active" },
  { id: 3, name: "Usman Malik", phone: "0333-9876543", email: "usman@example.com", totalBookings: 12, lastVisit: "2026-04-18", totalSpent: 48000, status: "active" },
  { id: 4, name: "Fatima Noor", phone: "0345-1122334", email: "fatima@example.com", totalBookings: 8, lastVisit: "2026-04-15", totalSpent: 32000, status: "active" },
  { id: 5, name: "Ali Raza", phone: "0312-5566778", email: "ali@example.com", totalBookings: 6, lastVisit: "2026-04-10", totalSpent: 24000, status: "active" },
  { id: 6, name: "Hina Tariq", phone: "0301-9988776", email: "hina@example.com", totalBookings: 4, lastVisit: "2026-04-05", totalSpent: 16000, status: "inactive" },
  { id: 7, name: "Bilal Ahmed", phone: "0322-1234567", email: "bilal@example.com", totalBookings: 15, lastVisit: "2026-04-12", totalSpent: 60000, status: "active" },
  { id: 8, name: "Ayesha Khan", phone: "0334-9876543", email: "ayesha@example.com", totalBookings: 3, lastVisit: "2026-03-28", totalSpent: 12000, status: "inactive" },
];

export default function CustomersPage() {
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access customers</h2>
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

  const filteredCustomers = MOCK_CUSTOMERS.filter(customer => {
    if (searchQuery && 
        !customer.name.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !customer.phone.includes(searchQuery) &&
        !customer.email.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (statusFilter && customer.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">CUSTOMERS</h1>
              <p className="text-muted-foreground text-sm mt-1">{MOCK_CUSTOMERS.length} total customers</p>
            </div>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Customer</span>
            </Button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-card border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="stat-card text-center">
            <div className="text-2xl font-black text-white">{MOCK_CUSTOMERS.length}</div>
            <div className="text-xs text-muted-foreground">Total Customers</div>
          </div>
          <div className="stat-card text-center">
            <div className="text-2xl font-black text-emerald-400">{MOCK_CUSTOMERS.filter(c => c.status === 'active').length}</div>
            <div className="text-xs text-muted-foreground">Active</div>
          </div>
          <div className="stat-card text-center">
            <div className="text-2xl font-black text-primary">
              {MOCK_CUSTOMERS.reduce((sum, c) => sum + c.totalBookings, 0)}
            </div>
            <div className="text-xs text-muted-foreground">Total Bookings</div>
          </div>
          <div className="stat-card text-center">
            <div className="text-2xl font-black text-sky-400">
              PKR {(MOCK_CUSTOMERS.reduce((sum, c) => sum + c.totalSpent, 0) / 1000).toFixed(0)}k
            </div>
            <div className="text-xs text-muted-foreground">Total Revenue</div>
          </div>
        </div>

        {/* Customers List */}
        <div className="space-y-3">
          {filteredCustomers.length === 0 ? (
            <div className="padel-card p-12 text-center">
              <User className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">No customers found</p>
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div key={customer.id} className="padel-card p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Avatar & Info */}
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <span className="text-lg font-bold text-primary">
                        {customer.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-white">{customer.name}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full capitalize ${
                          customer.status === 'active' 
                            ? 'bg-emerald-500/20 text-emerald-400' 
                            : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {customer.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {customer.phone}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {customer.email}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 sm:gap-6 text-center sm:text-right">
                    <div>
                      <div className="text-lg font-black text-white">{customer.totalBookings}</div>
                      <div className="text-[10px] text-muted-foreground">Bookings</div>
                    </div>
                    <div>
                      <div className="text-lg font-black text-primary">
                        PKR {(customer.totalSpent / 1000).toFixed(0)}k
                      </div>
                      <div className="text-[10px] text-muted-foreground">Total Spent</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center justify-center sm:justify-end gap-1">
                        <CalendarDays className="w-3 h-3 text-muted-foreground" />
                        {new Date(customer.lastVisit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Last Visit</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/customers/${customer.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button variant="ghost" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Customer Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="padel-card p-6 w-full max-w-md">
              <h2 className="font-bold text-xl text-white mb-6">Add New Customer</h2>
              <form className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="Enter customer name"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="0300-1234567"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Notes
                  </label>
                  <textarea
                    placeholder="Any additional notes..."
                    rows={3}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1">
                    Add Customer
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
