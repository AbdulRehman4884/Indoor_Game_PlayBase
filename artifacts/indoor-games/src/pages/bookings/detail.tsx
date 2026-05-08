import { useMemo } from "react";
import { Link, useRoute } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { useGetBooking, getGetBookingQueryKey } from "@workspace/api-client-react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  DollarSign,
  CheckCircle,
  AlertCircle,
  CreditCard,
  QrCode,
} from "lucide-react";

const STATUS_STYLES: Record<
  string,
  { class: string; label: string }
> = {
  pending: { class: "bg-amber-500/20 text-amber-300 border-amber-500/40", label: "Pending" },
  confirmed: { class: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", label: "Confirmed" },
  checked_in: { class: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40", label: "Checked In" },
  completed: { class: "bg-gray-500/20 text-gray-300 border-gray-500/40", label: "Completed" },
  cancelled: { class: "bg-red-500/20 text-red-300 border-red-500/40", label: "Cancelled" },
};

const PAYMENT_STYLES: Record<string, { class: string; label: string }> = {
  unpaid: { class: "text-amber-400", label: "Unpaid" },
  partial: { class: "text-blue-400", label: "Partial" },
  paid: { class: "text-emerald-400", label: "Paid" },
  refunded: { class: "text-red-400", label: "Refunded" },
};

export default function BookingDetail() {
  const [, params] = useRoute("/bookings/:id");
  const { isAuthenticated } = useAuth();
  const bookingId = parseInt(params?.id || "0", 10);

  const { data, isLoading, isError } = useGetBooking(bookingId, {
    query: {
      queryKey: getGetBookingQueryKey(bookingId),
      enabled: Number.isFinite(bookingId) && bookingId > 0 && !!isAuthenticated,
    },
  });

  const statusStyle = useMemo(
    () => STATUS_STYLES[data?.status ?? "pending"] ?? STATUS_STYLES.pending,
    [data?.status],
  );
  const paymentStyle = useMemo(
    () => PAYMENT_STYLES[data?.paymentStatus ?? "unpaid"] ?? PAYMENT_STYLES.unpaid,
    [data?.paymentStatus],
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to view booking</h2>
          <Link href="/auth">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!Number.isFinite(bookingId) || bookingId <= 0) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          Invalid booking id.
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-muted-foreground">Loading booking…</div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Booking not found</h2>
          <Link href="/bookings">
            <Button variant="outline">Back</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/bookings">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="font-display font-black text-xl sm:text-2xl text-white">
                BOOKING #{data.id}
              </h1>
              <p className="text-muted-foreground text-sm">
                Created {new Date(data.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          {data.paymentStatus !== "paid" && (
            <Link href={`/payment/${data.id}`}>
              <Button>
                <CreditCard className="w-4 h-4 mr-2" />
                Pay
              </Button>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-white/10">
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <span className={`px-4 py-2 rounded-full border font-bold text-sm ${statusStyle.class}`}>
                    {statusStyle.label}
                  </span>
                  <span className={`px-4 py-2 rounded-full border font-bold text-sm ${paymentStyle.class} border-current/30 bg-current/10`}>
                    <span className="inline-flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      {paymentStyle.label}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Venue
                    </div>
                    <div className="font-bold text-white">{data.venueName}</div>
                    <div className="text-xs text-muted-foreground">{data.venueCity}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> Date
                    </div>
                    <div className="font-bold text-white">{data.bookingDate}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Time
                    </div>
                    <div className="font-bold text-white">
                      {data.startTime} - {data.endTime}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Duration</div>
                    <div className="font-bold text-white">{data.durationHours} hours</div>
                    {data.sport ? (
                      <div className="text-xs text-muted-foreground mt-1 capitalize">{data.sport}</div>
                    ) : null}
                  </div>
                </div>

                <div className="border-t border-white/10 mt-6 pt-4 flex items-center justify-between">
                  <div className="text-sm text-muted-foreground font-bold">Total</div>
                  <div className="text-xl font-black text-primary">
                    PKR {data.totalAmount.toLocaleString()}
                  </div>
                </div>

                {data.qrCode && (
                  <div className="mt-4 text-xs text-muted-foreground flex items-center gap-2">
                    <QrCode className="w-4 h-4" />
                    QR Code: <span className="font-mono">{data.qrCode}</span>
                  </div>
                )}

                {data.cancellationReason && (
                  <div className="mt-4 text-sm text-destructive font-bold">
                    <AlertCircle className="w-4 h-4 mr-2 inline" />
                    {data.cancellationReason}
                  </div>
                )}
                {data.checkInTime && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    Checked in at: {new Date(data.checkInTime).toLocaleString()}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-white/10">
              <CardContent className="p-6">
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Payment</div>
                <div className="mt-2 text-sm text-white font-bold">
                  {data.paymentStatus}
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  Pay via the payment screen if not fully paid.
                </div>
              </CardContent>
            </Card>

            {data.status === "confirmed" && (
              <Card className="border-white/10">
                <CardContent className="p-6">
                  <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    Next step
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-primary" />
                    <div className="text-sm font-bold text-white">Use check-in</div>
                  </div>
                  <div className="mt-4">
                    <Link href="/checkin">
                      <Button variant="outline" className="w-full">
                        Go to check-in
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
