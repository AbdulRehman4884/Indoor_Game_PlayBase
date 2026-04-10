import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "./ui/primitives";
import { Dumbbell, User as UserIcon, LogOut, Menu, Globe, Trophy, Users, MessageSquare, Building2, LayoutDashboard, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { NotificationBell } from "@/components/notification-bell";

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang, setLang, dir } = useTranslation();
  const { isAuthenticated, user, logout, isAdmin, isVenueManager } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [dir, lang]);

  const toggleLang = () => setLang(lang === 'en' ? 'ur' : 'en');

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/venues", label: t("nav.venues") },
    { href: "/clubs", label: t("nav.clubs"), icon: Users },
    { href: "/tournaments", label: t("nav.tournaments"), icon: Trophy },
    { href: "/community", label: t("nav.community"), icon: MessageSquare },
    ...(isAuthenticated ? [{ href: "/bookings", label: t("nav.my_bookings") }] : []),
  ];

  const managerLinks = [
    ...(isVenueManager ? [{ href: "/venue-manager", label: t("nav.venue_portal"), icon: Building2 }] : []),
    ...(isAdmin ? [{ href: "/admin", label: t("nav.admin"), icon: LayoutDashboard }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground transform group-hover:rotate-12 transition-all">
              <Dumbbell className="w-6 h-6" />
            </div>
            <span className="font-display font-black text-2xl tracking-tighter text-white">
              PLAY<span className="text-primary">BASE</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-bold uppercase tracking-wider transition-colors hover:text-primary ${location === link.href ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {link.label}
              </Link>
            ))}
            {managerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-bold uppercase tracking-wider transition-colors hover:text-primary px-3 py-1.5 rounded-lg border ${location.startsWith(link.href) ? 'text-primary border-primary/30 bg-primary/10' : 'text-muted-foreground border-border hover:border-primary/30'}`}
              >
                {link.label}
              </Link>
            ))}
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
              <div className="flex flex-col p-4 gap-2">
                {[...navLinks, ...managerLinks].map((link) => {
                  const Icon = (link as any).icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-base font-bold p-3 rounded-xl flex items-center gap-3 hover:bg-white/5 transition-colors ${location === link.href || (link.href !== '/' && location.startsWith(link.href)) ? 'text-primary bg-primary/5' : 'text-muted-foreground'}`}
                    >
                      {Icon && <Icon className="w-5 h-5" />}
                      {link.label}
                    </Link>
                  );
                })}
                <div className="h-px bg-white/10 my-2" />
                <div className="flex items-center justify-between p-3">
                  <span className="font-bold text-muted-foreground">Language</span>
                  <Button variant="outline" size="sm" onClick={toggleLang}>
                    {lang === "en" ? "Urdu" : "English"}
                  </Button>
                </div>
                {isAuthenticated ? (
                  <>
                    <div className="flex justify-end px-3 pb-1">
                      <NotificationBell />
                    </div>
                    <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 p-3 font-bold text-primary rounded-xl hover:bg-white/5">
                      <UserIcon className="w-5 h-5" /> {t("nav.profile")}
                    </Link>
                    <Button variant="danger" className="w-full justify-start" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                      <LogOut className="w-5 h-5 mr-2" /> {t("nav.logout")}
                    </Button>
                  </>
                ) : (
                  <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full">Login / Register</Button>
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
      <footer className="border-t border-white/5 bg-card py-12 mt-auto relative z-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Dumbbell className="w-8 h-8 text-primary" />
            <span className="font-display font-black text-2xl tracking-tighter text-white">
              PLAY<span className="text-primary">BASE</span>
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-6 mb-6 text-sm text-muted-foreground">
            <Link href="/venues" className="hover:text-white transition-colors">Venues</Link>
            <Link href="/clubs" className="hover:text-white transition-colors">Clubs</Link>
            <Link href="/tournaments" className="hover:text-white transition-colors">Tournaments</Link>
            <Link href="/community" className="hover:text-white transition-colors">Community</Link>
            <Link href="/owner" className="hover:text-white transition-colors">Venue owners</Link>
          </div>
          <p className="text-muted-foreground text-center mb-6 max-w-md mx-auto text-sm">
            The premier platform for finding and booking indoor sports venues in Pakistan.
          </p>
          <div className="text-sm text-muted-foreground/60 text-center">
            &copy; {new Date().getFullYear()} PlayBase Pakistan. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
