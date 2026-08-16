import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchIcon } from "@/components/ui/icons";

/** 404 page — rendered for any route that does not exist. */
export default function NotFound() {
  return (
    <EmptyState
      icon={<SearchIcon className="h-7 w-7" />}
      title="Page not found"
      description="The page you're looking for doesn't exist or may have moved."
      action={
        <Link href="/" className={buttonVariants({ variant: "primary" })}>
          Back to home
        </Link>
      }
    />
  );
}
