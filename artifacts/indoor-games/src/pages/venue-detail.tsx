import { useState } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useGetVenue,
  useGetVenueAvailability,
  getGetVenueQueryKey,
  getGetVenueAvailabilityQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Card, Badge, Input } from "@/components/ui/primitives";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Star, Clock, CheckCircle2, ChevronRight, Image as ImageIcon, MessageSquare } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { format, addDays } from "date-fns";

type VenueReviewRow = {
  id: number;
  rating: number;
  comment: string | null;
  userName: string;
  createdAt: string;
};

async function fetchVenueReviews(venueId: number): Promise<{ reviews: VenueReviewRow[] }> {
  const res = await fetch(`/api/venues/${venueId}/reviews`);
  if (!res.ok) throw new Error("Failed to load reviews");
  return res.json();
}

export default function VenueDetail() {
  const [, params] = useRoute("/venues/:id");
  const venueId = parseInt(params?.id || "0");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { isAuthenticated, user } = useAuth();

  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");

  const { data: venue, isLoading: isVenueLoading } = useGetVenue(venueId);
  const { data: slots, isLoading: isSlotsLoading } = useGetVenueAvailability(
    venueId,
    { date: selectedDate },
    {
      query: {
        enabled: !!venueId && !!selectedDate,
        queryKey: getGetVenueAvailabilityQueryKey(venueId, { date: selectedDate }),
      },
    },
  );

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ["venue-reviews", venueId],
    queryFn: () => fetchVenueReviews(venueId),
    enabled: !!venueId,
  });

  const submitReview = useMutation({
    mutationFn: async (body: { rating: number; comment: string }) => {
      const res = await fetch(`/api/venues/${venueId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { message?: string }).message || "Could not save review");
      }
      return res.json();
    },
    onSuccess: () => {
      setReviewMsg("Thanks — your review was saved.");
      setReviewComment("");
      qc.invalidateQueries({ queryKey: ["venue-reviews", venueId] });
      qc.invalidateQueries({ queryKey: getGetVenueQueryKey(venueId) });
    },
    onError: (e: Error) => setReviewMsg(e.message),
  });

  if (isVenueLoading) return <div className="p-20 text-center text-xl font-bold animate-pulse">Loading venue...</div>;
  if (!venue) return <div className="p-20 text-center text-xl font-bold text-destructive">Venue not found</div>;

  const handleBook = () => {
    if (!selectedSlot || !selectedDate) return;
    const [start, end] = selectedSlot.split('|');
    setLocation(`/book/${venueId}?date=${selectedDate}&start=${start}&end=${end}`);
  };

  return (
    <div className="pb-24">
      {/* Hero Image Gallery */}
      <div className="h-[40vh] md:h-[60vh] bg-secondary relative flex overflow-x-auto snap-x snap-mandatory hide-scrollbar">
        {venue.images && venue.images.length > 0 ? (
          venue.images.map((img, i) => (
            <img key={i} src={img} alt={`${venue.name} - ${i}`} className="w-full sm:w-[80vw] h-full object-cover shrink-0 snap-center border-r border-background" />
          ))
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground flex-col gap-4">
            <ImageIcon className="w-16 h-16 opacity-50" />
            <span className="font-bold tracking-widest uppercase">No Images Provided</span>
          </div>
        )}
        <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-background to-transparent pointer-events-none" />
      </div>

      <div className="container mx-auto px-4 -mt-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-8">
            <div className="glass-panel p-8 rounded-3xl">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge variant="success" className="text-sm"><Star className="w-3 h-3 mr-1 fill-current" /> {venue.rating || "New"} ({venue.reviewCount} Reviews)</Badge>
                {venue.sports.map(s => <Badge key={s} variant="outline" className="border-white/20 bg-white/5">{s}</Badge>)}
              </div>
              <h1 className="text-4xl md:text-6xl font-black mb-4">{venue.name}</h1>
              <div className="flex items-center text-muted-foreground gap-2 text-lg font-medium mb-6">
                <MapPin className="w-5 h-5 text-primary" />
                {venue.city}, {venue.address}
              </div>
              <div className="prose prose-invert max-w-none text-muted-foreground/90">
                <p>{venue.description || "No description provided for this venue."}</p>
              </div>
            </div>

            <div className="glass-panel p-8 rounded-3xl">
              <h3 className="text-2xl font-black mb-6 flex items-center gap-3"><CheckCircle2 className="text-primary w-6 h-6"/> Amenities</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {venue.amenities.map(amenity => (
                  <div key={amenity} className="flex items-center gap-2 bg-white/5 p-3 rounded-xl border border-white/5 font-medium">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    {amenity}
                  </div>
                ))}
                {venue.amenities.length === 0 && <div className="text-muted-foreground col-span-full">No specific amenities listed.</div>}
              </div>
            </div>

            <div className="glass-panel p-8 rounded-3xl">
              <h3 className="text-2xl font-black mb-6 flex items-center gap-3">
                <MessageSquare className="text-primary w-6 h-6" /> Reviews
              </h3>
              {reviewsLoading && <p className="text-muted-foreground text-sm">Loading reviews…</p>}
              {!reviewsLoading && (!reviewsData?.reviews || reviewsData.reviews.length === 0) && (
                <p className="text-muted-foreground text-sm mb-6">No reviews yet. Be the first after you play here.</p>
              )}
              <ul className="space-y-4 mb-8">
                {reviewsData?.reviews?.map((r) => (
                  <li key={r.id} className="border border-white/10 rounded-2xl p-4 bg-white/[0.02]">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-white">{r.userName}</span>
                      <span className="flex items-center gap-0.5 text-primary text-sm font-black">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < r.rating ? "fill-current" : "text-muted-foreground/40 fill-none"}`}
                          />
                        ))}
                      </span>
                    </div>
                    {r.comment && <p className="text-muted-foreground text-sm leading-relaxed">{r.comment}</p>}
                    <p className="text-[11px] text-muted-foreground/60 mt-2 uppercase tracking-wider">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </li>
                ))}
              </ul>

              {isAuthenticated ? (
                <form
                  className="space-y-4 border-t border-white/10 pt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setReviewMsg("");
                    submitReview.mutate({ rating: reviewRating, comment: reviewComment.trim() });
                  }}
                >
                  <p className="text-sm text-muted-foreground">
                    Signed in as <span className="text-white font-bold">{user?.name}</span>. You can update your review anytime.
                  </p>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Rating
                    </label>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Comment
                    </label>
                    <Textarea
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="How was the court, staff, and facilities?"
                      rows={3}
                      className="bg-background border-border resize-none"
                    />
                  </div>
                  {reviewMsg && (
                    <p
                      className={`text-sm font-bold ${reviewMsg.startsWith("Thanks") ? "text-primary" : "text-destructive"}`}
                    >
                      {reviewMsg}
                    </p>
                  )}
                  <Button type="submit" disabled={submitReview.isPending}>
                    {submitReview.isPending ? "Saving…" : "Submit review"}
                  </Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">
                  <Link href="/auth" className="text-primary font-bold hover:underline">
                    Sign in
                  </Link>{" "}
                  to leave a rating and comment.
                </p>
              )}
            </div>
          </div>

          {/* Booking Panel */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 border-white/10 shadow-2xl shadow-primary/5">
              <div className="p-6 border-b border-white/5 bg-white/5">
                <div className="text-3xl font-black text-primary mb-1">{formatCurrency(venue.pricePerHour)}<span className="text-sm text-muted-foreground font-normal">/hr</span></div>
                <div className="flex items-center text-sm text-muted-foreground font-medium gap-2">
                  <Clock className="w-4 h-4" /> Open: {venue.openTime} - {venue.closeTime}
                </div>
              </div>
              
              <div className="p-6 space-y-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1 mb-2 block">Select Date</label>
                  <Input 
                    type="date" 
                    value={selectedDate}
                    min={format(new Date(), 'yyyy-MM-dd')}
                    max={format(addDays(new Date(), 30), 'yyyy-MM-dd')}
                    onChange={(e) => {setSelectedDate(e.target.value); setSelectedSlot(null);}}
                    className="w-full bg-background"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1 mb-3 flex justify-between">
                    <span>Available Slots</span>
                    {isSlotsLoading && <span className="text-primary animate-pulse">Checking...</span>}
                  </label>
                  
                  <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {!isSlotsLoading && slots?.map(slot => {
                      const slotKey = `${slot.startTime}|${slot.endTime}`;
                      const isSelected = selectedSlot === slotKey;
                      return (
                        <button
                          key={slotKey}
                          disabled={!slot.isAvailable}
                          onClick={() => setSelectedSlot(slotKey)}
                          className={`p-3 rounded-xl border-2 text-sm font-bold transition-all duration-200 ${
                            !slot.isAvailable 
                              ? 'bg-white/5 border-transparent text-muted-foreground/30 cursor-not-allowed'
                              : isSelected
                                ? 'bg-primary/20 border-primary text-primary shadow-[0_0_15px_rgba(0,255,102,0.2)]'
                                : 'bg-background border-white/10 text-foreground hover:border-primary/50'
                          }`}
                        >
                          {slot.startTime}
                        </button>
                      );
                    })}
                    {!isSlotsLoading && (!slots || slots.length === 0) && (
                      <div className="col-span-2 text-center py-8 text-muted-foreground text-sm font-bold uppercase tracking-widest bg-white/5 rounded-xl">No slots available</div>
                    )}
                  </div>
                </div>

                <Button 
                  size="lg" 
                  className="w-full text-lg h-14" 
                  disabled={!selectedSlot}
                  onClick={handleBook}
                >
                  Book Selected Slot <ChevronRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
