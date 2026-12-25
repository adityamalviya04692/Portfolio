# Animation implementation

Implemented:

- Actual hero-image/font loading curtain with timeout fallback; animated initials.
- Staggered name-letter entrance and continuous orange/blue gradient shift.
- Scrambling section labels, rerun on hover.
- Hero scene entrance, pointer-reactive perspective tilt, moving sticker and note.
- Scroll-driven hero shrink, tilt, fade and rounded transition into blue scene.
- Sticky personalized avatar stage, scroll-driven scan beam, bottom-up cyan hologram, scanlines, grid and particles, glowing portal rings, 000–100 scan progress, staged identity/skills/impact callouts.
- Spring-following navigation indicator and page-reading progress.
- Viewport-triggered staggered section reveals with blur/slide.
- Count-up outcome metrics.
- Animated professional-experience diagrams, chart bars, data arrows and API status.
- Height/opacity animated accessible accordions.
- Original Moriveda image carousel with fade/scale, hover action, pointer tilt.
- Animated case-study dialog entrance/exit, native modal focus containment, Escape/backdrop/close dismissal.
- Button/link underline and icon motion, social hover bounce, skill-chip lift.
- Optional generated Web Audio click sounds, off by default. No copied music.
- Persistent pause-motion control and system prefers-reduced-motion support.
- Living hero desk: he types, sips coffee, stretches, re-pins a sheet, walks off across the page and comes back when the visitor does (see below).

The hologram is a layered, scroll-animated identity sprite. The reference's exact skeletal walk, chair exit, limb movement and true 3D camera orbit are NOT implemented: those require a rigged 3D avatar, not a single generated image. No claim of exact WebGL parity is made.

## Living hero desk

`src/components/LivingDesk.tsx` stacks two things: the room (`.ld-room`: the illustration, the desk without him, plant, pinned sheets, screens, lamp, window moonlight and fairy lights) and, always in front of it, Aditya and his chair on one canvas (`.ld-film`). The canvas reaches past the left edge of the page, and the headline sits above it. Three helpers drive it:

- `deskDirector.ts` decides what happens. While the desk is in view he works in rounds: type, sip, then a stretch, a look at the board, re-pinning a sheet, a smile at the visitor or a short walk. Scrolling away sends him out ("BACK IN A MINUTE."); scrolling back, or returning to the tab after 8 seconds, brings him in smiling ("OH, YOU'RE BACK!").
- `deskFilm.ts` plays him. Every clip in `public/assets/living/film/` starts and ends in one of two shared poses, facing the visitor or typing. The next clip is decoded in advance and starts a quarter of a second before the current one ends, so there is no pause and no still picture between them. `leave` takes over in a tenth of a second and opens straight into the turn of his head, so his old face never lies over the new one. When nothing is due he idles or types on. The canvas has the screen's own resolution.
- `deskScreens.ts` draws both monitors live: code that is typed while he types and runs while he does not, and a pipeline that alternates with a dashboard.

Where the footage skipped a step (twice in `turn`, once in `idle`), one in-between frame evens the movement out. Clips are H.264 at 24 fps: a picture 1080 px tall with its transparency underneath at the same size, so his outline is as fine as the picture. The picture holds his plain colours, carried a little past his outline so that compression finds no hard edge there. Laid over `living/room.webp` it gives back the original footage. At the desk his hands are cut out separately and laid, with their own soft shadow, over the room's own keyboard, mouse and mug, so nothing dark from the filmed desk clings to his fingers. In the walks nothing of the room comes along at his edges, because he leaves it. Seated clips are 960 px wide. The two walks (`back`, `leave`) are 1920 px wide and start 886 illustration pixels left of the desk. `film/small/` holds the same clips at two thirds of the size for phones. `WALK_IN` and `WALK_OUT` in `deskFilm.ts` say where he is at each moment, so a walk starts or ends exactly at the page's edge. Measure them again if a walk is replaced.

The objects that move on their own (shelf, desk, pinned sheets) are cut from the illustration with the outlines in `livingDesk.json`. What lies behind them is in `workspace-aditya-plate.webp`, retouched by hand so that wall is filled from wall, wood from wood and cork from cork. `scripts/make_living_plate.py` made its first version; running it again would overwrite that.

The room's night lighting is CSS. The shader repeats it on him from the same opacities (`.ld-night`, `.ld-night-light`), and where he steps out of the room it lets him go dark: moonlight falls softly on the side facing the page's moon, and a little lamplight stays on his back until he is out of reach. His white shoes and shirt are toned down there too, so they don't glow. There is no outline.

The mug is one solid 3D render with its handle towards him, and it is the same mug in the illustration, the empty room and the `sip` clip. The filmed mug bent and changed its handle in the air, so it was taken out; the render follows its path and sits behind his filmed fingers.

The generated footage shook by about a pixel in places. Each frame is put back by the share of that shake he has too, measured on a monitor nobody touches.

The sheet he re-pins in `pin` is the illustration's own note, on the illustration's own cork. Only his hand comes from the footage, so the sheet has no patch of filmed board around it.

Every seated clip starts and ends in one of two shared poses (`seat` and `desk`), each a real frame. A clip moves out of its pose and back into it along his own movement; a change of gaze happens inside a blink.

The pinned sheets (`living/note-*.webp`) are cut along their true outlines with their own shadow. They hang from their pins and swing like damped pendulums when flicked.

The clips were generated in Google Flow from the site's own illustration, then colour-matched and cut out. With reduced motion or paused animations the illustration stays still and no clips are loaded. With data saver on, without WebGL, or if a clip cannot play, the illustration keeps its own small CSS movements.

## Avatar asset

`public/assets/aditya-standing.png`: generated with the built-in image tool using the user's supplied portrait as identity reference. Solid-black additive-compositing sprite; no transparency claim. Uses CSS screen blending and luminance masking in the hologram scene.

Initial prompt: Create a full-body, front-facing avatar preserving the supplied portrait's facial features, wavy black hair, trimmed beard, navy blazer, pale blue shirt, navy trousers and off-white sneakers; arms relaxed; full silhouette visible. The transparent-background attempts returned painted checkerboards, so the final edit preserved the person and replaced the background with pure black for additive compositing.

Final edit prompt: Preserve the exact full-body man, pose, face, clothing, proportions, and framing. Replace every checkerboard background pixel with a uniform pure solid black #000000 background. Do NOT output transparency or checkerboard. Solid pitch-black studio backdrop throughout, no floor or shadow. Man remains fully visible in the existing lighting, unchanged. This is a website additive-compositing sprite, black background essential.
