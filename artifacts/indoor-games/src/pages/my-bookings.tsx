import { useState } from "react";
import { useListBookings, useCancelBooking } from "@workspace/api-client-react";
import { Button, Card, Badge } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Calendar, Clock, QrCode, XCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import QRCode from "react-qr-code";
import { format } from "date-fns";

export default function MyBookings() {
  const { data: bookingsRes, isLoading, refetch } = useListBookings();
  const cancelMutation = useCancelBooking();
  
  const [qrData, setQrData] = useState<string | null>(null);

  if (isLoading) return <div className="p-20 text-center font-bold text-xl animate-pulse">Loading bookings...</div>;

  const handleCancel = async (id: number) => {
    if(confirm("Are you sure you want to cancel this booking?")) {
      await cancelMutation.mutateAsync({ bookingId: id, data: { reason: "User cancelled" }});
      refetch();
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'danger';
      case 'checked_in': return 'default';
      default: return 'outline';
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">My Bookings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bookingsRes?.bookings.map(booking => (
          <Card key={booking.id} className="border-white/10 p-1 group">
            <div className="bg-background rounded-xl p-6 h-full flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-bold mb-1">{booking.venueName}</h3>
                  <Badge variant={getStatusColor(booking.status)}>{booking.status.replace('_', ' ')}</Badge>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-primary">{formatCurrency(booking.totalAmount)}</div>
                  <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">{booking.paymentStatus}</div>
                </div>
              </div>

              <div className="space-y-3 mb-6 flex-1 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-3"><MapPin className="w-4 h-4 text-white/50" /> {booking.venueCity}, {booking.venueAddress}</div>
                <div className="flex items-center gap-3"><Calendar className="w-4 h-4 text-white/50" /> {format(new Date(booking.bookingDate), 'MMM d, yyyy')}</div>
                <div className="flex items-center gap-3"><Clock className="w-4 h-4 text-white/50" /> {booking.startTime} - {booking.endTime} ({booking.sport})</div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                {booking.status === 'confirmed' && booking.qrCode && (
                  <Button variant="default" className="flex-1" onClick={() => setQrData(booking.qrCode!)}>
                    <QrCode className="w-4 h-4 mr-2" /> Show QR
                  </Button>
                )}
                {(booking.status === 'pending' || booking.status === 'confirmed') && (
                  <Button variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleCancel(booking.id)} disabled={cancelMutation.isPending}>
                    <XCircle className="w-4 h-4 mr-2" /> Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
        {bookingsRes?.bookings.length === 0 && (
          <div className="col-span-full py-20 text-center glass-panel rounded-3xl">
            <div className="text-2xl font-bold mb-2">No bookings yet</div>
            <p className="text-muted-foreground">When you book a venue, it will appear here.</p>
          </div>
        )}
      </div>

      <Dialog open={!!qrData} onOpenChange={(open) => !open && setQrData(null)}>
        <DialogContent className="sm:max-w-md bg-card border-white/10 text-center p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-widest text-center mb-4">Check-In Pass</DialogTitle>
          </DialogHeader>
          <div className="bg-white p-6 rounded-2xl mx-auto inline-block shadow-[0_0_40px_rgba(0,255,102,0.3)]">
            {qrData && <QRCode value={qrData} size={200} />}
          </div>
          <p className="mt-6 text-sm text-muted-foreground font-medium">Show this code at the venue reception to check in.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
