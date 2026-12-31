// Purpose: The extra parts of the Business Consulting pages: "Meet our Managing Director", "Our expert comes to you"
//   and "This is for you if". The words are in content/business-consulting.js.
import { CalendarCheck, Check, ClipboardCheck, MapPin, PhoneCall } from "lucide-react";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { phoneView } from "@/components/MobileEntry";

/** Opens the enquiry form with its own heading and a first line already written (Navbar.jsx → ExpertModal). */
export const askFor = (title, message) => window.dispatchEvent(new CustomEvent("clicktots:talk", { detail: { title, message } }));

const panel = (isDark) =>
  `rounded-3xl border p-6 sm:p-10 transition-colors duration-300 ${
    isDark
      ? "border-white/15 bg-[#0c1220]/78 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)]"
      : "border-black/10 bg-white/75 shadow-[0_18px_48px_-28px_rgba(18,17,16,0.16)]"
  }`;
const ink = (isDark) => (isDark ? "text-white" : "text-[#121110]");
const soft = (isDark) => (isDark ? "text-white/75" : "text-black/70");
const STEP_ICONS = [CalendarCheck, PhoneCall, MapPin, ClipboardCheck];

export function MeetAndVisit({ service, isDark }) {
  const { md, visit, color } = service;
  const small = phoneView();
  return (
    <div className="relative z-10 mb-12 grid gap-5 sm:mb-16 sm:gap-8" data-text-fade="off">
      <section className={`${panel(isDark)} grid items-center gap-6 sm:gap-10 md:grid-cols-[auto_minmax(0,1fr)]`} aria-labelledby="md-title"
        style={{ backgroundImage: `radial-gradient(70% 120% at 0% 0%, ${color}2e, transparent 62%)` }}>
        <div className="flex items-center gap-4 md:w-52 md:flex-col md:text-center">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full text-2xl font-semibold tracking-wide text-[#121110] sm:h-32 sm:w-32 sm:text-4xl" style={{ background: color }} aria-hidden="true">
            {md.name.split(" ").map((w) => w[0]).join("")}
          </span>
          <p className={ink(isDark)}>
            <b className="block text-[17px] font-semibold leading-snug">{md.name}</b>
            <span className={`mt-1 block text-[13.5px] leading-snug ${soft(isDark)}`}>{md.role}</span>
          </p>
        </div>
        <div className="min-w-0">
          <h2 id="md-title" className={`ct-h2 ${ink(isDark)}`}>{md.kicker}</h2>
          <p className={`ct-p mt-4 max-w-3xl ${soft(isDark)}`}>{md.text}</p>
          <p className={`mt-4 text-[17px] font-semibold ${ink(isDark)}`}>{md.close}</p>
          <div className="mt-6">
            <LiquidDyeButton label={small ? "Meet Our MD" : md.button} size={small ? "sm" : "md"} buttonWidth={small ? 190 : 340} buttonHeight={44}
              onClick={() => askFor(md.button, `I would like to book a consultation with ${md.name}.`)} />
          </div>
        </div>
      </section>

      <section className={panel(isDark)} aria-labelledby="visit-title">
        <h2 id="visit-title" className={`ct-h2 ${ink(isDark)}`}>{visit.title}</h2>
        <p className={`ct-p mt-3 max-w-3xl ${soft(isDark)}`}>{visit.text}</p>
        <ol className="m-0 mt-7 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {visit.steps.map((s, i) => {
            const Icon = STEP_ICONS[i % STEP_ICONS.length];
            return (
              <li key={s.title} className="flex gap-4 sm:flex-col">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[#121110]" style={{ background: color }}>
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <b className={`block text-[17px] font-semibold leading-snug ${ink(isDark)}`}>{s.title}</b>
                  <span className={`mt-1.5 block text-[14.5px] leading-relaxed ${soft(isDark)}`}>{s.text}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-8">
          <LiquidDyeButton label={visit.button} size="md" buttonWidth={210} buttonHeight={44}
            onClick={() => askFor(visit.button, "Please visit our place. A suitable time is: ")} />
        </div>
      </section>
    </div>
  );
}

/** Top of the page, right under the first paragraph: the heading and its short lines, same text size as the paragraph. */
export function ForYou({ service, isDark }) {
  return (
    <section className="mt-3 max-w-2xl sm:mt-6" aria-labelledby="for-you">
      <h2 id="for-you" className={`ct-p font-semibold ${ink(isDark)}`}>This is for you if:</h2>
      <ul className="m-0 mt-2 grid list-none gap-1.5 p-0 sm:mt-3 sm:gap-2.5">
        {service.forYou.map((t) => (
          <li key={t} className={`ct-p flex items-start gap-2.5 sm:gap-3 ${isDark ? "text-white/85" : "text-black/80"}`}>
            <span className="mt-[0.3em] grid h-[1.15em] w-[1.15em] shrink-0 place-items-center rounded-full text-[#121110]" style={{ background: service.color }}>
              <Check className="h-[0.7em] w-[0.7em]" strokeWidth={3.5} />
            </span>
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
