import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "@/components/layout";

// Pages - Phase 1 Padel Club ERP
import Home from "@/pages/home";
import AuthPage from "@/pages/auth";
import InvitePage from "@/pages/invite";
import Dashboard from "@/pages/dashboard";
import BookingsPage from "@/pages/bookings/index";
import BookingCalendar from "@/pages/bookings/calendar";
import BookingDetail from "@/pages/bookings/detail";
import CustomersPage from "@/pages/customers/index";
import CustomerDetail from "@/pages/customers/detail";
import BillingPage from "@/pages/billing/index";
import FinancePage from "@/pages/finance/index";
import FinanceHeads from "@/pages/finance/heads";
import Payment from "@/pages/payment";
import SplitPayPage from "@/pages/split-pay";
import CheckIn from "@/pages/check-in";
import Profile from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminVenuesPage from "@/pages/admin/venues";
import VenueManagerDashboard from "@/pages/venue-manager/index";
import VenueManagerBookings from "@/pages/venue-manager/bookings";
import VenueManagerVenues from "@/pages/venue-manager/venues";
import VenueManagerUsers from "@/pages/venue-manager/users";
import CafeDashboard from "@/pages/cafe/index";
import CafeItemsPage from "@/pages/cafe/items";
import CafePurchasesPage from "@/pages/cafe/purchases";
import CafeFinancePage from "@/pages/cafe/finance";
import VenuesBrowsePage from "@/pages/venues/index";
import VenueDetailPage from "@/pages/venues/detail";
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
        {/* Public */}
        <Route path="/" component={Home} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/invite" component={InvitePage} />
        <Route path="/venues" component={VenuesBrowsePage} />
        <Route path="/venues/:id" component={VenueDetailPage} />
        
        {/* Dashboard */}
        <Route path="/dashboard" component={Dashboard} />
        
        {/* Bookings */}
        <Route path="/bookings" component={BookingsPage} />
        <Route path="/bookings/calendar" component={BookingCalendar} />
        <Route path="/bookings/:id" component={BookingDetail} />
        
        {/* Customers */}
        <Route path="/customers" component={CustomersPage} />
        <Route path="/customers/:id" component={CustomerDetail} />
        
        {/* Billing & Payments */}
        <Route path="/billing" component={BillingPage} />
        <Route path="/payment/:id" component={Payment} />
        <Route path="/split-pay" component={SplitPayPage} />
        
        {/* Finance */}
        <Route path="/finance" component={FinancePage} />
        <Route path="/finance/heads" component={FinanceHeads} />
        
        {/* Operations */}
        <Route path="/checkin" component={CheckIn} />
        
        {/* User */}
        <Route path="/profile" component={Profile} />
        <Route path="/settings" component={SettingsPage} />

        {/* Admin */}
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/venues" component={AdminVenuesPage} />

        {/* Venue Manager */}
        <Route path="/venue-manager" component={VenueManagerDashboard} />
        <Route path="/venue-manager/bookings" component={VenueManagerBookings} />
        <Route path="/venue-manager/venues" component={VenueManagerVenues} />
        <Route path="/venue-manager/users" component={VenueManagerUsers} />

        {/* Cafe Owner */}
        <Route path="/cafe" component={CafeDashboard} />
        <Route path="/cafe/items" component={CafeItemsPage} />
        <Route path="/cafe/purchases" component={CafePurchasesPage} />
        <Route path="/cafe/finance" component={CafeFinancePage} />
        
        {/* Fallback */}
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
