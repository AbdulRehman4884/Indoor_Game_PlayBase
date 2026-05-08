import { Link, useLocation, useRoute } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  ArrowLeft,
  User,
  Phone,
  Mail,
  CalendarDays,
  Edit,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp
} from "lucide-react";

const MOCK_CUSTOMER = {
  id: 1,
  name: "Ahmed Khan",
  phone: "0300-1234567",
  altPhone: "0321-9876543",
  email: "ahmed@example.com",
  source: "Referral",
  notes: "Regular customer, prefers morning slots on weekends. VIP member.",
  createdAt: "2025-06-15",
  status: "active",
  stats: {
    totalBookings: 24,
    totalSpent: 96000,
    avgBookingValue: 4000,
    preferredDay: "Saturday",
    preferredTime: "10:00 AM",
    lastVisit: "2026-04-20",
  },
  bookingHistory: [
    { id: 101, date: "2026-04-20", court: "Court 1", time: "10:00 - 11:30", amount: 4000, status: "confirmed" },
    { id: 100, date: "2026-04-15", court: "Court 2", time: "09:00 - 10:00", amount: 2500, status: "completed" },
    { id: 99, date: "2026-04-10", court: "Court 1", time: "11:00 - 12:30", amount: 4000, status: "completed" },
    { id: 98, date: "2026-04-05", court: "Court 3", time: "10:00 - 11:00", amount: 2500, status: "completed" },
    { id: 97, date: "2026-03-30", court: "Court 1", time: "09:00 - 10:30", amount: 4000, status: "completed" },
    { id: 96, date: "2026-03-25", court: "Court 2", time: "10:00 - 11:00", amount: 2500, status: "cancelled" },
  ],
};

const STATUS_STYLES: Record<string, string> = {
  confirmed: "status-confirmed",
  completed: "status-completed",
  pending: "status-pending",
  cancelled: "status-cancelled",
};

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const customer = MOCK_CUSTOMER;

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to view customer</h2>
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
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/customers">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-xl font-bold text-primary">
                  {customer.name.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              <div>
                <h1 className="font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2">
                  {customer.name}
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                    customer.status === 'active' 
                      ? 'bg-emerald-500/20 text-emerald-400' 
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {customer.status}
                  </span>
                </h1>
                <p className="text-muted-foreground text-sm">
                  Customer since {new Date(customer.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm">
            <Edit className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Edit</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Info */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-primary" /> Contact Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Primary Phone</div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary" />
                    {customer.phone}
                  </div>
                </div>
                {customer.altPhone && (
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Alternate Phone</div>
                    <div className="font-bold text-white flex items-center gap-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      {customer.altPhone}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Email</div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary" />
                    {customer.email}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Source</div>
                  <div className="font-bold text-white">{customer.source}</div>
                </div>
              </div>
              {customer.notes && (
                <div className="mt-4 p-3 bg-background rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Notes</div>
                  <div className="text-sm text-white">{customer.notes}</div>
                </div>
              )}
            </div>

            {/* Booking History */}
            <div className="padel-card p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary" /> Booking History
                </h3>
                <Link href="/billing">
                  <Button size="sm">New Booking</Button>
                </Link>
              </div>
              
              <div className="space-y-3">
                {customer.bookingHistory.map((booking) => (
                  <Link key={booking.id} href={`/bookings/${booking.id}`}>
                    <div className="flex items-center justify-between p-3 bg-background rounded-lg hover:bg-white/5 transition-colors cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <div className="text-lg font-black text-white">
                            {new Date(booking.date).getDate()}
                          </div>
                          <div className="text-[10px] text-muted-foreground uppercase">
                            {new Date(booking.date).toLocaleDateString('en-US', { month: 'short' })}
                          </div>
                        </div>
                        <div>
                          <div className={`text-sm font-medium court-${booking.court.split(' ')[1]} px-2 py-0.5 rounded-md border w-fit mb-1`}>
                            {booking.court}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {booking.time}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary text-sm">
                          PKR {booking.amount.toLocaleString()}
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${STATUS_STYLES[booking.status] || ''}`}>
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-4 text-center">
                <Button variant="outline" size="sm">Load More</Button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Stats */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Customer Stats
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground text-sm">Total Bookings</span>
                  <span className="font-black text-xl text-white">{customer.stats.totalBookings}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground text-sm">Total Spent</span>
                  <span className="font-black text-xl text-primary">
                    PKR {customer.stats.totalSpent.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground text-sm">Avg. Booking</span>
                  <span className="font-bold text-white">
                    PKR {customer.stats.avgBookingValue.toLocaleString()}
                  </span>
                </div>
                <div className="border-t border-white/10 pt-4">
                  <div className="text-xs text-muted-foreground mb-2">Preferences</div>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full">
                      {customer.stats.preferredDay}s
                    </span>
                    <span className="text-xs bg-sky-500/20 text-sky-300 px-2 py-1 rounded-full">
                      {customer.stats.preferredTime}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Last Visit */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4">Last Activity</h3>
              <div className="text-center py-4">
                <CalendarDays className="w-10 h-10 text-primary mx-auto mb-2" />
                <div className="text-lg font-bold text-white">
                  {new Date(customer.stats.lastVisit).toLocaleDateString('en-US', { 
                    weekday: 'long',
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </div>
                <div className="text-xs text-muted-foreground">Last Visit</div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link href="/billing" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <CalendarDays className="w-4 h-4 mr-2 text-primary" />
                    Create Booking
                  </Button>
                </Link>
                <Button variant="outline" className="w-full justify-start">
                  <DollarSign className="w-4 h-4 mr-2 text-emerald-400" />
                  View Payments
                </Button>
                <Button variant="outline" className="w-full justify-start text-muted-foreground">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Mark Inactive
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
