import type { AnchorHTMLAttributes, ReactNode } from "react";

/**
 * Internal navigation as a plain anchor. Each link is a full document request, so
 * navigation still works when the client router cannot fetch a route payload
 * (flaky clinic networks, blocked streaming responses) and without JavaScript.
 */
export default function NavLink({
  href,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
