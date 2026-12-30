// Purpose: Main Career landing view (/career) with hero image, BlurReveal copy, and the HoloFlipDeck of job cards.
//   Theme aware (dark / light). Opening a role goes through onOpenRole so the overlay can run the
//   "image flies to the top" transition; falls back to a plain navigate if no handler is passed.
import { motion } from "motion/react";
import { useCareerRoles } from "@/lib/careerRoles";
import { PHONE_STILL } from "@/lib/perf";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import BlurReveal from "@/components/animations/BlurReveal";
import { navigate } from "@/lib/router";
import HoloFlipDeck from "./HoloFlipDeck";

export default function CareerPage({ onOpenRole, returning = false, onReturnMeasured }) {
  const roleCount = useCareerRoles().length; // job openings from the admin panel
  const scrollToRoles = () => {
    const el = document.getElementById("career-roles-deck");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleKnowMore = (slug, origin) => {
    if (onOpenRole) onOpenRole(slug, origin);
    else navigate(`/career/${slug}`);
  };

  return (
    <div className="min-h-full pb-24">
      {/* 1. Hero Section with Studio Image + BlurReveal */}
      <section className="relative mx-auto max-w-6xl px-5 pt-32 pb-12 sm:px-8 sm:pt-36">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <motion.span
            initial={PHONE_STILL ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="ct-chip ct-accent-ink inline-flex items-center rounded-full px-4 py-1.5 text-[13px] font-medium uppercase tracking-[0.14em]"
          >
            Careers at ClickTots Technologies
          </motion.span>

          <h1 className="ct-h1 ct-ink mt-5 font-semibold tracking-tight">
            <BlurReveal text="Come Join Our Team" by="word" delay={0.08} />
          </h1>

          <p className="ct-lead ct-soft mt-4 max-w-2xl mx-auto">
            <BlurReveal
              text="Build what brands click with. Join our Chennai studio of engineers, designers, and AI growth strategists crafting high-impact digital experiences."
              by="word"
              delay={0.25}
              duration={0.7}
            />
          </p>

          <motion.div
            initial={PHONE_STILL ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 flex justify-center"
          >
            <LiquidDyeButton
              label="Explore Open Roles"
              size="md"
              buttonWidth={214}
              buttonHeight={44}
              arrow="↓"
              onClick={scrollToRoles}
            />
          </motion.div>
        </div>

        {/* Hero Image Frame */}
        <motion.div
          initial={PHONE_STILL ? false : { opacity: 0, scale: 0.97, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="ct-frame relative overflow-hidden rounded-3xl shadow-2xl"
        >
          <img
            src="/images/career-hero.webp"
            alt="ClickTots Technologies studio team collaborating"
            className="w-full h-[260px] sm:h-[420px] md:h-[480px] object-cover"
          />
          <div className="ct-hero-fade pointer-events-none absolute inset-0" />
          <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5">
            {/* a small label, so the picture stays visible */}
            <div className="w-fit rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 backdrop-blur-md">
              <p className="!text-[10px] leading-tight uppercase tracking-wider text-[#5AB0FF] font-semibold">
                Chennai · Hybrid Studio
              </p>
              <p className="!text-[12px] leading-tight text-white/90 mt-0.5">
                {roleCount
                  ? `${roleCount} Open Role${roleCount === 1 ? "" : "s"}`
                  : "No open roles right now"}
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. Hanging Holo Flip Deck Section */}
      <section id="career-roles-deck" className="scroll-mt-14 mx-auto max-w-6xl px-5 pt-10 sm:px-8">
        {roleCount ? (<>
        <div className="text-center mb-2">
          <span className="ct-accent-ink text-[13px] font-mono uppercase tracking-[0.18em]">
            Interactive Role Badges
          </span>
          <h2 className="ct-h2 ct-ink mt-2 font-semibold">Pick Your Role on the Line</h2>
        </div>

        <HoloFlipDeck onKnowMore={handleKnowMore} returning={returning} onReturnMeasured={onReturnMeasured} />
        </>) : (
          <div className="mx-auto max-w-xl py-14 text-center">
            <h2 className="ct-h2 ct-ink font-semibold">No open roles right now</h2>
            <p className="ct-lead ct-soft mt-4">
              We are not hiring at the moment, but we always like to meet good people. Send your resume to{" "}
              <a className="ct-accent-ink underline underline-offset-4" href="mailto:clicktotstechnologies@gmail.com?subject=Job%20enquiry">clicktotstechnologies@gmail.com</a>
              {" "}and we will keep it for the next opening.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}