// Purpose: The Contact page: "launch window" hero, the enquiry form, then the contact details.
import { useEffect, useRef, useState } from "react";
import { notifyPromise } from "@/lib/notify";
import { MobileWords } from "@/components/MobileEntry";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { CONTACT } from "@/components/Footer/Footer";
import { NAV_SERVICE_GROUPS } from "@/pages/ServicesHub/servicesHubData";
import { sendLead } from "@/lib/sendLead";
import { warmTurnstile } from "@/lib/turnstile";
import "./contact.css";

const chennaiNow = () => {
  const d = new Date();
  const [time, period] = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(d).split(/\s/);
  return { time, period, second: d.getSeconds() };
};

const MAP_EMBED = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4782.468825848925!2d80.2400881!3d13.054451299999997!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a526760cac76df7%3A0x83a9112d733609a1!2sClicktots%20Technologies!5e1!3m2!1sen!2sin!4v1797248779793!5m2!1sen!2sin";

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Clicktots Technologies ${CONTACT.address.join(" ")}`)}`;

/* The dot glides round once a minute; the minute changes as it passes the top. */
function OrbitClock() {
  const [now, setNow] = useState(chennaiNow);
  const dot = useRef(null);
  useEffect(() => {
    let frame;
    let minute = 0;
    const tick = () => {
      const t = Date.now();
      if (dot.current) dot.current.style.transform = `rotate(${(t % 60000) * 0.006}deg)`;
      if (Math.floor(t / 60000) !== minute) {
        minute = Math.floor(t / 60000);
        setNow(chennaiNow());
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="cn-clock">
      <div className="cn-dial">
        <span ref={dot} className="cn-sat" aria-hidden="true" />
        <time>{now.time}<small>{now.period}</small></time>
      </div>
      <p>Mission control, Chennai<span>Our local time, live</span></p>
    </div>
  );
}

/* true on phones and tablets, where the stub sits below the form (same width as contact.css) */
function useNarrow() {
  const query = "(max-width: 899px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setNarrow(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

export default function ContactPage() {
  const narrow = useNarrow();
  const [status, setStatus] = useState("idle"); // idle | busy | sent | email | error
  const [limit, setLimit] = useState(""); // "you have already contacted us 3 times today…"
  const [pass, setPass] = useState({ name: "", service: "" });
  const onType = (e) => {
    const { name, value } = e.target;
    if (name in pass) setPass((p) => ({ ...p, [name]: value }));
  };

  const sending = useRef(false); // blocks a second click at once, before the button has time to redraw
  const form = useRef(null);

  // a few seconds after a message is sent, the form is empty and the button is back to normal
  useEffect(() => {
    if (status !== "sent") return undefined;
    const t = setTimeout(() => {
      form.current?.reset();
      setPass({ name: "", service: "" });
      setStatus("idle");
    }, 7000);
    return () => clearTimeout(t);
  }, [status]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setStatus("busy");
    setLimit("");
    try {
      setStatus(
        await notifyPromise(sendLead(data, CONTACT.email), {
          loading: "Sending message…",
          success: "Message sent",
          successText: "Thanks for reaching out. Our team will get back to you soon.",
          error: "Message not sent",
        })
      );
    } catch (err) {
      if (err.code === "daily-limit") setLimit(err.message);
      setStatus("error");
    } finally {
      sending.current = false;
    }
  };

  const actions = (
    <div className="cn-actions cn-wide">
      {status === "sent" ? (
        <p className="cn-note" role="status"><strong>We have lift-off.</strong> Your message is with our team.</p>
      ) : (
        <LiquidDyeButton type="submit" loading={status === "busy"} label={status === "busy" ? "Launching..." : "Launch"} size="md" buttonWidth={220} buttonHeight={48} />
      )}
      <p className="cn-note" aria-live="polite">
        {status === "email" && "Your email app should open. Press send there to reach us."}
        {status === "error" && !limit && `That didn’t go through. Try again or email ${CONTACT.email}.`}
      </p>
      {limit && <p className="cn-limit" role="alert">{limit}</p>}
    </div>
  );

  return (
    <main className="cn ct-container">
      <header className="cn-hero">
        <h1 className="ct-h1"><MobileWords>Your launch window is open</MobileWords></h1>
        <p className="ct-lead"><MobileWords>Fill in your boarding pass. We reply within one business day.</MobileWords></p>
      </header>

      <form className={`cn-pass${status === "sent" ? " is-sent" : ""}`} ref={form} onSubmit={onSubmit} onChange={onType} onFocus={warmTurnstile}>
        <fieldset className="cn-main" disabled={status === "busy" || status === "sent"}>
          <label>Your name<input name="name" required autoComplete="name" spellCheck={false} /></label>
          <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <label>
            Destination
            <select name="service" defaultValue="" data-lenis-prevent>
              <option value="">Not sure yet</option>
              {NAV_SERVICE_GROUPS.map((g) => (
                <optgroup key={g.slug} label={g.name}>
                  {g.services.map((s) => <option key={s.name}>{s.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="cn-wide">Your mission<textarea name="message" rows={3} /></label>
          {narrow && actions}
        </fieldset>

        <div className="cn-stub">
          <dl>
            <div><dt>Passenger</dt><dd>{pass.name || "You"}</dd></div>
            <div><dt>Destination</dt><dd>{pass.service || "Growth"}</dd></div>
          </dl>
          <OrbitClock />
          {!narrow && actions}
        </div>
      </form>

      <section className="cn-info" aria-labelledby="cn-info-title">
        <iframe
          className="cn-map"
          title="Clicktots Technologies on Google Maps"
          src={MAP_EMBED}
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <div>
          <h2 id="cn-info-title" className="ct-h2">Contact information</h2>
          <dl>
            <div><dt>Call</dt><dd><a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd></div>
            <div>
              <dt>Visit</dt>
              <dd>
                <address>{CONTACT.address.map((l) => <span key={l}>{l}</span>)}</address>
                <a href={MAP_URL} target="_blank" rel="noreferrer">Open in Google Maps</a>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}