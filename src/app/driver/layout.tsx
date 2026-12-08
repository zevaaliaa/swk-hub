import { DriverGate } from "@/lib/driver";

export const metadata = { title: "Dashboard Driver | SWK-hub" };

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return <DriverGate>{children}</DriverGate>;
}
