# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Recruiters, hiring managers, and security peers who look Ken Brown up, usually after seeing him on LinkedIn or meeting him. Their job: confirm in a few seconds who he is and what he does, then move on to his blog or LinkedIn.

## Product Purpose
kenbrown.net is Ken Brown's personal site: a home page that establishes who he is (a CISO focused on building trust in AI) and routes visitors to where his deeper work lives, plus his personal content (trip reports with route maps, and the Flourishing Flashcards study deck). Success means a visitor understands his role and credibility at a glance, and personal content stays separate from the security brand.

## Positioning
The canonical, first-party home for Ken Brown's name and his personal writing. Security and AI writing lives at kenbrownsecurity.com; trips and other personal content live here.

## Operating Context
Visitors arrive from LinkedIn, a search for his name, or a link shared after a meeting, often on a phone. They leave for kenbrownsecurity.com (blog), LinkedIn, X, or Flickr.

## Capabilities and Constraints
- Home page plus personal sections: Trips (moved from kenbrownsecurity.com in Dec 2026) and the Flourishing Flashcards page. No resume, talks or security writing here.
- Astro 7 site deployed to Cloudflare Workers as static assets (Workers Builds deploys main).
- Same Editorial-Technical design as kenbrownsecurity.com (paper, ink, oxblood; Source Serif 4, Source Sans 3, Source Code Pro, self-hosted).
- Security and AI writing stays on kenbrownsecurity.com; this site links to it.

## Brand Commitments
- Name: Ken Brown.
- Tagline: "Helping to build trust in AI".
- Bio: Chief Information Security Officer with 22+ years of experience; strengths in AI-driven operations, application security, zero-trust architectures, cloud protection, compliance, and risk management.
- Credentials shown: CISSP and ISSEP. Do not list PMP.
- His photo at Mount Rainier (`public/images/ken-rainier-*`, metadata stripped).
- Outbound links: kenbrownsecurity.com, LinkedIn (linkedin.com/in/kenfbrown), X (@KenBrownLLC), Flickr (flickr.com/photos/ken-b).

## Evidence on Hand
- Bio copy and credentials in `src/pages/index.astro`.
- Photos: `public/images/ken-rainier-*`, `public/images/ken-brown-profile.webp`.
- No talks, press, testimonials, or quotes are available. Do not invent any.

## Product Principles
1. Identity in seconds: who he is and what he does must land before any scrolling.
2. Route security work out: security and AI writing is linked, not hosted.
3. Credibility through fact: state real role, experience, and credentials; add no unverified claims.
4. Keep personal content here and out of kenbrownsecurity.com.
