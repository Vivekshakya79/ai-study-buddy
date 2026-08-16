import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { GithubIcon } from "@/components/ui/icons";
import { mainNav } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <Brand name={siteConfig.name} />
            <p className="text-sm text-muted-foreground">{siteConfig.description}</p>
          </div>

          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
            <nav aria-label="Product" className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-foreground">Product</p>
              {mainNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <nav aria-label="Community" className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-foreground">Community</p>
              <Link
                href={siteConfig.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <GithubIcon className="h-4 w-4" />
                GitHub
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.name}. All rights reserved.
          </p>
          <p>Built with Next.js — foundation in development.</p>
        </div>
      </div>
    </footer>
  );
}
