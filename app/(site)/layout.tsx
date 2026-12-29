import type { ReactNode } from "react";
import { SiteShell } from "@/components/ui/site-shell";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
