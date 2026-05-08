import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { homeForUser } from "@/lib/home-for-user";
import { Button } from "@/components/ui/primitives";
import { CalendarDays, ArrowRight, MapPin, ShieldCheck, CreditCard } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      setLocation(homeForUser(user));
    }
  }, [isAuthenticated, user, setLocation]);

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center px-4 overflow-hidden padel-gradient">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" />
        </div>

        <div className="container max-w-5xl mx-auto relative z-10 flex flex-col items-center text-center py-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground mx-auto mb-8">
              <span className="text-4xl font-black">P</span>
            </div>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black mb-6 tracking-tighter leading-none">
              Find venues.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-sky-200 to-white">
                Book instantly.
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 font-medium">
              Browse real venues, check availability, and book your slot in minutes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/venues">
                <Button size="lg" className="h-14 px-8 text-lg w-full sm:w-auto">
                  <MapPin className="w-5 h-5 mr-2" />
                  Find venues & book
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link href="/auth">
                <Button variant="outline" size="lg" className="h-14 px-8 text-lg w-full sm:w-auto">
                  Login / Register
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-28">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-black mb-4">Everything You Need</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              A clean player experience focused on booking.
            </p>
            <div className="w-20 h-1.5 bg-primary mt-6 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: MapPin, title: "Browse venues", desc: "See real venues from the server with city & sport filters.", color: "text-primary", bg: "bg-primary/10" },
              { icon: CalendarDays, title: "Check availability", desc: "Pick a date and see free hours before you book.", color: "text-blue-400", bg: "bg-blue-400/10" },
              { icon: CreditCard, title: "Pay & confirm", desc: "Complete payment to confirm your booking.", color: "text-amber-400", bg: "bg-amber-400/10" },
              { icon: ShieldCheck, title: "My bookings", desc: "Track your booking status and details from your account.", color: "text-amber-400", bg: "bg-amber-400/10" },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="padel-card p-6"
              >
                <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="font-bold text-white text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 padel-gradient border-y border-white/5">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-black mb-4">Ready to Get Started?</h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Login to book a slot and manage your bookings.
          </p>
          <Link href="/auth">
            <Button size="lg" className="h-14 px-10 text-lg">
              Login Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
