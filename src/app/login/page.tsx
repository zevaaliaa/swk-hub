import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { safeNext } from "@/lib/types";

export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  return <AuthShell title="Masuk" subtitle="Lanjutkan belanja dari pasar lokal Surabaya."><LoginForm next={safeNext(searchParams.next)} /></AuthShell>;
}
