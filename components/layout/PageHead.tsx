import type { ReactNode } from "react";
import { DuoHeadline } from "@/components/ops/ops";
import { Section } from "./primitives";

/** Inner-page head: the page's one h1 (a DuoHeadline) and an optional lede. */
export function PageHead({ serif, display, children, ground = "surface", grain }: { serif: string; display: string; children?: ReactNode; ground?: "surface" | "crema"; grain?: boolean }) {
  return (
    <Section as="header" ground={ground} className={grain ? "page-head page-head--lg grain" : "page-head page-head--lg"}>
      <DuoHeadline as="h1" size="lg" serif={serif} display={display} />
      {children ? <div className="lede">{children}</div> : null}
    </Section>
  );
}
