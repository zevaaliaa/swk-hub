import { Apple, Beef, Egg, Fish, Flame, Home, Leaf, Soup, Wheat, Drumstick, type LucideIcon } from "lucide-react";

/** Urutan sama dengan supabase/01-setup.sql (id 1-10). Nama tampilan menekankan bahan mentah. */
export const CATEGORIES: { slug: string; name: string; hint: string; icon: LucideIcon }[] = [
  { slug: "sayuran", name: "Sayuran Segar", hint: "Bayam, kangkung, wortel", icon: Leaf },
  { slug: "cabai-bumbu", name: "Cabai & Bumbu Dapur", hint: "Cabai, bawang, rempah", icon: Flame },
  { slug: "buah", name: "Buah Segar", hint: "Pisang, jeruk, mangga", icon: Apple },
  { slug: "ayam", name: "Ayam & Unggas", hint: "Utuh, fillet, bagian", icon: Drumstick },
  { slug: "daging-sapi", name: "Daging Sapi & Kambing", hint: "Paha, iga, giling", icon: Beef },
  { slug: "ikan-seafood", name: "Ikan & Seafood", hint: "Ikan, udang, cumi", icon: Fish },
  { slug: "telur-susu", name: "Telur & Susu", hint: "Telur, susu, mentega", icon: Egg },
  { slug: "beras-sembako", name: "Beras & Sembako", hint: "Beras, gula, minyak", icon: Wheat },
  { slug: "makanan-tradisional", name: "Tahu, Tempe & Olahan", hint: "Tahu, tempe, bakso", icon: Soup },
  { slug: "rumah-tangga", name: "Kebutuhan Dapur", hint: "Sabun, tisu, plastik", icon: Home }
];
export const slugById = (id: number) => CATEGORIES[id - 1]?.slug;
