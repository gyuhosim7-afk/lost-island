# UI unslop plan (standard: DESIGN.md + unslop 9 passes)
Direction: no redesign. Unify to DESIGN.md tokens. Gold accent only focus/selection. Buttons >=32px. 2/4/8px grid. Copy 반말 "~다.", no emoji, keep-all. Images: no empty boxes, no hard-edged unmatched images, no text baked in images, empty slots look intentional.
Ownership (disjoint):
- U1 css/style.css only: tokens, spacing grid, button/input sizes (.mini>=32), slot/empty-slot look, focus/hover/active/disabled states, motion (no pulse/glow), scrollbars.
- U2 js/ui.js only: inventory/craft/build/dex/research/map/settings/store panels markup+copy, empty states, icon box alignment, stray hex colors -> CSS vars. May add classes; tell U1 via report only (U1 does not wait).
- U3 index.html + new css/title.css + js/tutorial.js + js/update.js + js/net.js: title screen, HUD markup, toasts, tutorial copy, update/net messages, empty/loading states.
- U4 js/petui.js css/pets.css js/blocks.js js/jewel.js: pet/base/block/jewel UI consistency with DESIGN.md, stray colors.
- U5 canvas HUD in js/render.js (HUD/minimap/bubbles/labels only) + js/fx.js text: color/font/spacing consistency, floating text, no glow. Do not touch world drawing.
Rules all: no commit/push; node --check; own port; git checkout -- jw_*.png; rm -rf undefined; report <=12 lines, terse.
Then: R1 review (read-only), D1 debug sweep, integrate, deploy.
