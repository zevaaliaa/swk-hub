import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";
import { safeNext } from "@/lib/types";

export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  return <AuthShell title="Buat akun" subtitle="Gratis. Akun baru otomatis sebagai pelanggan."><RegisterForm next={safeNext(searchParams.next)} /></AuthShell>;
}
