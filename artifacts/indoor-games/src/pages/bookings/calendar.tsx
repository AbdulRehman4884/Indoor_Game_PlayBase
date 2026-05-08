import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus,
  ArrowLeft,
  Clock,
  User
} from "lucide-react";

const COURTS = ["Court 1", "Court 2", "Court 3"];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 8 AM to 10 PM

const MOCK_CALENDAR_BOOKINGS = [
  { id: 1, court: "Court 1", start: 10, duration: 1.5, customer: "Ahmed Khan", status: "confirmed" },
  { id: 2, court: "Court 2", start: 11, duration: 1, customer: "Sara Ali", status: "checked_in" },
  { id: 3, court: "Court 3", start: 14, duration: 1.5, customer: "Usman Malik", status: "pending" },
  { id: 4, court: "Court 1", start: 16, duration: 1, customer: "Fatima Noor", status: "confirmed" },
  { id: 5, court: "Court 2", start: 18, duration: 1.5, customer: "Ali Raza", status: "pending" },
  { id: 6, court: "Court 1", start: 19, duration: 2, customer: "Hamza Iqbal", status: "reserved" },
  { id: 7, court: "Court 3", start: 9, duration: 1.5, customer: "Zara Ahmed", status: "confirmed" },
  { id: 8, court: "Court 2", start: 15, duration: 1, customer: "Omar Farooq", status: "completed" },
];

const STATUS_COLORS: Record<string, string> = {
  confirmed: "bg-emerald-500/30 border-emerald-500/50 text-emerald-300",
  checked_in: "bg-cyan-500/30 border-cyan-500/50 text-cyan-300",
  pending: "bg-amber-500/30 border-amber-500/50 text-amber-300",
  reserved: "bg-blue-500/30 border-blue-500/50 text-blue-300",
  completed: "bg-gray-500/30 border-gray-500/50 text-gray-300",
  cancelled: "bg-red-500/30 border-red-500/50 text-red-300",
};

const COURT_COLORS: Record<string, string> = {
  "Court 1": "border-l-cyan-500",
  "Court 2": "border-l-sky-500",
  "Court 3": "border-l-amber-500",
};

export default function BookingCalendar() {
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedDate, setSelectedDate] = useState(new Date());

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access calendar</h2>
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

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  };

  const navigateDate = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const getBookingsForCourt = (court: string) => {
    return MOCK_CALENDAR_BOOKINGS.filter(b => b.court === court);
  };

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Link href="/bookings">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">COURT CALENDAR</h1>
              <p className="text-muted-foreground text-sm mt-1">View and manage court bookings</p>
            </div>
          </div>
          <Link href="/billing">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Booking
            </Button>
          </Link>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center justify-between mb-6 padel-card p-3 sm:p-4">
          <Button variant="outline" size="sm" onClick={() => navigateDate(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="text-center">
            <h2 className="font-bold text-white text-sm sm:text-lg">{formatDate(selectedDate)}</h2>
            <button 
              onClick={() => setSelectedDate(new Date())}
              className="text-xs text-primary hover:underline"
            >
              Go to Today
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigateDate(1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Calendar Grid */}
        <div className="padel-card overflow-hidden">
          {/* Desktop View */}
          <div className="hidden md:block overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header Row */}
              <div className="grid grid-cols-[80px_1fr_1fr_1fr] border-b border-white/10">
                <div className="p-3 bg-background/50">
                  <Clock className="w-4 h-4 text-muted-foreground mx-auto" />
                </div>
                {COURTS.map((court, i) => (
                  <div key={court} className={`p-3 text-center border-l border-white/10 court-${i + 1} bg-opacity-10`}>
                    <span className="font-bold text-sm">{court}</span>
                  </div>
                ))}
              </div>

              {/* Time Slots */}
              <div className="relative">
                {HOURS.map((hour) => (
                  <div key={hour} className="grid grid-cols-[80px_1fr_1fr_1fr] border-b border-white/5 h-16">
                    <div className="p-2 text-xs text-muted-foreground text-right pr-4 bg-background/30">
                      {hour > 12 ? `${hour - 12} PM` : hour === 12 ? '12 PM' : `${hour} AM`}
                    </div>
                    {COURTS.map((court) => (
                      <div key={`${hour}-${court}`} className="border-l border-white/5 relative">
                        {/* Bookings will be absolutely positioned */}
                      </div>
                    ))}
                  </div>
                ))}

                {/* Overlay Bookings */}
                {COURTS.map((court, courtIndex) => (
                  getBookingsForCourt(court).map((booking) => {
                    const top = (booking.start - 8) * 64; // 64px per hour
                    const height = booking.duration * 64;
                    const left = 80 + (courtIndex * ((100 - 10) / 3)) + '%';
                    const width = `calc(${(100 - 10) / 3}% - 8px)`;

                    return (
                      <Link key={booking.id} href={`/bookings/${booking.id}`}>
                        <div
                          className={`absolute mx-1 rounded-lg p-2 cursor-pointer transition-all hover:scale-[1.02] border-l-4 ${STATUS_COLORS[booking.status]} ${COURT_COLORS[court]}`}
                          style={{
                            top: `${top}px`,
                            height: `${height - 4}px`,
                            left: `calc(80px + ${courtIndex * 33.33}%)`,
                            width: `calc(33.33% - 8px)`,
                          }}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <User className="w-3 h-3" />
                            <span className="font-bold text-xs truncate">{booking.customer}</span>
                          </div>
                          <div className="text-[10px] opacity-80">
                            {booking.start > 12 ? `${booking.start - 12}` : booking.start}:00 - {
                              (booking.start + booking.duration) > 12 
                                ? `${(booking.start + booking.duration) - 12}` 
                                : (booking.start + booking.duration)
                            }:{booking.duration % 1 === 0.5 ? '30' : '00'}
                          </div>
                          <div className="text-[10px] capitalize opacity-80">{booking.status}</div>
                        </div>
                      </Link>
                    );
                  })
                ))}
              </div>
            </div>
          </div>

          {/* Mobile View - Stacked Courts */}
          <div className="md:hidden">
            {COURTS.map((court, courtIndex) => (
              <div key={court} className="border-b border-white/10 last:border-b-0">
                <div className={`p-3 court-${courtIndex + 1} bg-opacity-20 border-l-4 ${COURT_COLORS[court]}`}>
                  <span className="font-bold text-sm">{court}</span>
                </div>
                <div className="p-3 space-y-2">
                  {getBookingsForCourt(court).length === 0 ? (
                    <div className="text-center text-muted-foreground text-sm py-4">
                      No bookings
                    </div>
                  ) : (
                    getBookingsForCourt(court).map((booking) => (
                      <Link key={booking.id} href={`/bookings/${booking.id}`}>
                        <div className={`p-3 rounded-lg border-l-4 ${STATUS_COLORS[booking.status]} ${COURT_COLORS[court]}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm">{booking.customer}</span>
                            <span className="text-xs capitalize opacity-80">{booking.status}</span>
                          </div>
                          <div className="text-xs opacity-80">
                            {booking.start > 12 ? `${booking.start - 12}` : booking.start}:00 - {
                              (booking.start + booking.duration) > 12 
                                ? `${(booking.start + booking.duration) - 12}` 
                                : (booking.start + booking.duration)
                            }:{booking.duration % 1 === 0.5 ? '30' : '00'} ({booking.duration}hr)
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          {Object.entries(STATUS_COLORS).map(([status, colorClass]) => (
            <div key={status} className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${colorClass}`}>
              {status.replace("_", " ")}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
