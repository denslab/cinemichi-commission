# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Visitors:** people who want to commission photography or videography, or collaborate, and want to see what Cinemichi Production's people have shot before they get in touch. They browse all work or one person's work.
- **Members (admins):** five photographers/videographers of Cinemichi Production: Deny, Vincent, Audie, Richie and Daud. Each signs in with Google and manages only the works under their own name.

## Product Purpose

A showcase of commission and collaboration work in photography and videography by Cinemichi Production. Success: a visitor can browse everything or one member's work quickly, with photos shown in HD, and members can publish new work without a developer.

## Positioning

The work is grouped by the person who made it. A visitor chooses a photographer by their actual output, not a generic studio portfolio.

## Operating Context

- Members upload originals through Telegram Drive into a Telegram channel; the site makes web renditions and lists them (see docs/ARCHITECTURE.md).
- The admin panel sits behind a lock icon in the navbar; sign-in is Google only, limited to the five members.

## Capabilities and Constraints

- Tabs on the home page: All, Deny, Vincent, Audie, Richie, Daud.
- Permissions: each member edits only their own works. No super-admin role was requested.
- UI language: English.
- Undecided: admin panel features, work detail page, video presentation (embed vs hosted), contact/booking flow.

## Brand Commitments

- Name: "Commission", with "by Cinemichi Production" beneath it. Footer credit: Denslab Project.
- Built with the Dens-UI component library, including Dens-UI Pro components.
- Palette pinned by the user (three colours only): Tiffany blue #81D8D0, slate graphite #28323B, lychee white #FEFFEF.
- Minimalist.

## Evidence on Hand

No real photos, clients, testimonials or numbers are in the repo yet. Placeholders must stay visibly placeholders; never invent clients or claims.

## Product Principles

1. The work leads; the interface steps back.
2. Each member's work is easy to find under their own name.
3. HD photos without wasting bandwidth.
4. Three colours, no more.

## Accessibility & Inclusion

WCAG 2.1 AA contrast for text, keyboard-operable tabs and login, visible focus, respects prefers-reduced-motion (Dens-UI defaults).
