# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Recruiters, hiring managers, and security peers who look Ken Brown up, usually after seeing him on LinkedIn or meeting him. Their job: confirm in a few seconds who he is and what he does, then move on to his blog or LinkedIn.

## Product Purpose
kenbrown.net is Ken Brown's personal calling card: a single page that establishes who he is (a CISO focused on building trust in AI) and routes visitors to where his deeper work lives. Success means a visitor understands his role and credibility at a glance and follows a link out.

## Positioning
The canonical, first-party home for Ken Brown's name. It is a short, personal identity page, not a blog or a portfolio: the blog lives at kenbrownsecurity.com.

## Operating Context
Visitors arrive from LinkedIn, a search for his name, or a link shared after a meeting, often on a phone. They leave for kenbrownsecurity.com (blog), LinkedIn, X, or Flickr.

## Capabilities and Constraints
- One page. Future work should keep it a single page, not plan for resume, talks, writing, or photo sections.
- Astro site deployed to Cloudflare Workers (existing codebase).
- The blog stays on kenbrownsecurity.com; this site links to it rather than hosting posts.

## Brand Commitments
- Name: Ken Brown.
- Tagline: "Helping to build trust in AI".
- Role: Fractional CISO and Principal, Ken Brown Consulting (since July 2026), with 22+ years in security leadership (CISO at Smartlinx; earlier Deloitte, KPMG, IBM, Comcast NBCUniversal).
- AI work: red-team evaluations for frontier AI labs; contributor to the CoSAI AI Security Risk Governance workgroup. Facts come from Ken's master resume; keep the caregiving gap off the page.
- No contact or hire button.
- Credentials shown: CISSP and ISSEP. Do not list PMP.
- His Mount Rainier photo, cropped, with all metadata stripped (`public/images/ken-rainier-560.webp`, `-1120.webp`, `-560.jpg`). Never ship the camera original: it carried GPS data.
- Outbound links: kenbrownsecurity.com, LinkedIn (linkedin.com/in/kenfbrown), X (@KenBrownLLC), Flickr (flickr.com/photos/ken-b).

## Evidence on Hand
- Bio copy and credentials in `src/pages/index.astro`.
- Photos: `public/images/ken-rainier-*` (in use), `public/images/ken-brown-profile.webp` (unused).
- No talks, press, testimonials, or quotes are available. Do not invent any.

## Product Principles
1. Identity in seconds: who he is and what he does must land before any scrolling.
2. Route, don't host: the page's job ends when a visitor follows a link to his deeper work.
3. Credibility through fact: state real role, experience, and credentials; add no unverified claims.
4. Stay one page.
