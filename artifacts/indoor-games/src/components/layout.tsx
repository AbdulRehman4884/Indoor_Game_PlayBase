import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "./ui/primitives";
import { User as UserIcon, LogOut, Menu, Globe, LayoutDashboard, X, CalendarDays, Users, Receipt, Wallet, Settings, DollarSign, Building2, MapPin } from "lucide-react";
import { homeForUser } from "@/lib/home-for-user";
import { motion, AnimatePresence } from "framer-motion";
import { NotificationBell } from "@/components/notification-bell";

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang, setLang, dir } = useTranslation();
  const { isAuthenticated, user, logout, isAdmin, isVenueManager, isCafeOwner, isPlayer } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [dir, lang]);

  const toggleLang = () => setLang(lang === 'en' ? 'ur' : 'en');

  const browseVenues = { href: "/venues", label: "Find venues", icon: MapPin };

  const navLinks = !isAuthenticated
    ? [
        { href: "/", label: t("nav.home") },
        browseVenues,
      ]
    : isCafeOwner
      ? [
          { href: "/cafe", label: "Cafe", icon: LayoutDashboard },
          { href: "/cafe/items", label: "Items", icon: Receipt },
          { href: "/cafe/purchases", label: "Purchases", icon: Wallet },
        ]
      : isPlayer
        ? [
            browseVenues,
            { href: "/bookings", label: "My bookings", icon: CalendarDays },
          ]
        : [
            { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
            { href: "/bookings", label: "Bookings", icon: CalendarDays },
            { href: "/customers", label: "Customers", icon: Users },
            { href: "/billing", label: "Billing", icon: Receipt },
            { href: "/finance", label: "Finance", icon: Wallet },
          ];

  const managerLinks =
    isCafeOwner || isPlayer
      ? []
      : isAdmin
        ? [{ href: "/settings", label: "Settings", icon: Settings }]
        : isVenueManager
          ? [
              { href: "/venue-manager", label: "Venue Portal", icon: Building2 },
              { href: "/venue-manager/users", label: "Cafe Invites", icon: Users },
            ]
          : [];

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <Link
            href={isAuthenticated && user ? homeForUser(user) : "/"}
            className="flex items-center gap-2 sm:gap-3 group shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground transform group-hover:scale-110 transition-all">
              <span className="text-lg sm:text-xl font-black">P</span>
            </div>
            <span className="font-display font-black text-xl sm:text-2xl tracking-tighter text-white">
              PADEL<span className="text-primary">CLUB</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = (link as any).icon;
              const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-bold uppercase tracking-wider transition-all hover:text-primary px-3 py-2 rounded-lg flex items-center gap-2 ${isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-white/5'}`}
                >
                  {Icon && <Icon className="w-4 h-4" />}
                  {link.label}
                </Link>
              );
            })}
            {managerLinks.map((link) => {
              const Icon = (link as any).icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-bold uppercase tracking-wider transition-all hover:text-primary px-3 py-2 rounded-lg flex items-center gap-2 border ${location.startsWith(link.href) ? 'text-primary border-primary/30 bg-primary/10' : 'text-muted-foreground border-border hover:border-primary/30'}`}
                >
                  {Icon && <Icon className="w-4 h-4" />}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">
            <Button variant="ghost" size="icon" onClick={toggleLang} title="Toggle Language">
              <Globe className="w-5 h-5" />
            </Button>

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <NotificationBell />
                <Link href="/profile" className="flex items-center gap-2 text-sm font-bold hover:text-primary transition-colors">
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center border border-border">
                    {user?.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full rounded-full object-cover" alt="" /> : <UserIcon className="w-4 h-4" />}
                  </div>
                  <span className="max-w-[100px] truncate">{user?.name}</span>
                </Link>
                <Button variant="ghost" size="icon" onClick={logout}>
                  <LogOut className="w-5 h-5 text-destructive" />
                </Button>
              </div>
            ) : (
              <Link href="/auth">
                <Button>{t("nav.login")}</Button>
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden overflow-hidden border-t border-white/5 bg-card/95 backdrop-blur-xl"
            >
              <div className="flex flex-col p-4 gap-1">
                {[...navLinks, ...managerLinks].map((link) => {
                  const Icon = (link as any).icon;
                  const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-sm font-bold p-3 rounded-xl flex items-center gap-3 transition-colors ${isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-white/5'}`}
                    >
                      {Icon && <Icon className="w-5 h-5" />}
                      {link.label}
                    </Link>
                  );
                })}
                <div className="h-px bg-white/10 my-2" />
                <div className="flex items-center justify-between p-3">
                  <span className="font-bold text-muted-foreground text-sm">Language</span>
                  <Button variant="outline" size="sm" onClick={toggleLang}>
                    {lang === "en" ? "اردو" : "English"}
                  </Button>
                </div>
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="font-bold text-muted-foreground text-sm">Notifications</span>
                      <NotificationBell />
                    </div>
                    <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 p-3 font-bold text-white rounded-xl hover:bg-white/5 text-sm">
                      <UserIcon className="w-5 h-5 text-primary" /> {t("nav.profile")}
                    </Link>
                    <Button variant="danger" className="w-full justify-start mt-2" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                      <LogOut className="w-5 h-5 mr-2" /> {t("nav.logout")}
                    </Button>
                  </>
                ) : (
                  <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full mt-2">Login / Register</Button>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative z-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-card py-8 sm:py-12 mt-auto relative z-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-6">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <span className="text-lg sm:text-xl font-black">P</span>
            </div>
            <span className="font-display font-black text-xl sm:text-2xl tracking-tighter text-white">
              PADEL<span className="text-primary">CLUB</span>
            </span>
          </div>
          <p className="text-muted-foreground text-center mb-4 sm:mb-6 max-w-md mx-auto text-sm">
            Complete ERP system for padel club management - bookings, billing, finance, and operations.
          </p>
          <div className="text-xs sm:text-sm text-muted-foreground/60 text-center">
            &copy; {new Date().getFullYear()} Padel Club ERP. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
