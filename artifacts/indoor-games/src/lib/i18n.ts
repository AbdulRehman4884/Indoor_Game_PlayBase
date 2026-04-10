import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Language = 'en' | 'ur';

interface I18nState {
  lang: Language;
  setLang: (lang: Language) => void;
  dir: 'ltr' | 'rtl';
}

export const useI18n = create<I18nState>()(
  persist(
    (set) => ({
      lang: 'en',
      dir: 'ltr',
      setLang: (lang) => set({ lang, dir: lang === 'ur' ? 'rtl' : 'ltr' }),
    }),
    {
      name: 'indoor-games-lang',
    }
  )
);

const translations: Record<Language, Record<string, string>> = {
  en: {
    "nav.home": "Home",
    "nav.venues": "Venues",
    "nav.my_bookings": "My Bookings",
    "nav.admin": "Admin",
    "nav.login": "Login",
    "nav.logout": "Logout",
    "nav.profile": "Profile",
    "nav.clubs": "Clubs",
    "nav.tournaments": "Tournaments",
    "nav.community": "Community",
    "nav.venue_portal": "My Portal",
    
    "hero.title": "Elevate Your Game",
    "hero.subtitle": "Book premier indoor sports venues instantly. Play harder, stress less.",
    "hero.search_placeholder": "Search venues...",
    "hero.search_btn": "Find Venues",
    
    "home.featured": "Featured Venues",
    "home.categories": "Sports Categories",
    "home.discover_title": "More than booking",
    "home.discover_subtitle": "Clubs, tournaments, live competitions, and community chat — all in one place.",
    "home.card_venues_title": "Venues",
    "home.card_venues_desc": "Search and book indoor courts by city and sport.",
    "home.card_clubs_title": "Clubs",
    "home.card_clubs_desc": "Create or join clubs, invite teammates, plan events.",
    "home.card_tournaments_title": "Tournaments",
    "home.card_tournaments_desc": "Leagues, brackets, team registration, and prizes.",
    "home.card_live_title": "Live now",
    "home.card_live_desc": "Competitions currently in progress.",
    "home.card_community_title": "Community",
    "home.card_community_desc": "Public chat and announcements from players and admins.",
    "home.open": "Open",
    
    "venue.book_now": "Book Now",
    "venue.view_details": "View Details",
    "venue.per_hour": "/hr",
    
    "booking.select_slot": "Select a Time Slot",
    "booking.confirm": "Confirm Booking",
    "booking.payment": "Proceed to Payment",
    
    "status.pending": "Pending",
    "status.confirmed": "Confirmed",
    "status.cancelled": "Cancelled",
    "status.checked_in": "Checked In",
    
    "admin.dashboard": "Dashboard",
    "admin.revenue": "Total Revenue",
    "admin.total_bookings": "Total Bookings",
    
    "clubs.title": "Sports Clubs",
    "clubs.create": "Create Club",
    "clubs.join": "Join Club",
    "clubs.members": "Members",
    "clubs.events": "Events",
    
    "tournaments.title": "Tournaments",
    "tournaments.create": "Create Tournament",
    "tournaments.register": "Register Team",
    "tournaments.bracket": "Bracket",
    
    "community.title": "Community",
    "community.chat": "Community Chat",
    "community.announcement": "Announcement",
    
    "venue_manager.dashboard": "My Dashboard",
    "venue_manager.venues": "My Venues",
    "venue_manager.bookings": "Venue Bookings",
    "venue_manager.add_venue": "Add Venue",
    
    "common.save": "Save Changes",
    "common.cancel": "Cancel",
    "common.delete": "Delete",
    "common.loading": "Loading...",
  },
  ur: {
    "nav.home": "ہوم",
    "nav.venues": "مقامات",
    "nav.my_bookings": "میری بکنگز",
    "nav.admin": "ایڈمن",
    "nav.login": "لاگ ان کریں",
    "nav.logout": "لاگ آؤٹ",
    "nav.profile": "پروفائل",
    "nav.clubs": "کلبز",
    "nav.tournaments": "ٹورنامنٹس",
    "nav.community": "کمیونٹی",
    "nav.venue_portal": "میرا پورٹل",
    
    "hero.title": "اپنے کھیل کو بہتر بنائیں",
    "hero.subtitle": "بہترین انڈور کھیلوں کے مقامات فوری بک کریں۔",
    "hero.search_placeholder": "مقامات تلاش کریں...",
    "hero.search_btn": "تلاش کریں",
    
    "home.featured": "نمایاں مقامات",
    "home.categories": "کھیلوں کی اقسام",
    "home.discover_title": "صرف بکنگ سے زیادہ",
    "home.discover_subtitle": "کلب، ٹورنامنٹس، لائیو مقابلے، اور کمیونٹی چیٹ — ایک ہی جگہ۔",
    "home.card_venues_title": "مقامات",
    "home.card_venues_desc": "شہر اور کھیل کے لحاظ سے انڈور کورٹ تلاش کریں اور بک کریں۔",
    "home.card_clubs_title": "کلبز",
    "home.card_clubs_desc": "کلب بنائیں یا شامل ہوں، ٹیم میٹس مدعو کریں۔",
    "home.card_tournaments_title": "ٹورنامنٹس",
    "home.card_tournaments_desc": "لیگز، بریکٹس، ٹیم رجسٹریشن۔",
    "home.card_live_title": "اب لائیو",
    "home.card_live_desc": "جاری مقابلے۔",
    "home.card_community_title": "کمیونٹی",
    "home.card_community_desc": "عوامی چیٹ اور اعلانات۔",
    "home.open": "کھولیں",
    
    "venue.book_now": "ابھی بک کریں",
    "venue.view_details": "تفصیلات دیکھیں",
    "venue.per_hour": "/گھنٹہ",
    
    "booking.select_slot": "وقت منتخب کریں",
    "booking.confirm": "بکنگ کنفرم کریں",
    "booking.payment": "ادائیگی کے لیے آگے بڑھیں",
    
    "status.pending": "زیر التواء",
    "status.confirmed": "تصدیق شدہ",
    "status.cancelled": "منسوخ",
    "status.checked_in": "چیک ان ہو گیا",
    
    "admin.dashboard": "ڈیش بورڈ",
    "admin.revenue": "کل آمدنی",
    "admin.total_bookings": "کل بکنگز",
    
    "clubs.title": "کھیلوں کے کلبز",
    "clubs.create": "کلب بنائیں",
    "clubs.join": "کلب میں شامل ہوں",
    "clubs.members": "اراکین",
    "clubs.events": "تقریبات",
    
    "tournaments.title": "ٹورنامنٹس",
    "tournaments.create": "ٹورنامنٹ بنائیں",
    "tournaments.register": "ٹیم رجسٹر کریں",
    "tournaments.bracket": "براکٹ",
    
    "community.title": "کمیونٹی",
    "community.chat": "کمیونٹی چیٹ",
    "community.announcement": "اعلان",
    
    "venue_manager.dashboard": "میرا ڈیش بورڈ",
    "venue_manager.venues": "میرے مقامات",
    "venue_manager.bookings": "بکنگز",
    "venue_manager.add_venue": "مقام شامل کریں",
    
    "common.save": "تبدیلیاں محفوظ کریں",
    "common.cancel": "منسوخ کریں",
    "common.delete": "حذف کریں",
    "common.loading": "لوڈ ہو رہا ہے...",
  }
};

export function useTranslation() {
  const { lang, setLang, dir } = useI18n();
  
  const t = (key: string): string => {
    return translations[lang][key] || translations['en'][key] || key;
  };
  
  return { t, lang, setLang, dir };
}
