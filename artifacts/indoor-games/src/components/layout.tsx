import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "./ui/primitives";
import { Dumbbell, User as UserIcon, LogOut, Menu, Globe, Calendar, LayoutDashboard } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang, setLang, dir } = useTranslation();
  const { isAuthenticated, user, logout, isAdmin } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [dir, lang]);

  const toggleLang = () => {
    setLang(lang === 'en' ? 'ur' : 'en');
  };

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/venues", label: t("nav.venues") },
    ...(isAuthenticated ? [{ href: "/bookings", label: t("nav.my_bookings") }] : []),
    ...(isAdmin ? [{ href: "/admin", label: t("nav.admin") }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground transform group-hover:rotate-12 transition-all">
              <Dumbbell className="w-6 h-6" />
            </div>
            <span className="font-display font-black text-2xl tracking-tighter text-white">
              PLAY<span className="text-primary">BASE</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link 
                key={link.href} 
                href={link.href}
                className={`text-sm font-bold uppercase tracking-wider transition-colors hover:text-primary ${location === link.href ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={toggleLang} title="Toggle Language">
              <Globe className="w-5 h-5" />
            </Button>
            
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link href="/profile" className="flex items-center gap-2 text-sm font-bold hover:text-primary transition-colors">
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center border border-border">
                    {user?.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full rounded-full object-cover" alt=""/> : <UserIcon className="w-4 h-4" />}
                  </div>
                  <span>{user?.name}</span>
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
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <Menu className="w-6 h-6" />
          </Button>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-white/5 bg-card/95 backdrop-blur-xl"
            >
              <div className="flex flex-col p-4 gap-4">
                {navLinks.map((link) => (
                  <Link 
                    key={link.href} 
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-lg font-bold p-2 rounded-lg hover:bg-white/5"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="h-px bg-white/10 my-2" />
                <div className="flex items-center justify-between p-2">
                  <span className="font-bold text-muted-foreground">Language</span>
                  <Button variant="outline" size="sm" onClick={toggleLang}>
                    {lang === 'en' ? 'Urdu' : 'English'}
                  </Button>
                </div>
                {isAuthenticated ? (
                  <>
                    <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 p-2 font-bold text-primary">
                      <UserIcon className="w-5 h-5" /> Profile
                    </Link>
                    <Button variant="danger" className="w-full justify-start" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                      <LogOut className="w-5 h-5 mr-2" /> Logout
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
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Dumbbell className="w-8 h-8 text-primary" />
            <span className="font-display font-black text-2xl tracking-tighter text-white">
              PLAY<span className="text-primary">BASE</span>
            </span>
          </div>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            The premier platform for finding and booking indoor sports facilities instantly. Elevate your game today.
          </p>
          <div className="text-sm text-muted-foreground/60">
            &copy; {new Date().getFullYear()} PlayBase. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
