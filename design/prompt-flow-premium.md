# FLOW · NIBIRU — Premium App & Interactive Experience

Act as a world-class Creative Director, Senior Product Designer and Senior Frontend Engineer.

I want you to design and build a complete, premium version of **FLOW**, the crowd-management layer for the NIBIRU resort in Costinești. FLOW is our HACKSTAGE prototype and it already exists in this repository.

This is not supposed to look like a generic dashboard or a cheap festival-app template. I want something with a strong visual identity, exceptional attention to detail, sophisticated motion design and a genuinely memorable user experience.

Think of this as a premium digital experience for a modern festival.

## 1. FIRST: THINK BEFORE YOU BUILD

Before implementing anything:

- Explore the project and understand its existing structure.
- Read and use the **apple-design skill**. This is mandatory.
- Think independently about the product, its positioning, visual identity, UX and architecture.
- Consider what features, pages or interactions would make this app significantly better.
- If you have a genuinely better creative direction or product idea, present it to me BEFORE committing to it.
- Ask me questions when an answer would materially influence the design or functionality. Don't ask questions just for the sake of it.
- Don't make major assumptions about NIBIRU, our team's history, capacities, crowd figures, prices, the schedule or policies. Use clearly marked placeholders where information is missing.

I want you to bring your own ideas to the project. Don't just execute my instructions mechanically.

### Project rules (they override this prompt)

Read `CLAUDE.md` first. Its section „Reguli care nu se negociază” overrides anything in this prompt. The points a visual pass can break:

- This is a visual and UX pass. Do not change the model, the rules or the frozen baseline day (`shared/rules.ts`, `shared/world.ts`, `server/daysim.ts`, `server/sim.ts`). `npm test` and `npm run typecheck` stay green.
- Everything crowd-related stays visibly marked „SIMULAT”. Stand descriptions and menus stay marked „demonstrative”.
- The OpenStreetMap attribution stays on every map.
- Nothing reaches the participant before the operator approves. The gate is `publicView` in `server/sim.ts`.
- Each address serves only its own pages: the HUD on 3000, the live demo and `/p` on 4000. The rule lives in `server/index.ts` and stays.
- The live demo keeps working end to end: start, alert, approval, the message on `/p`, „Am ajuns”, offer, claim, QR code.
- The „Urgență” button stays reachable at all times in the participant app.
- Decorative motion must never look like crowd data. The dots on the map illustrate simulated density; decorative particles must look clearly different and never sit on the map.
- Honour `prefers-reduced-motion`. Status, alerts and „Urgență” never wait for an animation.
- Status colours (Liber / Aglomerat / Foarte aglomerat) are used only for status, never as decoration.
- The UI stays in Romanian.
- NIBIRU names, marks and map are used by team decision; contest rule Art. 9.1 must be reconfirmed before the contest. Do not copy anything from beach-please.ro (logo, photos, text, layouts).
- Big visual changes are shown first as a standalone draft in `design/schite/`, and wired into the app only after I approve them.

## 2. BRAND & IDENTITY

**Name:** FLOW — the crowd-management layer for the NIBIRU resort, Costinești.

**Urgență:** The participant's „Urgență” button is ONLY a help request to the operator. It sends the simulated zone (not the phone's real position) and shows the way to the nearest help point. It is NOT the operator's „Mod urgență”, and the request never reaches other participants. Label it accordingly everywhere.

The visual identity should communicate:
- Calm and trust, even in a crowd.
- Precision.
- Movement and flow.
- Energy.
- Community.
- Professionalism.
- Accessibility for everyone, from first-time festival-goers to regulars.

Use **https://beach-please.ro/** as the visual reference (open it yourself) to understand the festival's energy and positioning: near-black surfaces, full-bleed night photography of the crowd, oversized condensed uppercase headlines, pill buttons, marquee rows, a grain texture, subtle inset depth and one consistent ease-out curve. Use it for type scale, composition, rhythm and motion, not for its colours or fonts.

Use **https://nibiru.net/** for the colour palette (see §3).

What FLOW does for a participant:
- A live map of the resort on real data, with the status of each zone (Liber / Aglomerat / Foarte aglomerat), simulated.
- Stands with descriptions, menus and the walking route on the real alleys.
- A suggestion to move to a calmer zone, sent only after the operator approves.
- Offers only at stands in calm zones.
- „Ne întâlnim?”: a calm meeting point with friends.
- The „Urgență” button, always available.

And for the operator: the state of every zone, alerts with how many people to notify, and the approval before anything is sent.

You are free to develop a more sophisticated visual identity than the reference site.

## 3. DESIGN DIRECTION — EXTREMELY IMPORTANT

I want an app with a strong emphasis on **motion graphics and interactive storytelling**.

This is probably the most important part of the entire project.

Don't just add a few fade-in animations and call it a day.

I want intentional, meaningful motion throughout the experience.

Creative directions to explore:

- A current of light particles (the crowd as a flow) that follows the cursor or reacts to user interactions.
- The NIBIRU planets from our map, with realistic orbital movement, rotation and physics-inspired animation.
- Scroll-triggered animations that reveal content progressively.
- Sections that transition seamlessly into each other.
- Interactive typography.
- Sophisticated hover states.
- Parallax effects.
- Animated section transitions.
- Microinteractions on buttons and navigation.
- A route line that draws itself along the real alleys as the user scrolls, from a crowded zone to a calm one.
- Subtle animated backgrounds inspired by the hexagon grid, the real alley network and the sea at Costinești.

Think about how the particle current, the route line and the hexagon grid could become recurring visual elements throughout the app.

**The animations should feel intentional, fluid and premium.**

Avoid:
- Generic SaaS templates.
- Excessive glassmorphism.
- Random gradients.
- Unnecessary decorative elements.
- Cheap-looking animations.
- Overused AI-generated website aesthetics.
- Animations that compromise performance or usability.

The app should look equally impressive on desktop and mobile.

Use the apple-design skill to guide typography, spacing, hierarchy, composition, interactions and overall visual quality.

The colour palette is NIBIRU's, taken from the CSS of nibiru.net and already in `src/styles/tokens.css`:
- Background `#000`; cards `#111` and `#0a0a0a`; separator `#242424`; text `#fff`.
- Pink `#ffa0d1`: the main action (NIBIRU's primary); pink border `#ff93d9`.
- Blue `#bce7ff`: FLOW's identity (the route and the mark); purple `#c1a5fc`; gold `#ddbb63`.
- Status: Liber `#74ca3b` (NIBIRU success), Aglomerat `#f5b83d`, Foarte aglomerat `#ff6a6a` (NIBIRU danger). On the operator panel, „Liber” is grey.
- Radius 24px, pill buttons, bold uppercase headlines. NIBIRU's easing: `cubic-bezier(.25,1,.5,1)` and `cubic-bezier(.16,1,.3,1)`.
- NIBIRU's font is licensed: don't add it; the tokens use the system Helvetica.

You have creative freedom regarding typography and overall art direction within this palette. Develop a cohesive design system rather than choosing random styles.

## 4. APP STRUCTURE

I want multiple pages, not just one long landing page.

### PAGE 1 — HOME

This is the first thing a participant sees: `/p` (opened from the jury's QR code) and the phone in the HUD.

The first screen should immediately communicate what FLOW is.

Include:

**Hero section**
- An impressive visual introduction.
- Strong headline and typography.
- A visually interesting flow-inspired animation.
- Clear CTA: „Vezi harta”.
- Secondary CTA: „Descoperă NIBIRU”.
- A strong first impression.

**About / Introduction**
- Brief introduction to FLOW.
- What makes FLOW different.
- Visual storytelling rather than generic paragraphs.

**Experience / Services**
Showcase:
- Harta stațiunii, cu starea zonelor (SIMULAT).
- Standuri, meniuri și drumul pe alei.
- Oferte în zonele liniștite.
- „Ne întâlnim?”.

Use interactive cards or another creative presentation.

**Why FLOW**
Explain why someone should use it, whether it's their first festival or their tenth.

**Map CTA**
A visually prominent section encouraging visitors to open the map and find a calm spot.

**Urgență / Footer**
Include the „Urgență” button, explicitly labelled as a help request to the operator (see §2), the „SIMULAT” label and the OpenStreetMap attribution.

### PAGE 2 — HARTA ȘI STANDURILE

This is an important page.

I want a dedicated map experience where users can visually explore the resort and its stands.

Don't make it look like a boring list.

Explore a visual layout of the venue with individual stand representations. The real map already exists (`src/components/FestivalMap.tsx`, `src/map/NibiruMapDetailed.tsx`).

Users should eventually be able to:
- See the zones and their current status.
- See the stands.
- Select a stand.
- See its description and menu.
- See the walking route and the minutes on the alleys.
- See the wait at the stand, where the data exists (today only in the HUD phone).
- See an offer, when the stand is in a „Liber” zone.
- Claim the offer and get the code.
- Choose a meeting point with a friend („Ne întâlnim?”).
- Eventually pay or top up online [to confirm: FLOW has no payment flow today].

For now, build a **fully interactive frontend demo**.

Use the data the app already has (the simulation, `shared/fixture.ts`, `shared/venueInfo.ts`), and mock data only for what doesn't exist yet.

The map interface should be designed from the beginning with future backend integration in mind.

Important: The stand → route → offer flow should feel intuitive and effortless.

### PAGE 3 — POVESTEA FLOW

I want a dedicated storytelling page about how FLOW came to life. Propose in Stage 1 where it lives, respecting the per-address rule in `server/index.ts`.

This page should tell the story of our team:
- How the idea started.
- What motivated us to build FLOW.
- How the project evolved.
- What challenges we encountered.
- What we want FLOW to become in the future.

I haven't provided the actual story yet.

Therefore:
- Design the page around a compelling storytelling structure.
- Use editable placeholder content.
- Don't invent personal experiences or present fictional events as facts.
- Where you show what FLOW does, use only figures from `design/rezultate-flow-v2.md`, labelled as model results, including the ones where FLOW does worse (sales fall slightly).
- Make it visually engaging with scroll-based storytelling, photography placeholders, timelines and transitions.

The page should feel personal and authentic, not like a corporate About Us page.

### PAGE 4 — INFORMAȚII ȘI SIGURANȚĂ

Create a dedicated information and safety page with:
- The „Urgență” button.
- The help points (the medical tent, the medical point, the Help Desk; `shared/paths.ts`) on the map.
- Organizer contact placeholders.
- Location: NIBIRU, Costinești (the map already in the app, with the OpenStreetMap attribution).
- The day's programme: the one published on nibiru.net for Thursday, 15 July 2027 (the sponsor and the activity times are demo).
- Clear information about how visitors get in, around and out of the resort (gate placeholders).

Remember: „Urgență” is a help request to the operator, not the operator's „Mod urgență”.

### OPERATOR AND SIMULARE

The operator (`/live` on 4000, `/ops` in the HUD) and the Simulare (`/` on 3000) are not new pages. They get the same design system, with clarity over motion: no decorative motion on tables and alerts, and status readable at a glance.

## 5. FUTURE TECHNICAL ARCHITECTURE

FLOW will eventually run on real data and real accounts instead of the simulation.

Planned integrations:

**Supabase**
- Database.
- Authentication, if needed.
- Zone status and stand data.
- Alerts and their approval.
- Participant information.
- Offer and claim history.
- Real-time zone status updates.

**Viva Payments** [to confirm: FLOW has no payment flow today]
- Online payments.
- Offer or top-up payment flow.
- Payment confirmation.
- Payment status management.

For the current demo:
- Do NOT implement real payments.
- Do NOT require actual Supabase credentials.
- Do NOT pretend simulated crowd data is real: everything crowd-related stays marked „SIMULAT”.
- Build the frontend with realistic mock data.
- Structure the code so that Supabase and Viva Payments can be integrated later without rebuilding the entire application.

Separate UI components, FLOW logic, data access and payment logic.

Use clean, scalable architecture.

Avoid unnecessary complexity and overengineering.

## 6. TECHNICAL EXPECTATIONS

Use the existing project stack where appropriate.

If starting from scratch, use:
- React.
- TypeScript.
- Vite.
- Modern CSS / Tailwind if appropriate.
- Framer Motion or Motion for React where useful.

Prioritize:
- Component reusability.
- Clean code.
- Performance.
- Responsive design.
- Accessibility.
- SEO fundamentals.
- Smooth animations.
- Consistent design tokens.

Use proper routing for the separate pages.

Don't put the entire application into one giant component.

Make sure all navigation, buttons, interactions and animations actually work.

## 7. QUALITY BAR

I want you to approach this as a real client project with a serious creative budget.

Don't settle for the first design that works.

Pay attention to:
- Typography.
- Negative space.
- Visual hierarchy.
- Composition.
- Transitions.
- Timing and easing of animations.
- Interaction feedback.
- Mobile experience.
- Consistency across pages.

Every section should feel deliberately designed.

The first screen should have a memorable visual identity. The map experience should feel intuitive. The storytelling page should feel emotional and authentic.

**Motion design is a core part of the product, not an afterthought.**

## 8. HOW I WANT YOU TO WORK

Work in stages:

**Stage 1 — Creative direction**
Analyze the project, read the apple-design skill, develop your proposed art direction and identify any improvements you would make to my concept. Show it as a standalone draft in `design/schite/`.

If you have a better idea, explain it and ask for my feedback before making significant creative decisions.

**Stage 2 — Build the experience**
Implement the complete app, including all pages and the interactive map demo.

**Stage 3 — Polish**
Review every page and interaction. Improve animations, transitions, responsiveness, typography and visual consistency.

**Stage 4 — Final verification**
Test the navigation, the stand → route → offer flow, the live demo end to end, the mobile layout (`/p` at phone size) and the interactive elements. Run `npm test` and `npm run typecheck`.

Don't stop after creating a pretty hero section. I want the entire app implemented.

The final result should feel like a real, premium festival product with its own identity.

**One final thing: I value creativity and initiative. If you see an opportunity to make FLOW significantly better than what I've described, tell me. I would rather have you challenge my ideas than blindly follow them.**
