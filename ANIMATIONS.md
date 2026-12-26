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
- Living hero desk: he types, sips coffee, stretches, re-pins a sheet, walks off across the page and comes back when the visitor does. A click on the pinned resume makes him throw it to the browser's download button (see below).

The hologram is a layered, scroll-animated identity sprite. The reference's exact skeletal walk, chair exit, limb movement and true 3D camera orbit are NOT implemented: those require a rigged 3D avatar, not a single generated image. No claim of exact WebGL parity is made.

## Living hero desk

`src/components/LivingDesk.tsx` stacks two things: the room (`.ld-room`: the illustration, the desk without him, plant, pinned sheets, screens, lamp, window moonlight and fairy lights) and, always in front of it, Aditya and his chair on one canvas (`.ld-film`). The canvas reaches past the left edge of the page, and the headline sits above it. Three helpers drive it:

- `deskDirector.ts` decides what happens. While the desk is in view he works in rounds: type, sip, then a stretch, a look at the board, re-pinning a sheet, a smile at the visitor or a short walk. Scrolling away sends him out ("BACK IN A MINUTE."); scrolling back, or returning to the tab after 8 seconds, brings him in smiling ("OH, YOU'RE BACK!"), a little quicker than on his own walks. A browser may refuse to start a clip while the tab is hidden, so `onSight` asks for it again as soon as the tab is back.
- `deskFilm.ts` plays him. Every clip in `public/assets/living/film/` starts and ends in one of two shared poses, facing the visitor or typing. The next clip is decoded in advance and starts a quarter of a second before the current one ends, so there is no pause and no still picture between them. `leave` takes over in a tenth of a second and opens straight into the turn of his head, so his old face never lies over the new one. When nothing is due he idles or types on. The canvas has the screen's own resolution.
- `deskScreens.ts` draws both monitors live (see "What is on his screens").

Where the footage skipped a step (twice in `turn`, once in `idle`), one in-between frame evens the movement out. Clips are H.264 at 24 fps: a picture 1080 px tall with its transparency underneath at the same size, so his outline is as fine as the picture. The picture holds his plain colours, carried a little past his outline so that compression finds no hard edge there. Laid over `living/room.webp` it gives back the original footage. The keyboard, mat, mouse and mug on the page are the filmed ones, so where his fingers touch them the film and the page show the same thing: no second edge, no dark scraps between his fingers and no jump when a hand arrives or leaves. Near the wall, the desk, the keyboard and the mouse, his edge is therefore the filmed one, minus the pale glow the footage had around him. Before the screens, whose picture the page draws itself, he is cut along a smooth line with his own colours right up to it. Each frame holds only what differs from the empty desk: him, and the soft shadow of his hands. In the walks nothing of the room comes along at his edges, because he leaves it. Seated clips are 960 px wide. The two walks (`back`, `leave`) are 1920 px wide and start 886 illustration pixels left of the desk. `film/small/` holds the same clips at two thirds of the size for phones. `WALK_IN` and `WALK_OUT` in `deskFilm.ts` say where he is at each moment, so a walk starts or ends exactly at the page's edge. Measure them again if a walk is replaced.

The objects that move on their own (shelf, desk, pinned sheets) are cut from the illustration with the outlines in `livingDesk.json`. What lies behind them is in `workspace-aditya-plate.webp`, retouched by hand so that wall is filled from wall, wood from wood and cork from cork. `scripts/make_living_plate.py` made its first version; running it again would overwrite that.

The room's night lighting is CSS. The shader repeats it on him from the same opacities (`.ld-night`, `.ld-night-light`), and where he steps out of the room it lets him go dark: moonlight falls softly on the side facing the page's moon, and a little lamplight stays on his back until he is out of reach. His white shoes and shirt are toned down there too, so they don't glow. There is no outline.

The mug he lifts in `sip` is the one that stands on the page, tinted to the illustration's orange. While it is in his hand the film covers the page's mug with bare desk, and the steam fades out until it is back (`ld-steam-lifted`).

The generated footage shook by about a pixel in places. Each frame is put back by the share of that shake he has too, measured on a monitor nobody touches.

The sheet he re-pins in `pin` is the illustration's own note, on the illustration's own cork. Only his hand comes from the footage, so the sheet has no patch of filmed board around it.

The desk comes to life behind the loading curtain. The illustration is the film's own first frame (the `seat` pose), so nothing shifts when the film fades in over it. The curtain waits for that moment (`onSettled` completes the `desk` task), at most as long as it waits for anything else. He idles until the curtain is up, then `reveal()` lets him greet the visitor, and the other clips start to download. `.ld-alone` marks the desk without film: only then do the illustration's own breathing, nodding and typing run.

Every seated clip starts and ends in one of two shared poses (`seat` and `desk`), each a real frame. A clip moves out of its pose and back into it along his own movement; a change of gaze happens inside a blink.

The pinned sheets (`living/note-*.webp`) are cut along their true outlines with their own shadow. They hang from their pins and swing like damped pendulums when flicked.

The clips were generated in Google Flow from the site's own illustration, then colour-matched and cut out. With reduced motion or paused animations the illustration stays still and no clips are loaded. With data saver on, without WebGL, or if a clip cannot play, the illustration keeps its own small CSS movements.

### What is on his screens

Every page is laid out flat and projected onto the glass of its monitor (`LEFT`, `RIGHT`). The pages follow his hands picture by picture: `deskFilm.ts` reports every picture of him it draws (`onPicture`), and the monitors draw what belongs to it in the same frame.

- `KEYS` lists the pictures of each clip in which one of his fingers has come down on a key. Each is worth one character. When his fingers rest, nothing is written, and a slow or paused film slows or pauses the code with it.
- `MOUSE` says when his hand is on the mouse in `type`: the pointer moves while his hand does, clicks while his finger does, and goes away once he types again.
- Both were measured from the movement of his fingertips. Measure them again if one of these clips is replaced.

| Moment | Left monitor | Right monitor |
| --- | --- | --- |
| types (`turn`, `type`, `sip`) | code, a character a key | |
| clicks (`type`) | the file the alert is about, or the next one when this one is nearly written | otherwise the other page: pipeline or Azure portal |
| last key before the cup (`sip`) | runs the query: its results come in | a Power BI report that refreshes |
| last keys before he turns away (`unturn`) | opens the terminal, types the command, enter | the job run, or the pipeline if he goes on to look at the board |
| one hand on the keys (`idle`) | a short command in the terminal | |
| first key back at the desk (`turn`) | closes the terminal | |
| is about to type again | | an alert, which waits for his click |

- Only what a computer does by itself moves by itself: a run and its logs, results, a report that refreshes, alerts.
- When a page changes, the window stays, the old content fades out and then the new one comes in. A turn that has begun is always seen through.
- The first picture is still the illustration's own screens; the live ones fade in over them. Without film (`leave()`) code is written and the pages go round by themselves.
- The code fits the glass at 30 characters a line. Tables, numbers and alerts are made up.

### The pinned resume

The resume on the board is a real download link (`.ld-resume`), marked by a ring on its printed button and a label. After a click he takes the sheet down, throws it towards the browser's download button, draws a new one from his jacket, pins it up and sits down again.

- The file downloads when the thrown sheet leaves the window. It comes anyway if he takes longer than 12 seconds, if the desk is scrolled out of view, or if the film cannot play. With reduced motion the link simply downloads. Clicks while he is on his way are ignored.
- He does not finish the clip he is in. `data/deskWays.json` lists the moments at which he looks almost the same in two clips; he quickens his pace to the next one and carries on in the other clip. `ways.webp` holds the movement between the two pictures, so one is moved towards the other while they cross over. From the keyboard he goes by `reach`, from getting up by `rise`, from walking in by `arrive`, from sitting down by `lower`. On his way out he turns round in `about` and walks back in with `back`, so he never sits down first.
- `STEPS` in `deskFilm.ts` keeps his feet where they land in `about` and `back`. Each way also says how far aside the next clip is played. Measure both, and the ways, again if one of these clips is replaced.
- `SHOWN` hides what lies ahead of him in `back`. That clip still holds traces of the desk and the chair's wheels, and `STEPS` would slide them across the floor beside the real ones.
- `about` and `arrive` were filmed with a pause at the turn and at the first step. Those pictures are run through faster in the files themselves, so the walk home does not stop and start.
- `deskThrow.ts` takes over in the picture in which his hand is empty: the same sheet (`living/sheet.webp`) in the same place, turn and speed, on a canvas over the whole page. `FROM` says where he lets go; measure it again if `resume` is replaced.

## Avatar asset

`public/assets/aditya-standing.png`: generated with the built-in image tool using the user's supplied portrait as identity reference. Solid-black additive-compositing sprite; no transparency claim. Uses CSS screen blending and luminance masking in the hologram scene.

Initial prompt: Create a full-body, front-facing avatar preserving the supplied portrait's facial features, wavy black hair, trimmed beard, navy blazer, pale blue shirt, navy trousers and off-white sneakers; arms relaxed; full silhouette visible. The transparent-background attempts returned painted checkerboards, so the final edit preserved the person and replaced the background with pure black for additive compositing.

Final edit prompt: Preserve the exact full-body man, pose, face, clothing, proportions, and framing. Replace every checkerboard background pixel with a uniform pure solid black #000000 background. Do NOT output transparency or checkerboard. Solid pitch-black studio backdrop throughout, no floor or shadow. Man remains fully visible in the existing lighting, unchanged. This is a website additive-compositing sprite, black background essential.
