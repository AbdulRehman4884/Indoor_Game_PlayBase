import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useListVenues, useListSports } from "@workspace/api-client-react";
import { Button, Input, Select, Card, CardContent } from "@/components/ui/primitives";
import { MapPin, Search, Star, Filter } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function VenuesSearch() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  
  const [city, setCity] = useState(params.get('city') || "");
  const [sport, setSport] = useState(params.get('sport') || "");
  const [date, setDate] = useState(params.get('date') || "");
  const [query, setQuery] = useState(params.get('search') || "");

  const { data: sports } = useListSports();
  const { data: venuesRes, isLoading } = useListVenues({ 
    city: city || undefined, 
    sport: sport || undefined, 
    date: date || undefined,
    search: query || undefined,
    limit: 20 
  });

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6">
        <div>
          <h1 className="text-4xl font-black mb-2">Explore Venues</h1>
          <p className="text-muted-foreground text-lg">Find and book the perfect spot for your next match.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="sticky top-24 border-white/5">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center gap-2 text-xl font-bold uppercase tracking-widest border-b border-border pb-4">
                <Filter className="w-5 h-5 text-primary" /> Filters
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Search Name</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9 h-10 text-sm" placeholder="Venue name..." value={query} onChange={e => setQuery(e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">City</label>
                <Input className="h-10 text-sm" placeholder="e.g. Lahore" value={city} onChange={e => setCity(e.target.value)} />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Sport</label>
                <Select className="h-10 text-sm" value={sport} onChange={e => setSport(e.target.value)}>
                  <option value="">All Sports</option>
                  {sports?.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Date</label>
                <Input type="date" className="h-10 text-sm" value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1,2,3,4].map(i => <div key={i} className="h-80 glass-card rounded-2xl animate-pulse" />)}
            </div>
          ) : venuesRes?.venues.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center glass-panel rounded-3xl">
              <Search className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-2xl font-bold mb-2">No venues found</h3>
              <p className="text-muted-foreground">Try adjusting your filters or search criteria.</p>
              <Button variant="outline" className="mt-6" onClick={() => {setCity(""); setSport(""); setDate(""); setQuery("");}}>Clear Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {venuesRes?.venues.map(venue => (
                <Link key={venue.id} href={`/venues/${venue.id}`}>
                  <Card className="h-full group cursor-pointer border-white/5 hover:border-primary/50 transition-all">
                    <div className="relative h-48 overflow-hidden bg-secondary">
                      {venue.images?.[0] && (
                        <img src={venue.images[0]} alt={venue.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      )}
                      <div className="absolute top-3 right-3 bg-background/90 backdrop-blur-md px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 border border-white/10">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        {venue.rating || "New"}
                      </div>
                    </div>
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-xl font-bold truncate pr-2">{venue.name}</h3>
                        <div className="text-primary font-bold whitespace-nowrap">
                          {formatCurrency(venue.pricePerHour)}<span className="text-xs text-muted-foreground font-normal">/hr</span>
                        </div>
                      </div>
                      <div className="flex items-center text-muted-foreground gap-1.5 mb-4 text-sm">
                        <MapPin className="w-3.5 h-3.5" />
                        <span className="truncate">{venue.city}, {venue.address}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {venue.sports.slice(0,3).map(s => (
                          <span key={s} className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-[10px] font-bold uppercase tracking-wider">{s}</span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
