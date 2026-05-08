import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { 
  CalendarDays, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Clock,
  Plus,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  XCircle
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";

const MOCK_STATS = {
  todayBookings: 12,
  todayRevenue: 48000,
  pendingPayments: 15500,
  totalCustomers: 234,
  courtUtilization: 78,
};

const MOCK_REVENUE_DATA = [
  { day: "Mon", revenue: 42000 },
  { day: "Tue", revenue: 38000 },
  { day: "Wed", revenue: 55000 },
  { day: "Thu", revenue: 48000 },
  { day: "Fri", revenue: 72000 },
  { day: "Sat", revenue: 85000 },
  { day: "Sun", revenue: 68000 },
];

const MOCK_COURT_DATA = [
  { court: "Court 1", bookings: 8, hours: 12 },
  { court: "Court 2", bookings: 6, hours: 9 },
  { court: "Court 3", bookings: 5, hours: 7.5 },
];

const MOCK_RECENT_BOOKINGS = [
  { id: 1, customer: "Ahmed Khan", court: "Court 1", time: "10:00 - 11:30", status: "confirmed", amount: 4000 },
  { id: 2, customer: "Sara Ali", court: "Court 2", time: "11:00 - 12:00", status: "checked_in", amount: 2500 },
  { id: 3, customer: "Usman Malik", court: "Court 3", time: "14:00 - 15:30", status: "pending", amount: 4000 },
  { id: 4, customer: "Fatima Noor", court: "Court 1", time: "16:00 - 17:00", status: "confirmed", amount: 2500 },
  { id: 5, customer: "Ali Raza", court: "Court 2", time: "18:00 - 19:30", status: "pending", amount: 4000 },
];

const STATUS_STYLES: Record<string, { icon: typeof CheckCircle; class: string }> = {
  confirmed: { icon: CheckCircle, class: "status-confirmed" },
  checked_in: { icon: Clock, class: "status-checked-in" },
  pending: { icon: AlertCircle, class: "status-pending" },
  cancelled: { icon: XCircle, class: "status-cancelled" },
};

export default function Dashboard() {
  const { user, isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month">("today");

  useEffect(() => {
    if (isAuthenticated) {
      if (isPlayer) setLocation("/venues");
      else if (isCafeOwner) setLocation("/cafe");
    }
  }, [isAuthenticated, isPlayer, isCafeOwner, setLocation]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access the dashboard</h2>
          <Link href="/auth">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isPlayer || isCafeOwner) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground text-sm">
        Redirecting…
      </div>
    );
  }

  const statCards = [
    { 
      label: "Today's Bookings", 
      value: MOCK_STATS.todayBookings, 
      icon: CalendarDays, 
      color: "text-blue-400", 
      bg: "bg-blue-400/10",
      change: "+3 from yesterday"
    },
    { 
      label: "Today's Revenue", 
      value: `PKR ${MOCK_STATS.todayRevenue.toLocaleString()}`, 
      icon: DollarSign, 
      color: "text-primary", 
      bg: "bg-primary/10",
      change: "+12% vs avg"
    },
    { 
      label: "Pending Payments", 
      value: `PKR ${MOCK_STATS.pendingPayments.toLocaleString()}`, 
      icon: AlertCircle, 
      color: "text-amber-400", 
      bg: "bg-amber-400/10",
      change: "5 bookings"
    },
    { 
      label: "Total Customers", 
      value: MOCK_STATS.totalCustomers, 
      icon: Users, 
      color: "text-sky-400", 
      bg: "bg-sky-400/10",
      change: "+8 this week"
    },
    { 
      label: "Court Utilization", 
      value: `${MOCK_STATS.courtUtilization}%`, 
      icon: TrendingUp, 
      color: "text-emerald-400", 
      bg: "bg-emerald-400/10",
      change: "Today"
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="padel-gradient border-b border-white/5 py-6 sm:py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-muted-foreground text-sm mb-1">Welcome back,</p>
              <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
                {user?.name || "Manager"}
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="flex gap-2 sm:gap-3">
              <Link href="/bookings/calendar">
                <Button variant="outline" size="sm" className="sm:size-default">
                  <CalendarDays className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">View Calendar</span>
                </Button>
              </Link>
              <Link href="/billing">
                <Button size="sm" className="sm:size-default">
                  <Plus className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">New Booking</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 sm:py-10">
        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-8">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="stat-card"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                  <card.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${card.color}`} />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-black text-white mb-1">{card.value}</div>
              <div className="text-[10px] sm:text-xs text-muted-foreground">{card.label}</div>
              <div className="text-[10px] text-primary/70 mt-1">{card.change}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 padel-card p-4 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-black text-lg sm:text-xl text-white">WEEKLY REVENUE</h2>
              <div className="flex gap-1 bg-background rounded-lg p-1">
                {(["today", "week", "month"] as const).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-2 sm:px-3 py-1 rounded-md text-xs font-bold capitalize transition-all ${
                      timeRange === range ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-white"
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={MOCK_REVENUE_DATA}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "white" }}
                  formatter={(v: number) => [`PKR ${v.toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#revenueGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Court Utilization */}
          <div className="padel-card p-4 sm:p-6">
            <h2 className="font-display font-black text-lg sm:text-xl text-white mb-6">COURT USAGE TODAY</h2>
            <div className="space-y-4">
              {MOCK_COURT_DATA.map((court, i) => (
                <div key={court.court} className={`p-4 rounded-xl border court-${i + 1}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm">{court.court}</span>
                    <span className="text-xs text-muted-foreground">{court.hours} hrs</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-background rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-current rounded-full transition-all"
                        style={{ width: `${(court.hours / 14) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold">{court.bookings} bookings</span>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/bookings/calendar" className="block mt-4">
              <Button variant="outline" className="w-full">
                View Full Calendar <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="mt-6 sm:mt-8 padel-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-black text-lg sm:text-xl text-white">TODAY'S BOOKINGS</h2>
            <Link href="/bookings">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </div>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-xs font-bold text-muted-foreground uppercase tracking-wider py-3 px-4">Customer</th>
                  <th className="text-left text-xs font-bold text-muted-foreground uppercase tracking-wider py-3 px-4">Court</th>
                  <th className="text-left text-xs font-bold text-muted-foreground uppercase tracking-wider py-3 px-4">Time</th>
                  <th className="text-left text-xs font-bold text-muted-foreground uppercase tracking-wider py-3 px-4">Status</th>
                  <th className="text-right text-xs font-bold text-muted-foreground uppercase tracking-wider py-3 px-4">Amount</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_RECENT_BOOKINGS.map((booking) => {
                  const statusStyle = STATUS_STYLES[booking.status];
                  const StatusIcon = statusStyle?.icon || AlertCircle;
                  return (
                    <tr key={booking.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-white text-sm">{booking.customer}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-sm font-medium court-${booking.court.split(' ')[1]} px-2 py-1 rounded-md border`}>
                          {booking.court}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-muted-foreground">{booking.time}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full border capitalize flex items-center gap-1 w-fit ${statusStyle?.class || ''}`}>
                          <StatusIcon className="w-3 h-3" />
                          {booking.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-black text-primary text-sm">PKR {booking.amount.toLocaleString()}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Link href="/billing" className="block">
            <div className="padel-card p-4 sm:p-6 text-center hover:border-primary/50 transition-all cursor-pointer">
              <Plus className="w-8 h-8 text-primary mx-auto mb-3" />
              <span className="font-bold text-sm">New Booking</span>
            </div>
          </Link>
          <Link href="/customers" className="block">
            <div className="padel-card p-4 sm:p-6 text-center hover:border-primary/50 transition-all cursor-pointer">
              <Users className="w-8 h-8 text-sky-400 mx-auto mb-3" />
              <span className="font-bold text-sm">Add Customer</span>
            </div>
          </Link>
          <Link href="/finance" className="block">
            <div className="padel-card p-4 sm:p-6 text-center hover:border-primary/50 transition-all cursor-pointer">
              <DollarSign className="w-8 h-8 text-emerald-400 mx-auto mb-3" />
              <span className="font-bold text-sm">Record Payment</span>
            </div>
          </Link>
          <Link href="/bookings/calendar" className="block">
            <div className="padel-card p-4 sm:p-6 text-center hover:border-primary/50 transition-all cursor-pointer">
              <CalendarDays className="w-8 h-8 text-blue-400 mx-auto mb-3" />
              <span className="font-bold text-sm">View Calendar</span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
