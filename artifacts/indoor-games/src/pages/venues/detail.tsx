import { useMemo, useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import {
  useGetVenue,
  getGetVenueQueryKey,
  useGetVenueAvailability,
  getGetVenueAvailabilityQueryKey,
  useCreateBooking,
  type GetVenueAvailabilityParams,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input } from "@/components/ui/primitives";
import { ArrowLeft, Calendar, MapPin, Layers } from "lucide-react";

function defaultSport(venue: { sports?: string[] } | undefined): string {
  const s = venue?.sports?.[0];
  return typeof s === "string" && s ? s : "padel";
}

function todayLocalISODate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function VenueDetailPage() {
  const { id } = useParams();
  const venueId = parseInt(id ?? "0", 10);
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const [bookingDate, setBookingDate] = useState(todayLocalISODate());
  const [sport, setSport] = useState("");
  const [msg, setMsg] = useState("");
  const [booking, setBooking] = useState(false);

  const { data: venue, isLoading, isError } = useGetVenue(venueId, {
    query: { queryKey: getGetVenueQueryKey(venueId), enabled: Number.isFinite(venueId) && venueId > 0 },
  });

  const availParams: GetVenueAvailabilityParams = useMemo(
    () => ({ date: bookingDate }),
    [bookingDate],
  );

  const { data: slots, isLoading: slotsLoading } = useGetVenueAvailability(venueId, availParams, {
    query: {
      queryKey: getGetVenueAvailabilityQueryKey(venueId, availParams),
      enabled: Number.isFinite(venueId) && venueId > 0 && !!bookingDate,
    },
  });

  const createMutation = useCreateBooking();

  const effectiveSport = sport || defaultSport(venue);

  const authHref = `/auth?returnUrl=${encodeURIComponent(`/venues/${venueId}`)}`;

  const handleBookSlot = async (startTime: string, endTime: string) => {
    setMsg("");
    if (!isAuthenticated) {
      setLocation(authHref);
      return;
    }
    if (!venue) return;
    setBooking(true);
    try {
      const b = await createMutation.mutateAsync({
        data: {
          venueId,
          sport: effectiveSport,
          bookingDate,
          startTime,
          endTime,
        },
      });
      setLocation(`/payment/${b.id}`);
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : "Booking failed";
      setMsg(m);
    } finally {
      setBooking(false);
    }
  };

  if (!Number.isFinite(venueId) || venueId <= 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">
        Invalid venue.
        <div className="mt-4">
          <Link href="/venues">
            <Button variant="outline">Back to venues</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 animate-pulse text-muted-foreground">Loading venue…</div>
    );
  }

  if (isError || !venue) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-destructive font-bold mb-4">Venue not found.</p>
        <Link href="/venues">
          <Button variant="outline">Back to venues</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        <Link href="/venues" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white mb-6 text-sm font-bold">
          <ArrowLeft className="w-4 h-4" /> All venues
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 mb-8">
          <h1 className="font-display font-black text-3xl text-white mb-2">{venue.name}</h1>
          <p className="text-muted-foreground flex items-center gap-2 text-sm mb-1">
            <MapPin className="w-4 h-4" /> {venue.city} — {venue.address}
          </p>
          <p className="text-primary font-black mt-3">PKR {venue.pricePerHour.toLocaleString()} / hour</p>
          {(venue.courts?.length ?? 0) > 0 && (
            <div className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
              <Layers className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-white">Courts / areas: </span>
                {venue.courts!.map((c) => `${c.name} (${c.sports.join(", ")})`).join(" · ")}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-4">
            Booking uses venue hourly slots from the server. One active booking blocks that hour for this venue.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-black text-lg text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" /> Pick date & slot
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <label className="text-xs font-bold text-muted-foreground uppercase block mb-1">Date</label>
              <Input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} />
            </div>
            <div className="flex-1">
              <label className="text-xs font-bold text-muted-foreground uppercase block mb-1">Sport</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={sport || defaultSport(venue)}
                onChange={(e) => setSport(e.target.value)}
              >
                {(venue.sports?.length ? venue.sports : ["padel"]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isAuthenticated && (
            <p className="text-sm text-amber-400/90 mb-4 font-bold">
              You’ll be asked to log in when you choose a free slot.
            </p>
          )}

          {msg && <p className="text-sm text-destructive font-bold mb-4">{msg}</p>}

          {slotsLoading && <p className="text-muted-foreground text-sm">Loading availability…</p>}

          {!slotsLoading && slots && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {slots.map((slot) => (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.isAvailable || booking || createMutation.isPending}
                  onClick={() => handleBookSlot(slot.startTime, slot.endTime)}
                  className={`rounded-xl border px-3 py-3 text-left text-sm font-bold transition-colors ${
                    slot.isAvailable
                      ? "border-primary/40 bg-primary/10 text-white hover:bg-primary/20"
                      : "border-border bg-white/5 text-muted-foreground cursor-not-allowed opacity-60"
                  }`}
                >
                  <div>{slot.startTime} – {slot.endTime}</div>
                  <div className="text-xs font-normal text-muted-foreground mt-1">
                    {slot.isAvailable ? `PKR ${slot.price}` : "Booked"}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
