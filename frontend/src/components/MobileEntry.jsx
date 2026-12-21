import { Fragment } from "react";

// Keep laptop typography and motion intact.
export const phoneView = () => typeof window !== "undefined" &&
  window.matchMedia("(max-width: 767px), (pointer: coarse) and (max-height: 500px) and (max-width: 960px)").matches;


// Keep the text in React, including normal spaces for selection and wrapping.
// The words are readable even without animation support.
export function MobileWords({children}) {
  if (!phoneView() || typeof children !== "string") return children;
  const words = children.trim().split(/\s+/);
  const size = Math.max(1, Math.ceil(words.length / 14));
  const groups = [];
  for (let i=0; i<words.length; i+=size) {
    groups.push(<Fragment key={i}>{i > 0 && " "}<span data-ct-word="" style={{color:"inherit"}}>{words.slice(i,i+size).join(" ")}</span></Fragment>);
  }
  return <>{groups}</>;
}
