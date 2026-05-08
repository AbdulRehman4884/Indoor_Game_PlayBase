import { useGetAdminStats, useListAllBookings } from "@workspace/api-client-react";
import { Card, CardContent, CardTitle, Badge } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";
import { Activity, CreditCard, CalendarDays, Users } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats();
  const { data: bookings } = useListAllBookings({ page: 1 });

  if (isLoading) return <div className="p-8 text-center animate-pulse">Loading dashboard...</div>;
  if (!stats) return null;

  const statCards = [
    { title: "Total Revenue", value: formatCurrency(stats.totalRevenue), icon: CreditCard, color: "text-primary" },
    { title: "Total Bookings", value: stats.totalBookings, icon: CalendarDays, color: "text-blue-500" },
    { title: "Active Venues", value: stats.totalVenues, icon: Activity, color: "text-sky-500" },
    { title: "Total Users", value: stats.totalUsers, icon: Users, color: "text-yellow-500" },
  ];

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <h1 className="text-3xl font-black">Admin Dashboard</h1>
      
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {statCards.map((s, i) => (
          <Card key={i} className="border-white/5 stat-card p-0">
            <CardContent className="p-4 sm:p-6 flex items-center justify-between">
              <div>
                <p className="text-[10px] sm:text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">{s.title}</p>
                <h3 className="text-xl sm:text-3xl font-black">{s.value}</h3>
              </div>
              <div className={`p-2 sm:p-4 rounded-xl sm:rounded-2xl bg-white/5 ${s.color}`}>
                <s.icon className="w-5 h-5 sm:w-8 sm:h-8" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-white/5">
          <div className="p-6 border-b border-white/5">
            <CardTitle>Revenue Overview</CardTitle>
          </div>
          <CardContent className="p-6 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="month" stroke="#888" tick={{fill: '#888'}} />
                <YAxis stroke="#888" tick={{fill: '#888'}} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px'}} />
                <Bar dataKey="revenue" fill="hsl(154, 100%, 48%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-white/5">
          <div className="p-6 border-b border-white/5">
            <CardTitle>Recent Bookings</CardTitle>
          </div>
          <div className="p-4 space-y-4">
            {bookings?.bookings.slice(0, 5).map(b => (
              <div key={b.id} className="p-4 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center">
                <div>
                  <div className="font-bold">{b.venueName}</div>
                  <div className="text-xs text-muted-foreground">{b.bookingDate} • {b.startTime}</div>
                </div>
                <Badge variant={b.status === 'confirmed' ? 'success' : 'default'} className="text-[10px]">{b.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
