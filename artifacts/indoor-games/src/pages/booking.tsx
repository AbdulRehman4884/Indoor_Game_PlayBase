import { useState } from "react";
import { useRoute, useLocation, useSearch } from "wouter";
import { useGetVenue, useCreateBooking } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, Select } from "@/components/ui/primitives";
import { Calendar, MapPin, Clock, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

export default function BookingFlow() {
  const [, params] = useRoute("/book/:id");
  const venueId = parseInt(params?.id || "0");
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const date = searchParams.get('date');
  const start = searchParams.get('start');
  const end = searchParams.get('end');
  
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  
  const [sport, setSport] = useState("");
  const [error, setError] = useState("");

  const { data: venue } = useGetVenue(venueId);
  const createMutation = useCreateBooking();

  if (!isAuthenticated) {
    setLocation("/auth");
    return null;
  }

  if (!venue || !date || !start || !end) return <div className="p-20 text-center font-bold">Invalid booking parameters.</div>;

  // Simple duration calc assuming HH:MM formats in same day
  const startHour = parseInt(start.split(':')[0]);
  const endHour = parseInt(end.split(':')[0]);
  const duration = (endHour < startHour ? endHour + 24 : endHour) - startHour || 1;
  const totalAmount = venue.pricePerHour * duration;

  const handleConfirm = async () => {
    if (!sport) {
      setError("Please select a sport");
      return;
    }
    try {
      const res = await createMutation.mutateAsync({
        data: { venueId, sport, bookingDate: date, startTime: start, endTime: end }
      });
      setLocation(`/payment/${res.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create booking");
    }
  };

  return (
    <div className="container max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">Review Booking</h1>

      <div className="grid gap-8">
        <Card className="border-white/10 p-1 md:p-2">
          <div className="bg-background rounded-xl p-6 border border-white/5">
            <h2 className="text-2xl font-bold mb-6">{venue.name}</h2>
            
            <div className="space-y-4 mb-8 text-lg font-medium text-muted-foreground">
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-primary" /> {venue.city}, {venue.address}
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-primary" /> {format(new Date(date), 'EEEE, MMMM d, yyyy')}
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-primary" /> {start} to {end} ({duration} hr)
              </div>
            </div>

            <div className="space-y-2 mb-8">
              <label className="text-sm font-bold text-foreground uppercase tracking-wider">Select Sport to Play</label>
              <Select value={sport} onChange={e => {setSport(e.target.value); setError("");}} className="h-14 text-lg">
                <option value="">-- Choose Sport --</option>
                {venue.sports.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
              {error && <div className="text-sm text-destructive font-bold mt-1">{error}</div>}
            </div>

            <div className="border-t border-white/10 pt-6">
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">Total Amount</div>
                  <div className="text-4xl font-black text-primary">{formatCurrency(totalAmount)}</div>
                </div>
                <Button size="lg" className="h-14 px-8 text-lg" onClick={handleConfirm} disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Processing..." : "Proceed to Payment"} <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
