import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetVenue, useGetVenueAvailability } from "@workspace/api-client-react";
import { Button, Card, Badge, Input } from "@/components/ui/primitives";
import { MapPin, Star, Clock, CheckCircle2, ChevronRight, Image as ImageIcon } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { format, addDays } from "date-fns";

export default function VenueDetail() {
  const [, params] = useRoute("/venues/:id");
  const venueId = parseInt(params?.id || "0");
  const [, setLocation] = useLocation();

  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const { data: venue, isLoading: isVenueLoading } = useGetVenue(venueId);
  const { data: slots, isLoading: isSlotsLoading } = useGetVenueAvailability(venueId, { date: selectedDate }, {
    query: { enabled: !!venueId && !!selectedDate }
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
