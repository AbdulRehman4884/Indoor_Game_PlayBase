import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import {
  useListVenues,
  useListSports,
  useListClubs,
  useListTournaments,
  useListCommunityMessages,
} from "@workspace/api-client-react";
import { Button, Input, Select, Card, CardContent } from "@/components/ui/primitives";
import { MapPin, Calendar, Search, Star, Clock, Users, Trophy, MessageSquare, Radio } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/utils";

export default function Home() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [city, setCity] = useState("");
  const [sport, setSport] = useState("");
  const [date, setDate] = useState("");

  const { data: sports } = useListSports();
  const { data: venuesRes, isLoading } = useListVenues({ limit: 6 });
  const { data: clubsRes } = useListClubs({ page: 1 });
  const { data: tournamentsRes } = useListTournaments({ page: 1 });
  const { data: liveTournamentsRes } = useListTournaments({ status: "in_progress", page: 1 });
  const { data: communityRes } = useListCommunityMessages({ page: 1 });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.append('city', city);
    if (sport) params.append('sport', sport);
    if (date) params.append('date', date);
    setLocation(`/venues?${params.toString()}`);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center justify-center pt-20 pb-32 px-4 overflow-hidden">
        {/* Background Image & Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Hero Background" 
            className="w-full h-full object-cover object-center opacity-40 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-background/50" />
        </div>

        <div className="container max-w-6xl mx-auto relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black mb-6 tracking-tighter leading-none">
              {t("hero.title")} <br className="hidden md:block"/> 
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">
                PLAY HARDER.
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-12 font-medium">
              {t("hero.subtitle")}
            </p>
          </motion.div>

          {/* Search Box */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="w-full max-w-4xl glass-panel p-3 md:p-4 rounded-3xl"
          >
            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
                <Input 
                  placeholder="City (e.g. Lahore)" 
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="pl-12 bg-white/5 border-white/10 h-14 text-lg rounded-2xl focus-visible:bg-white/10"
                />
              </div>
              <div className="flex-1 relative">
                <Select 
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  className="bg-white/5 border-white/10 h-14 text-lg rounded-2xl focus-visible:bg-white/10"
                >
                  <option value="" className="bg-card">All Sports</option>
                  {sports?.map(s => (
                    <option key={s.id} value={s.name} className="bg-card">{s.icon} {s.name}</option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5 pointer-events-none" />
                <Input 
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="pl-12 bg-white/5 border-white/10 h-14 text-lg rounded-2xl focus-visible:bg-white/10"
                />
              </div>
              <Button type="submit" size="lg" className="h-14 md:w-auto w-full text-lg">
                <Search className="w-5 h-5 mr-2" />
                {t("hero.search_btn")}
              </Button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Featured Venues */}
      <section className="py-24 relative">
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/pattern.png)`, backgroundSize: 'cover' }} />
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-4xl font-black">{t("home.featured")}</h2>
              <div className="w-20 h-1.5 bg-primary mt-4 rounded-full" />
            </div>
            <Link href="/venues">
              <Button variant="outline">View All Venues</Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1,2,3].map(i => (
                <div key={i} className="h-[400px] glass-card rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {venuesRes?.venues.map((venue, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  key={venue.id}
                >
                  <Link href={`/venues/${venue.id}`}>
                    <Card className="h-full group cursor-pointer border-transparent hover:border-primary/50">
                      <div className="relative h-64 overflow-hidden">
                        {venue.images?.[0] ? (
                          <img src={venue.images[0]} alt={venue.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        ) : (
                          <div className="w-full h-full bg-secondary flex items-center justify-center">
                            <span className="text-muted-foreground font-bold uppercase tracking-widest">No Image</span>
                          </div>
                        )}
                        <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-md px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1 border border-white/10">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          {venue.rating || "New"}
                        </div>
                        <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-card to-transparent" />
                      </div>
                      <CardContent className="p-6 relative">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-2xl font-bold truncate pr-4">{venue.name}</h3>
                          <div className="text-primary font-bold text-xl whitespace-nowrap">
                            {formatCurrency(venue.pricePerHour)}
                            <span className="text-sm text-muted-foreground font-normal">/hr</span>
                          </div>
                        </div>
                        <div className="flex items-center text-muted-foreground gap-2 mb-4 text-sm font-medium">
                          <MapPin className="w-4 h-4" />
                          {venue.city}, {venue.address}
                        </div>
                        <div className="flex flex-wrap gap-2 mb-6">
                          {venue.sports.slice(0,3).map(s => (
                            <span key={s} className="px-2 py-1 bg-white/5 rounded-md text-xs font-bold uppercase tracking-wider">{s}</span>
                          ))}
                          {venue.sports.length > 3 && <span className="px-2 py-1 text-xs text-muted-foreground">+{venue.sports.length - 3} more</span>}
                        </div>
                        <Button className="w-full bg-white/5 hover:bg-primary hover:text-primary-foreground border-0">
                          {t("venue.book_now")}
                        </Button>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sports Categories */}
      <section className="py-24 bg-secondary border-y border-white/5">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">{t("home.categories")}</h2>
            <p className="text-muted-foreground text-lg">Find the perfect court for your favorite game.</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {sports?.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href={`/venues?sport=${s.name}`}>
                  <div className="bg-card hover:bg-white/5 border border-white/5 hover:border-primary/30 p-8 rounded-3xl flex flex-col items-center justify-center gap-4 transition-all duration-300 group hover:-translate-y-2 cursor-pointer">
                    <div className="text-5xl group-hover:scale-110 transition-transform duration-300 filter drop-shadow-[0_0_10px_rgba(0,255,102,0.3)]">
                      {s.icon}
                    </div>
                    <span className="font-bold text-lg uppercase tracking-wider">{s.name}</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Clubs, tournaments, live, community */}
      <section className="py-24 border-t border-white/5">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <h2 className="text-4xl font-black mb-3">{t("home.discover_title")}</h2>
            <p className="text-muted-foreground text-lg">{t("home.discover_subtitle")}</p>
            <div className="w-20 h-1.5 bg-primary mt-6 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            <Link href="/venues" className="group">
              <div className="h-full bg-card border border-white/10 hover:border-primary/40 rounded-2xl p-6 flex flex-col transition-all hover:-translate-y-1">
                <MapPin className="w-10 h-10 text-primary mb-4" />
                <h3 className="font-black text-lg text-white mb-2">{t("home.card_venues_title")}</h3>
                <p className="text-sm text-muted-foreground flex-1 mb-4">{t("home.card_venues_desc")}</p>
                <span className="text-primary text-sm font-bold">{t("home.open")} →</span>
              </div>
            </Link>

            <Link href="/clubs" className="group">
              <div className="h-full bg-card border border-white/10 hover:border-primary/40 rounded-2xl p-6 flex flex-col transition-all hover:-translate-y-1">
                <Users className="w-10 h-10 text-primary mb-4" />
                <h3 className="font-black text-lg text-white mb-2">{t("home.card_clubs_title")}</h3>
                <p className="text-sm text-muted-foreground flex-1 mb-4">{t("home.card_clubs_desc")}</p>
                <span className="text-muted-foreground text-xs font-bold mb-1">
                  {clubsRes?.total ?? 0} clubs
                </span>
                <span className="text-primary text-sm font-bold">{t("home.open")} →</span>
              </div>
            </Link>

            <Link href="/tournaments" className="group">
              <div className="h-full bg-card border border-white/10 hover:border-primary/40 rounded-2xl p-6 flex flex-col transition-all hover:-translate-y-1">
                <Trophy className="w-10 h-10 text-primary mb-4" />
                <h3 className="font-black text-lg text-white mb-2">{t("home.card_tournaments_title")}</h3>
                <p className="text-sm text-muted-foreground flex-1 mb-4">{t("home.card_tournaments_desc")}</p>
                <span className="text-muted-foreground text-xs font-bold mb-1">
                  {tournamentsRes?.total ?? 0} listed
                </span>
                <span className="text-primary text-sm font-bold">{t("home.open")} →</span>
              </div>
            </Link>

            <Link href="/tournaments?status=in_progress" className="group">
              <div className="h-full bg-card border border-amber-500/30 hover:border-amber-400/60 rounded-2xl p-6 flex flex-col transition-all hover:-translate-y-1">
                <Radio className="w-10 h-10 text-amber-400 mb-4" />
                <h3 className="font-black text-lg text-white mb-2">{t("home.card_live_title")}</h3>
                <p className="text-sm text-muted-foreground flex-1 mb-4">{t("home.card_live_desc")}</p>
                <span className="text-amber-400/90 text-xs font-bold mb-1">
                  {liveTournamentsRes?.total ?? 0} live
                </span>
                <span className="text-primary text-sm font-bold">{t("home.open")} →</span>
              </div>
            </Link>

            <Link href="/community" className="group sm:col-span-2 lg:col-span-1 xl:col-span-1">
              <div className="h-full bg-card border border-white/10 hover:border-primary/40 rounded-2xl p-6 flex flex-col transition-all hover:-translate-y-1">
                <MessageSquare className="w-10 h-10 text-primary mb-4" />
                <h3 className="font-black text-lg text-white mb-2">{t("home.card_community_title")}</h3>
                <p className="text-sm text-muted-foreground flex-1 mb-4">{t("home.card_community_desc")}</p>
                <span className="text-muted-foreground text-xs font-bold mb-1">
                  {communityRes?.total ?? 0} messages
                </span>
                <span className="text-primary text-sm font-bold">{t("home.open")} →</span>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
