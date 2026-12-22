import { forwardRef } from "react";
import "./OrbitalButton.css";

export const OrbitalButton = forwardRef(function OrbitalButton(
  {
    children,
    href,
    type = "button",
    arrow = "↗",
    className = "",
    wrapClassName = "",
    ...props
  },
  ref
) {
  const Tag = href ? "a" : "button";

  return (
    <div className={`orbit-wrap ${wrapClassName}`.trim()}>
      <Tag
        ref={ref}
        {...(href ? { href } : { type })}
        className={`orbital ${className}`.trim()}
        {...props}
      >
        <span className="orb" aria-hidden="true">
          {arrow}
        </span>
        <span>{children}</span>
      </Tag>
    </div>
  );
});

export default OrbitalButton;
