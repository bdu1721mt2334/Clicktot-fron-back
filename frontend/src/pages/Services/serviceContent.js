// Purpose: The own text of individual service pages (one entry per service URL name).
//   A service listed here shows this text instead of the shared text of its folder, and uses the clean layout:
//   the headline on top (no "Our Services 02" line), no numbers, and "Phase 1 … 5" in the rocket story.
//   Services not listed here keep their shared text (servicesData.js + storyData.js).
export const SERVICE_CONTENT = {
  "online-reputation-management": {
    headline: "Your brand's reputation deserves its own spotlight.",
    tagline: "Build trust. Shape perception. Own your digital story.",
    intro:
      "We help brands take control of their online presence through strategic reputation management, meaningful audience engagement and AI-powered insights. From customer reviews to search results, we make sure your brand earns attention for the right reasons.",
    // badge = the label on the picture, team = who does it
    phases: [
      {
        mission: "Mapping your brand universe",
        title: "Reputation & Audience Audit",
        how: [
          "Check how your brand appears online",
          "Find areas where your brand needs improvement",
          "Understand what customers think about your brand",
        ],
        gives: "Brand review, customer insights and areas for improvement.",
        badge: "Understand Your Brand",
        team: ["Brand Strategist"],
      },
      {
        mission: "Navigating digital conversations",
        title: "Platform & Engagement Strategy",
        how: [
          "Find where your audience is most active",
          "Choose the right platforms for your brand",
          "Create a plan to improve customer engagement",
        ],
        gives: "Platform recommendations and an engagement plan.",
        badge: "Connect With Your Audience",
        team: ["Digital Strategist"],
      },
      {
        mission: "Broadcasting your brand story",
        title: "Content & Search Visibility",
        how: [
          "Create content that highlights your brand's strengths",
          "Answer common customer questions",
          "Improve your brand's visibility in search results",
        ],
        gives: "Valuable content and better online visibility.",
        badge: "Share Your Brand Story",
        team: ["Content Strategist"],
      },
      {
        mission: "Activating your reputation mission",
        title: "Review & Reputation Management",
        how: [
          "Manage online conversations about your brand",
          "Encourage genuine customer feedback",
          "Respond to customer reviews promptly and thoughtfully",
        ],
        gives: "Better review management and stronger customer trust.",
        badge: "Build Customer Trust",
        team: ["Reputation Manager"],
      },
      {
        mission: "Sustaining your brand orbit",
        title: "Monitor, Improve & Grow",
        how: [
          "Track what customers think about your brand",
          "Measure audience engagement",
          "Find ways to improve your brand's trust and credibility",
        ],
        gives: "Performance reports and ongoing improvements.",
        badge: "Track Your Growth",
        team: ["Reputation Analyst"],
      },
    ],
  },
};