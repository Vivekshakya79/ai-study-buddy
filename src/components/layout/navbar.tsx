import { Brand } from "@/components/layout/brand";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteNavLink } from "@/components/layout/site-nav-link";
import { mainNav } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand name={siteConfig.name} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {mainNav.map((item) => (
            <SiteNavLink key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>

        <MobileNav name={siteConfig.name} navItems={mainNav} />
      </div>
    </header>
  );
}
