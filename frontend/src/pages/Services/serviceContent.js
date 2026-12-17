// Purpose: The own text of individual service pages (one entry per service URL name).
//   A service listed here shows this text instead of the shared text of its folder, and uses the clean layout:
//   the service name, its headline below it (no "Our Services 02" line), no numbers, and "Phase 1 … 5" in the rocket story.
//   Words between ** and ** are shown in bold.
//   Services not listed here keep their shared text (servicesData.js + storyData.js).
export const SERVICE_CONTENT = {
  "online-reputation-management": {
    headline: "Your brand's reputation deserves its own spotlight.",
    tagline: "Build trust. Shape perception. Own your digital story.",
    intro:
      "We help brands take control of their online presence through strategic **reputation management**, meaningful audience engagement and **AI-powered insights**. From **customer reviews** to **search results**, we make sure your brand earns attention for the right reasons.",
    // result = the short text in the card at the end, badge = the label on the picture, team = who does it
    phases: [
      {
        mission: "Mapping your brand universe",
        title: "Reputation & Audience Audit",
        how: [
          "Check how your brand **appears online**",
          "Find areas where your brand **needs improvement**",
          "Understand what **customers think** about your brand",
        ],
        gives: "Brand review, customer insights and areas for improvement.",
        result: "Brand review",
        badge: "Understand Your Brand",
        team: ["Brand Strategist"],
      },
      {
        mission: "Navigating digital conversations",
        title: "Platform & Engagement Strategy",
        how: [
          "Find where **your audience** is most active",
          "Choose the **right platforms** for your brand",
          "Create a plan to improve **customer engagement**",
        ],
        gives: "Platform recommendations and an engagement plan.",
        result: "Engagement plan",
        badge: "Connect With Your Audience",
        team: ["Digital Strategist"],
      },
      {
        mission: "Broadcasting your brand story",
        title: "Content & Search Visibility",
        how: [
          "Create content that highlights **your brand's strengths**",
          "Answer common **customer questions**",
          "Improve your brand's visibility in **search results**",
        ],
        gives: "Valuable content and better online visibility.",
        result: "Better visibility",
        badge: "Share Your Brand Story",
        team: ["Content Strategist"],
      },
      {
        mission: "Activating your reputation mission",
        title: "Review & Reputation Management",
        how: [
          "Manage **online conversations** about your brand",
          "Encourage genuine **customer feedback**",
          "Respond to **customer reviews** promptly and thoughtfully",
        ],
        gives: "Better review management and stronger customer trust.",
        result: "Stronger trust",
        badge: "Build Customer Trust",
        team: ["Reputation Manager"],
      },
      {
        mission: "Sustaining your brand orbit",
        title: "Monitor, Improve & Grow",
        how: [
          "Track what **customers think** about your brand",
          "Measure **audience engagement**",
          "Find ways to improve your brand's **trust and credibility**",
        ],
        gives: "Performance reports and ongoing improvements.",
        result: "Ongoing growth",
        badge: "Track Your Growth",
        team: ["Reputation Analyst"],
      },
    ],
  },
  "performance-marketing": {
    headline: "Ads that work as hard as you do.",
    tagline: "Reach the right people. Spend with purpose. Grow with data.",
    intro:
      "As a **Google Ads Agency**, we plan, create and manage **ad campaigns** around your business goals. From choosing the right platforms to improving results, we help you reach the right people and get more from your budget.",
    phases: [
      {
        mission: "Identifying your growth coordinates",
        title: "Goals & Audience Discovery",
        how: [
          "Understand your **business goals**",
          "Find your **ideal customers**",
          "Set clear **advertising goals**",
        ],
        gives: "Clear goals, an audience profile and a campaign direction.",
        result: "Clear goals",
        badge: "Know Your Audience",
        team: ["Growth Strategist"],
      },
      {
        mission: "Mapping your advertising orbit",
        title: "Channel & Budget Strategy",
        how: [
          "Choose the **right platforms** for your goals",
          "Pick the **ad types** that suit your brand",
          "Plan your **budget** with a clear purpose",
        ],
        gives: "A platform plan and a clear budget plan.",
        result: "Budget plan",
        badge: "Plan Your Ad Budget",
        team: ["Media Planner"],
      },
      {
        mission: "Creating your campaign universe",
        title: "Creative & Ad Development",
        how: [
          "Design **ads** that get attention",
          "Write **clear messages** that make people act",
          "Show **your brand's value** in every ad",
        ],
        gives: "Ad designs and messages, ready to run.",
        result: "Ready-to-run ads",
        badge: "Ads That Get Action",
        team: ["Creative Designer"],
      },
      {
        mission: "Launching your campaign mission",
        title: "Campaign Launch & Management",
        how: [
          "Launch and manage your **ad campaigns**",
          "Track how your **ads perform**",
          "Make changes based on **real data**",
        ],
        gives: "Live campaigns, managed by our team.",
        result: "Live campaigns",
        badge: "Launch Your Campaign",
        team: ["Campaign Manager"],
      },
      {
        mission: "Accelerating your growth trajectory",
        title: "Optimise, Measure & Scale",
        how: [
          "Study your **campaign data**",
          "Reduce **wasted ad spend**",
          "Improve your ads for **better returns**",
        ],
        gives: "Campaign insights and ongoing improvements.",
        result: "Ongoing growth",
        badge: "Scale Your Results",
        team: ["Performance Analyst"],
      },
    ],
  },
  "whatsapp-marketing": {
    headline: "Put your brand in every conversation.",
    tagline: "Smarter messaging. Stronger connections. Greater conversions.",
    intro:
      "We take your brand's conversations beyond the ordinary with smart **WhatsApp Marketing Services**. From **personalised campaigns** and automated communication to customer engagement and **lead generation**, we help businesses connect with the right people at the right time.",
    phases: [
      {
        mission: "Signal discovery",
        title: "Audience & Goal Mapping",
        how: [
          "Understand your **business goals**",
          "Find your **ideal audience**",
          "See how **conversations** can help you grow",
        ],
        gives: "Clear goals and an audience profile.",
        result: "Clear goals",
        badge: "Find Your Audience",
        team: ["WhatsApp Strategist"],
      },
      {
        mission: "Orbit planning",
        title: "Campaign & Communication Strategy",
        how: [
          "Plan **personalised messages** for your customers",
          "Plan your **promotional campaigns**",
          "Keep every chat focused on the **customer**",
        ],
        gives: "A campaign plan and a message plan.",
        result: "Campaign plan",
        badge: "Plan Every Message",
        team: ["Campaign Planner"],
      },
      {
        mission: "Message propulsion",
        title: "Creative & Campaign Development",
        how: [
          "Create **WhatsApp campaigns** that get attention",
          "Show **your brand's value** clearly",
          "Encourage customers to **take action**",
        ],
        gives: "WhatsApp campaigns, ready to send.",
        result: "Ready campaigns",
        badge: "Messages Worth Opening",
        team: ["Content Creator"],
      },
      {
        mission: "Mission activation",
        title: "WhatsApp Automation & Management",
        how: [
          "Set up **automatic replies**",
          "Handle **customer questions** in an organised way",
          "Build simple **message flows**",
        ],
        gives: "WhatsApp automation that works even when your team is offline.",
        result: "Automatic replies",
        badge: "Always Connected",
        team: ["Automation Specialist"],
      },
      {
        mission: "Growth transmission",
        title: "Track, Optimise & Scale",
        how: [
          "Track **campaign performance**",
          "Understand how **customers respond**",
          "Find ways to make your **WhatsApp marketing** better",
        ],
        gives: "Campaign insights and ongoing improvements.",
        result: "Ongoing growth",
        badge: "Grow Every Conversation",
        team: ["Performance Analyst"],
      },
    ],
  },
  "email-marketing": {
    headline: "Make every inbox a launchpad for growth.",
    tagline: "Meaningful messages. Lasting connections. Measurable results.",
    intro:
      "We take your brand's communication beyond the ordinary with strategic **Email Marketing Services**. From **personalised newsletters** and targeted campaigns to **smart automation**, we help your business reach the right audience, build lasting relationships and turn inbox interactions into opportunities.",
    phases: [
      {
        mission: "Signal discovery",
        title: "Audience & Goal Mapping",
        how: [
          "Understand your **business goals**",
          "Find your **ideal audience**",
          "Learn what makes them **connect with your brand**",
        ],
        gives: "Clear goals and an audience profile.",
        result: "Clear goals",
        badge: "Find Your Audience",
        team: ["Email Strategist"],
      },
      {
        mission: "Orbit planning",
        title: "Campaign Planning & Strategy",
        how: [
          "Plan **email campaigns** for the right people",
          "Give every campaign a **clear purpose**",
          "Plan messages that **encourage action**",
        ],
        gives: "An email campaign plan and a message plan.",
        result: "Campaign plan",
        badge: "Plan Every Campaign",
        team: ["Campaign Planner"],
      },
      {
        mission: "Message propulsion",
        title: "Email Design & Content Creation",
        how: [
          "Write **email content** people want to read",
          "Design emails that match **your brand**",
          "Encourage customers to **reply and click**",
        ],
        gives: "Email designs and content, ready to send.",
        result: "Ready emails",
        badge: "Emails Worth Opening",
        team: ["Email Designer"],
      },
      {
        mission: "Mission activation",
        title: "Email Automation & Campaign Management",
        how: [
          "Set up **automatic emails**",
          "Send the **right message** at the right time",
          "Manage your **email campaigns** from start to finish",
        ],
        gives: "Automatic emails and managed campaigns.",
        result: "Automatic emails",
        badge: "Always Connected",
        team: ["Automation Specialist"],
      },
      {
        mission: "Growth transmission",
        title: "Track, Analyse & Optimise",
        how: [
          "Track **opens and clicks**",
          "Understand what **your audience likes**",
          "Use **real data** to improve your emails",
        ],
        gives: "Campaign insights and ongoing improvements.",
        result: "Ongoing growth",
        badge: "Track Every Click",
        team: ["Email Analyst"],
      },
    ],
  },
};