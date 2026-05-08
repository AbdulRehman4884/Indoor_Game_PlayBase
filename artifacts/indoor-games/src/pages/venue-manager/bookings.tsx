import { useState } from "react";
import { Link } from "wouter";
import { useGetVenueManagerBookings, useGetMyVenues } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { ArrowLeft, Calendar, MapPin, Clock, DollarSign } from "lucide-react";

const STATUS_COLOR: Record<string, string> = {
  pending: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
  confirmed: "text-green-400 bg-green-400/10 border-green-400/20",
  cancelled: "text-red-400 bg-red-400/10 border-red-400/20",
  checked_in: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  completed: "text-gray-400 bg-gray-400/10 border-gray-400/20",
};

const PAYMENT_COLOR: Record<string, string> = {
  unpaid: "text-yellow-400",
  paid: "text-green-400",
  refunded: "text-red-400",
};

export default function VenueManagerBookingsPage() {
  const { isVenueManager } = useAuth();
  const [statusFilter, setStatusFilter] = useState("");
  const [venueFilter, setVenueFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetVenueManagerBookings({
    status: statusFilter || undefined,
    venueId: venueFilter ? parseInt(venueFilter) : undefined,
    page,
  });
  const { data: venues } = useGetMyVenues();
  const bookings = data?.bookings || [];

  if (!isVenueManager) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Access denied</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-10">
      <div className="container mx-auto px-4">
        <Link href="/venue-manager" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex flex-col gap-4 mb-6 sm:mb-8">
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white">ALL BOOKINGS</h1>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3">
            <select
              value={venueFilter}
              onChange={e => { setVenueFilter(e.target.value); setPage(1); }}
              className="bg-card border border-border rounded-xl px-3 sm:px-4 py-2 text-white text-sm focus:outline-none focus:border-primary w-full sm:w-auto"
            >
              <option value="">All Venues</option>
              {(venues || []).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-card border border-border rounded-xl px-3 sm:px-4 py-2 text-white text-sm focus:outline-none focus:border-primary w-full sm:w-auto"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked In</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => <div key={i} className="h-24 bg-card rounded-2xl animate-pulse" />)}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-2xl">
            <Calendar className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-muted-foreground">No bookings found</p>
          </div>
        ) : (
          <>
            <div className="space-y-4 mb-8">
              {bookings.map(booking => (
                <div key={booking.id} className="bg-card border border-border rounded-2xl p-4 sm:p-5 flex flex-col gap-3 sm:gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-white text-sm">{booking.venueName}</div>
                      <div className="text-xs text-muted-foreground">{booking.venueCity}</div>
                    </div>
                    <span className={`text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border capitalize ${STATUS_COLOR[booking.status] || ""}`}>
                      {booking.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Date & Time</div>
                      <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-primary" /> {booking.bookingDate}
                      </div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">{booking.startTime} – {booking.endTime}</div>
                    </div>
                    <div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Sport</div>
                      <div className="font-bold text-white text-xs sm:text-sm capitalize">{booking.sport}</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">{booking.durationHours}hr</div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex sm:flex-col justify-between sm:justify-start">
                      <div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mb-1">Amount</div>
                        <div className="font-black text-primary text-sm">PKR {booking.totalAmount.toLocaleString()}</div>
                      </div>
                      <div className={`text-xs font-bold ${PAYMENT_COLOR[booking.paymentStatus] || ""} sm:mt-1`}>
                        {booking.paymentStatus}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>Previous</Button>
                <span className="text-muted-foreground text-sm">Page {page} of {data.totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === data.totalPages}>Next</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
