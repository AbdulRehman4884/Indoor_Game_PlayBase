import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "@/components/layout";

// Pages
import Home from "@/pages/home";
import AuthPage from "@/pages/auth";
import VenuesSearch from "@/pages/venues";
import VenueDetail from "@/pages/venue-detail";
import BookingFlow from "@/pages/booking";
import Payment from "@/pages/payment";
import SplitPayPage from "@/pages/split-pay";
import MyBookings from "@/pages/my-bookings";
import CheckIn from "@/pages/check-in";
import Profile from "@/pages/profile";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminVenues from "@/pages/admin/venues";
import ClubsPage from "@/pages/clubs/index";
import CreateClubPage from "@/pages/clubs/create";
import ClubDetailPage from "@/pages/clubs/detail";
import TournamentsPage from "@/pages/tournaments/index";
import CreateTournamentPage from "@/pages/tournaments/create";
import TournamentDetailPage from "@/pages/tournaments/detail";
import CommunityPage from "@/pages/community";
import VenueManagerDashboard from "@/pages/venue-manager/index";
import VenueManagerBookingsPage from "@/pages/venue-manager/bookings";
import VenueManagerVenuesPage from "@/pages/venue-manager/venues";
import OwnerLandingPage from "@/pages/owner";
import NotFound from "@/pages/not-found";

// Global fetch interceptor to inject JWT Auth Token.
// Must merge with `new Headers()` — spreading a Headers instance drops Content-Type and breaks JSON bodies.
const originalFetch = window.fetch;
window.fetch = async (input, init) => {
  const token = localStorage.getItem("auth_token");
  if (token && typeof input === "string" && input.startsWith("/api")) {
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${token}`);
    init = { ...init, headers };
  }
  return originalFetch(input, init);
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/owner" component={OwnerLandingPage} />
        <Route path="/venues" component={VenuesSearch} />
        <Route path="/venues/:id" component={VenueDetail} />
        <Route path="/book/:id" component={BookingFlow} />
        <Route path="/payment/:id" component={Payment} />
        <Route path="/split-pay" component={SplitPayPage} />
        <Route path="/bookings" component={MyBookings} />
        <Route path="/checkin" component={CheckIn} />
        <Route path="/profile" component={Profile} />
        <Route path="/clubs" component={ClubsPage} />
        <Route path="/clubs/create" component={CreateClubPage} />
        <Route path="/clubs/:id" component={ClubDetailPage} />
        <Route path="/tournaments" component={TournamentsPage} />
        <Route path="/tournaments/create" component={CreateTournamentPage} />
        <Route path="/tournaments/:id" component={TournamentDetailPage} />
        <Route path="/community" component={CommunityPage} />
        <Route path="/venue-manager" component={VenueManagerDashboard} />
        <Route path="/venue-manager/bookings" component={VenueManagerBookingsPage} />
        <Route path="/venue-manager/venues" component={VenueManagerVenuesPage} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/venues" component={AdminVenues} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
