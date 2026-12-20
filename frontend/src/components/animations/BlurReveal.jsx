// Purpose: Implement the BlurReveal components module, keeping this responsibility separate for maintainability.
import { Fragment, useRef } from "react";
import { useInView } from "motion/react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PERF } from "@/lib/perf";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export default function BlurReveal({
  text,
  as: Tag = "span",
  by = "word",
  stagger,
  delay = 0,
  duration = 0.9,
  blur = 10,
  y = 14,
  once = true,
  className,
}) {
  const ref = useRef(null);
  const reduceMotion = usePrefersReducedMotion();
  const inView = useInView(ref, { once, margin: "0px 0px -12% 0px" });
  // phones: no waiting for "in view" (on a busy phone that left whole pages blank for seconds) –
  // a short CSS fade starts the moment the text exists and runs even while the phone is busy
  const shown = reduceMotion || inView || PERF.coarse;
  // phones: quick, near-simultaneous fade so text never leaves a page looking empty on a slow phone
  const phone = PERF.coarse;
  const step = phone ? 0.012 : stagger ?? (by === "char" ? 0.035 : 0.05);
  if (phone) {
    duration = Math.min(duration, 0.45);
    delay = Math.min(delay, 0.1);
    y = Math.min(y, 8);
  }
  // words between ** and ** are shown in bold
  const plain = String(text).replace(/\*\*/g, "");
  let bold = false;
  const wordCount = String(text).split(/\s+/).length;
  // dozens of blurred words repainting at once is the costly part: long copy fades + slides only
  const safeBlur = wordCount > 14 || PERF.tier === "low" || PERF.coarse ? 0 : Math.min(blur, 8);

  let unitIndex = 0;
  const renderUnit = (content, key) => {
    const i = unitIndex++;
    const d = delay + i * step;
    return (
      <span
        key={key}
        aria-hidden="true"
        style={PERF.coarse ? {
          display: "inline-block",
          animation: reduceMotion ? "none" : `ctBrIn .35s ${EASE} ${Math.min(d, 0.15)}s both`,
        } : {
          display: "inline-block",
          opacity: shown ? 1 : 0,
          filter: shown || !safeBlur ? "none" : `blur(${safeBlur}px)`,
          transform: shown ? "none" : `translate3d(0,${y}px,0)`,
          transition: reduceMotion
            ? "none"
            : `opacity ${duration}s ${EASE} ${d}s, transform ${duration}s ${EASE} ${d}s${
                safeBlur ? `, filter ${duration}s ${EASE} ${d}s` : ""
              }`,
        }}
      >
        {content}
      </span>
    );
  };

  const lines = String(text).split("\n");

  return (
    <Tag ref={ref} className={cn(className)}>
      <span className="sr-only">{plain.split("\n").join(" ")}</span>
      {lines.map((line, li) => {
        const words = line.split(" ").filter(Boolean);
        return (
          <Fragment key={li}>
            {li > 0 && <br />}
            {words.map((word, wi) => (
              <Fragment key={wi}>
                {by === "char" ? (
                  <span
                    aria-hidden="true"
                    style={{ display: "inline-block", whiteSpace: "nowrap" }}
                  >
                    {[...word].map((ch, ci) => renderUnit(ch, ci))}
                  </span>
                ) : (
                  renderUnit(
                    word.includes("**") || bold
                      ? word.split("**").map((part, pi) => {
                          if (pi > 0) bold = !bold;
                          return bold && part ? <strong key={pi}>{part}</strong> : part;
                        })
                      : word,
                    wi
                  )
                )}
                {wi < words.length - 1 ? " " : null}
              </Fragment>
            ))}
          </Fragment>
        );
      })}
    </Tag>
  );
}
