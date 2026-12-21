---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/login/page.tsx"]
---

# Home (src/app/page.tsx) and Login (src/app/login/page.tsx)

Scope: placeholder sketch of the public home and the admin login. Mode: Experience (home), Operate (login). Fidelity: minimal placeholders, no real photos; data, auth and the admin panel are not wired.

Audience and job: prospective clients browse all work or one member's work; members reach the admin sign-in behind the lock.

## Direction contract

THESIS: The gallery is a file folder. Six name tabs sit on one graphite folder; the active tab is the front folder, joined to the panel that holds the work. Refuses the category default of a pill filter row over a white grid.

OWN-WORLD: Three colours only, as interlocking rounded blocks like the user's palette sheet: a Tiffany slab carries the title, the graphite folder carries the work, lychee white is the ground. Dens-UI components (Smart Navbar pill, Animated Tabs, Masonry Feed, Button) in Figtree, large radii, no other hues.

STORY: Visitors see the studio name, pick a person by name, and scan that person's work; the tab marker slides to the chosen name and the folder's contents change.

FIRST VIEWPORT: Dens-UI pill navbar (wordmark left, lock icon right). Tiffany slab: "Commission" at display scale in graphite, "by Cinemichi Production" small at its bottom-right. Folder tabs All/Deny/Vincent/Audie/Richie/Daud directly above the graphite panel; the first row of placeholder tiles visible above the fold on a 900px-tall desktop.

FORM: Pinned by the user; signature interaction: the graphite folder tab springs between names and its feet flare into the panel. seed: none (pinned) "website minimalis dengan aturan 3 warna ... 6 tab seperti folder ... header simple bertuliskan Commission dan tulisan kecil di pojok kanan bawah ... by Cinemichi Production ... navbar khas simple dens-ui ... tombol login hanya menampilkan icon gembok ... Sign in with Google"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Open decisions
Work detail page, admin panel, video presentation, dark mode, real counts and content.

## Revision 2026-12-21 (user)

The user replaced the folder look with a layout improvised from a reference sheet (a Swiss-style spec dashboard: hairline-ruled square panels, large medium-weight title, a solid accent data block with small grey labels over big figures) and asked for no radius anywhere. This supersedes OWN-WORLD and FORM above: square cells split by hairlines, the Tiffany index block holds the selected member's figures, the graphite cell marks the active tab, still only the three pinned colours. `border-radius: 0` is enforced globally in src/styles/theme.css.
