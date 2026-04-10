import { Link } from "wouter";
import { Button } from "@/components/ui/primitives";
import { Building2, ArrowRight, Dumbbell } from "lucide-react";

/** Landing for venue owners — same accounts as players, but register/login as venue manager. */
export default function OwnerLandingPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-16">
      <div className="max-w-lg text-center space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/20 text-primary mx-auto">
          <Building2 className="w-8 h-8" />
        </div>
        <h1 className="font-display font-black text-3xl md:text-4xl text-white">
          Venue owner portal
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Manage your venues, availability, and bookings. Each owner has a separate account and only sees their own
          venues. System administrators are separate; players use the main app to book while you use the venue
          dashboard after signing in.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link href="/auth?portal=venue">
            <Button size="lg" className="w-full sm:w-auto gap-2">
              Sign in or register <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/">
            <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
              <Dumbbell className="w-4 h-4" /> Player app
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
