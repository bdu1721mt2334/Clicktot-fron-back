// Purpose: Shown only while a page's code is still downloading after a tap (slow phone network).
//   A thin blue bar slides along the top so the visitor sees the tap worked, instead of a site that
//   seems stuck. It waits 200 ms before showing, so it never flashes when the page is already there.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const CSS = `
.ct-pl{position:fixed;left:0;right:0;top:0;height:3px;z-index:10050;overflow:hidden;pointer-events:none;
  background:rgba(10,132,255,.15)}
.ct-pl::before{content:"";position:absolute;top:0;bottom:0;left:0;width:40%;background:#0a84ff;border-radius:3px;
  animation:ctPl 1s cubic-bezier(.4,0,.2,1) infinite}
@keyframes ctPl{from{transform:translateX(-100%)}to{transform:translateX(260%)}}
`;

export default function PageLoading() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 200);
    return () => clearTimeout(t);
  }, []);
  if (!show || typeof document === "undefined") return null;
  return createPortal(
    <>
      <style>{CSS}</style>
      <div className="ct-pl" role="progressbar" aria-label="Loading page" />
    </>,
    document.body
  );
}
