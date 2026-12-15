import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";

export function ContentLink({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  // The standalone exam has no React Server Component payload.
  return href === "/harvard"
    ? <a href={href} {...props} />
    : <Link href={href} prefetch={false} {...props} />;
}
