// Purpose: The "find a role" menu under the career cards: a pill button that opens a panel with every job.
//   Mouse, touch and keyboard (arrow keys, Home / End, Enter, Esc). Opens up or down, wherever there is more room.
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function RolePicker({ roles, index, onPick }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ up: false, max: 380 });
  const wrap = useRef(null);
  const button = useRef(null);
  const list = useRef(null);
  const current = roles[index];

  const show = () => {
    const r = button.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 24;
    const above = r.top - 92; // keep clear of the navbar
    const up = below < 340 && above > below;
    setPlace({ up, max: Math.max(200, Math.min(430, up ? above : below)) });
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  const pick = (i) => {
    close();
    if (i !== index) onPick(i);
  };

  // opening: go to the job that is on show; a tap anywhere else closes the menu
  useEffect(() => {
    if (!open) return undefined;
    const el = list.current;
    const on = el?.children[index];
    if (on) {
      el.scrollTop = on.offsetTop - el.clientHeight / 2 + on.offsetHeight / 2;
      on.focus({ preventScroll: true });
    }
    const away = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.stopPropagation(); // close the menu only, not the Career page
      close();
      return;
    }
    if (e.key === "Tab") return setOpen(false);
    const items = [...list.current.children];
    const at = items.indexOf(document.activeElement);
    const cols = getComputedStyle(list.current).gridTemplateColumns.split(" ").length;
    const to = { ArrowDown: at + cols, ArrowUp: at - cols, ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[Math.min(items.length - 1, Math.max(0, to))]?.focus();
  };

  return (
    <div ref={wrap} className="rp" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className="rp-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Find a role. Showing ${current.title}`}
        onClick={() => (open ? close() : show())}
      >
        <span className="rp-num">{index + 1}</span>
        <span className="rp-now">
          <small>Find a role</small>
          <b>{current.title}</b>
        </span>
        <span className="rp-chev"><ChevronDown size={17} strokeWidth={2.4} /></span>
      </button>

      {open && (
        <div className={`rp-panel${place.up ? " is-up" : ""}`}>
          <div className="rp-head">
            <b>All open roles</b>
            <span>{roles.length} jobs</span>
          </div>
          <div ref={list} role="listbox" aria-label="All open roles" className="rp-list" style={{ maxHeight: place.max - 48 }} data-lenis-prevent>
            {roles.map((r, i) => (
              <button key={r.slug} type="button" role="option" aria-selected={i === index} tabIndex={-1} className="rp-item" onClick={() => pick(i)}>
                <span className="rp-num">{i === index ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
                <span className="rp-txt">
                  <b>{r.title}</b>
                  <small>{[r.department, r.experience].filter(Boolean).join(" · ")}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
