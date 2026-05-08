import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListBookings, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import {
  CalendarDays,
  Search,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Eye,
  CreditCard,
  MapPin,
} from "lucide-react";

const STATUS_STYLES: Record<string, { icon: typeof CheckCircle; class: string }> = {
  confirmed: { icon: CheckCircle, class: "status-confirmed" },
  checked_in: { icon: Clock, class: "status-checked-in" },
  pending: { icon: AlertCircle, class: "status-pending" },
  cancelled: { icon: XCircle, class: "status-cancelled" },
  completed: { icon: CheckCircle, class: "status-completed" },
};

const PAYMENT_STYLES: Record<string, string> = {
  paid: "text-emerald-400",
  unpaid: "text-amber-400",
  partial: "text-blue-400",
  refunded: "text-red-400",
};

export default function BookingsPage() {
  const { isAuthenticated, isPlayer, isVenueManager } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const listParams = useMemo(
    () => (statusFilter ? { status: statusFilter, page: 1 } : { page: 1 }),
    [statusFilter],
  );

  const { data, isLoading, isError } = useListBookings(listParams, {
    query: {
      queryKey: getListBookingsQueryKey(listParams),
      enabled: isAuthenticated,
    },
  });

  const rows = data?.bookings ?? [];

  const filtered = rows.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (q && !b.venueName.toLowerCase().includes(q) && !b.venueCity.toLowerCase().includes(q)) return false;
    if (dateFilter && b.bookingDate !== dateFilter) return false;
    return true;
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold mb-2 text-white">Log in to see your bookings</h2>
          <p className="text-muted-foreground text-sm mb-6">
            Book a venue from Find venues, then pay and track status here.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/auth?returnUrl=%2Fbookings">
              <Button>Login</Button>
            </Link>
            <Link href="/venues">
              <Button variant="outline">Find venues</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-white">
                {isPlayer ? "MY BOOKINGS" : "BOOKINGS"}
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                {isPlayer
                  ? "Data from your account on the server."
                  : "Bookings tied to your user account. For all venue customers use Venue Portal → Bookings."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isPlayer && (
                <Link href="/venues">
                  <Button variant="outline" size="sm">
                    <MapPin className="w-4 h-4 sm:mr-2" />
                    <span className="hidden sm:inline">Find venues</span>
                  </Button>
                </Link>
              )}
              {!isPlayer && (
                <>
                  <Link href="/bookings/calendar">
                    <Button variant="outline" size="sm">
                      <CalendarDays className="w-4 h-4 sm:mr-2" />
                      <span className="hidden sm:inline">Calendar</span>
                    </Button>
                  </Link>
                  <Link href="/billing">
                    <Button size="sm">
                      <Plus className="w-4 h-4 sm:mr-2" />
                      <span className="hidden sm:inline">Desk booking</span>
                    </Button>
                  </Link>
                </>
              )}
              {isVenueManager && (
                <Link href="/venue-manager/bookings">
                  <Button variant="outline" size="sm">
                    Venue bookings
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
            <div className="relative sm:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search venue or city…"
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
              <option value="">All status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked in</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-card border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {isLoading && (
          <div className="text-muted-foreground text-sm animate-pulse py-12 text-center">Loading bookings…</div>
        )}
        {isError && (
          <p className="text-destructive font-bold text-center py-12">Could not load bookings.</p>
        )}

        {!isLoading && !isError && filtered.length === 0 && (
          <div className="padel-card p-12 text-center">
            <CalendarDays className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">No bookings match your filters.</p>
            {isPlayer && (
              <Link href="/venues">
                <Button>Browse venues</Button>
              </Link>
            )}
          </div>
        )}

        <div className="space-y-3">
          {!isLoading &&
            !isError &&
            filtered.map((booking) => {
              const statusStyle = STATUS_STYLES[booking.status] ?? STATUS_STYLES.pending;
              const StatusIcon = statusStyle.icon;
              return (
                <div key={booking.id} className="padel-card p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                      <div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Venue</div>
                        <div className="font-bold text-white text-sm">{booking.venueName}</div>
                        <div className="text-xs text-muted-foreground">{booking.venueCity}</div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Sport & time</div>
                        <div className="text-sm font-medium text-white capitalize">{booking.sport}</div>
                        <div className="text-xs text-muted-foreground">
                          {booking.startTime} – {booking.endTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Date</div>
                        <div className="font-bold text-white text-sm flex items-center gap-1">
                          <CalendarDays className="w-3 h-3 text-primary" />
                          {booking.bookingDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Amount</div>
                        <div className="font-black text-primary text-sm">PKR {booking.totalAmount.toLocaleString()}</div>
                        <div className={`text-xs font-bold capitalize ${PAYMENT_STYLES[booking.paymentStatus] || ""}`}>
                          {booking.paymentStatus}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center gap-2 sm:gap-3 shrink-0">
                      <span
                        className={`text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 rounded-full border capitalize flex items-center gap-1 ${statusStyle.class}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {booking.status.replace("_", " ")}
                      </span>
                      <div className="flex gap-2">
                        <Link href={`/bookings/${booking.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        {booking.paymentStatus !== "paid" && (
                          <Link href={`/payment/${booking.id}`}>
                            <Button size="sm" variant="outline">
                              <CreditCard className="w-4 h-4" />
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {!isLoading && !isError && data && data.totalPages > 1 && (
          <p className="text-center text-muted-foreground text-sm mt-6">
            Page {data.page} of {data.totalPages} (use API pagination later).
          </p>
        )}
      </div>
    </div>
  );
}
