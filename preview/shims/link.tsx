import type { AnchorHTMLAttributes } from "react";
import { pathToHash } from "../routes";

export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={pathToHash(href)} {...rest} />;
}
