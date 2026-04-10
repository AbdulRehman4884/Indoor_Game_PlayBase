import { useGetVenueManagerStats } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/primitives";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { motion } from "framer-motion";
import { Building2, Calendar, DollarSign, TrendingUp, Plus, ClipboardList, AlertCircle, CheckCircle, Clock, Trophy } from "lucide-react";

const STATUS_COLOR: Record<string, string> = {
  pending: "text-yellow-400 bg-yellow-400/10",
  confirmed: "text-green-400 bg-green-400/10",
  cancelled: "text-red-400 bg-red-400/10",
  checked_in: "text-blue-400 bg-blue-400/10",
  completed: "text-gray-400 bg-gray-400/10",
};

export default function VenueManagerDashboard() {
  const { user, isVenueManager } = useAuth();
  const { data: stats, isLoading } = useGetVenueManagerStats();

  if (!isVenueManager) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Building2 className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Venue Manager Portal</h2>
          <p className="text-muted-foreground mb-4">You need venue manager access to view this page</p>
          <Link href="/"><Button>Go Home</Button></Link>
        </div>
      </div>
    );
  }

  const statCards = [
    { label: "My Venues", value: stats?.totalVenues || 0, icon: Building2, color: "text-blue-400", bg: "bg-blue-400/10" },
    { label: "Total Bookings", value: stats?.totalBookings || 0, icon: Calendar, color: "text-green-400", bg: "bg-green-400/10" },
    { label: "Total Revenue", value: `PKR ${(stats?.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, color: "text-primary", bg: "bg-primary/10" },
    { label: "Today's Bookings", value: stats?.todayBookings || 0, icon: TrendingUp, color: "text-yellow-400", bg: "bg-yellow-400/10" },
    { label: "Pending", value: stats?.pendingBookings || 0, icon: AlertCircle, color: "text-orange-400", bg: "bg-orange-400/10" },
    { label: "Confirmed", value: stats?.confirmedBookings || 0, icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-400/10" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-b from-card to-background border-b border-white/5 py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <p className="text-muted-foreground text-sm mb-1">Venue Manager Portal</p>
              <h1 className="font-display font-black text-4xl text-white">
                VENUE <span className="text-primary">DASHBOARD</span>
              </h1>
              <p className="text-muted-foreground mt-1">Welcome back, {user?.name}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/tournaments/create">
                <Button variant="outline"><Trophy className="w-4 h-4 mr-2" /> New tournament</Button>
              </Link>
              <Link href="/tournaments/create?kind=league">
                <Button variant="outline"><Trophy className="w-4 h-4 mr-2" /> New league</Button>
              </Link>
              <Link href="/venue-manager/bookings">
                <Button variant="outline"><ClipboardList className="w-4 h-4 mr-2" /> Bookings</Button>
              </Link>
              <Link href="/venue-manager/venues">
                <Button><Plus className="w-4 h-4 mr-2" /> Manage Venues</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-card border border-border rounded-2xl p-5 text-center"
            >
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mx-auto mb-3`}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <div className={`text-xl font-black ${i === 2 ? "text-lg" : ""} text-white`}>{isLoading ? "—" : card.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{card.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Revenue Chart */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="font-display font-black text-xl text-white mb-6">MONTHLY REVENUE</h2>
            {stats?.revenueByMonth && stats.revenueByMonth.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={stats.revenueByMonth}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "white" }}
                    formatter={(v: number) => [`PKR ${v.toLocaleString()}`, "Revenue"]}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#revenueGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                No revenue data yet
              </div>
            )}
          </div>

          {/* Recent Bookings */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-black text-xl text-white">RECENT BOOKINGS</h2>
              <Link href="/venue-manager/bookings">
                <Button size="sm" variant="outline">View All</Button>
              </Link>
            </div>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-background rounded-xl animate-pulse" />)}
              </div>
            ) : !stats?.recentBookings?.length ? (
              <div className="text-center py-8">
                <Calendar className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-muted-foreground text-sm">No bookings yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.recentBookings.map(booking => (
                  <div key={booking.id} className="flex items-center gap-3 p-3 bg-background rounded-xl">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white text-sm truncate">{booking.venueName}</div>
                      <div className="text-xs text-muted-foreground">
                        {booking.bookingDate} · {booking.startTime}–{booking.endTime} · {booking.sport}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs font-bold px-2 py-1 rounded-full capitalize ${STATUS_COLOR[booking.status] || ""}`}>
                        {booking.status.replace("_", " ")}
                      </div>
                      <div className="text-xs text-primary font-bold mt-1">PKR {booking.totalAmount.toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
