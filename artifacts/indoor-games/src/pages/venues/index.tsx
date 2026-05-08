import { useState } from "react";
import { Link } from "wouter";
import {
  useListVenues,
  getListVenuesQueryKey,
  type ListVenuesParams,
} from "@workspace/api-client-react";
import { Button, Input } from "@/components/ui/primitives";
import { MapPin, Search, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export default function VenuesBrowsePage() {
  const [sport, setSport] = useState("");
  const [city, setCity] = useState("");
  const [search, setSearch] = useState("");

  const params: ListVenuesParams = {
    ...(sport.trim() ? { sport: sport.trim().toLowerCase() } : {}),
    ...(city.trim() ? { city: city.trim() } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    page: 1,
    limit: 24,
  };

  const { data, isLoading, isError } = useListVenues(params, {
    query: { queryKey: getListVenuesQueryKey(params) },
  });

  const venues = data?.venues ?? [];

  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mb-8">
          <h1 className="font-display font-black text-3xl sm:text-4xl text-white mb-2">Find a venue</h1>
          <p className="text-muted-foreground">
            Live list from the server — pick a venue, check free hours, then book (login required to confirm).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-10"
              placeholder="Search name or area…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Input
            className="sm:w-40"
            placeholder="Sport (e.g. padel)"
            value={sport}
            onChange={(e) => setSport(e.target.value)}
          />
          <Input className="sm:w-40" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <Button type="button" variant="outline" onClick={() => { setSport(""); setCity(""); setSearch(""); }}>
            Clear
          </Button>
        </div>

        {isLoading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        )}

        {isError && (
          <p className="text-destructive font-bold">Could not load venues. Is the API running?</p>
        )}

        {!isLoading && !isError && venues.length === 0 && (
          <div className="text-center py-16 rounded-2xl border border-border bg-card">
            <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground font-bold">No venues match your filters.</p>
            <p className="text-sm text-muted-foreground mt-2">Ask a venue manager to publish active venues.</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {venues.map((v, i) => (
            <motion.div
              key={v.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link href={`/venues/${v.id}`} className="block group">
                <div className="rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/40 transition-colors h-full flex flex-col">
                  <div className="h-36 bg-gradient-to-br from-primary/25 to-card relative">
                    {v.imageUrl ? (
                      <img src={v.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4">
                      <h2 className="font-black text-lg text-white group-hover:text-primary transition-colors">{v.name}</h2>
                      <p className="text-sm text-white/80 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {v.city}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{v.address}</p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {(v.sports ?? []).slice(0, 4).map((s) => (
                        <span key={s} className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-primary/15 text-primary">
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="text-primary font-black text-sm">PKR {v.pricePerHour.toLocaleString()}/hr</span>
                      <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 group-hover:text-primary">
                        Book <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
