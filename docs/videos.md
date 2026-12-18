# Intro and login videos (made with Higgsfield)

The website already has places for two short videos. Until the files exist,
it shows its own CSS animations instead, so nothing breaks without them.

| File (put it here) | Where it plays | When |
|---|---|---|
| `web/frontend/public/videos/intro.mp4` | Full screen, the first time someone opens the shop | Once per browser, at most 10 seconds, with a "Skip intro" button |
| `web/frontend/public/videos/login.mp4` | The picture panel beside Log in and Create an account (wide screens) | Loops while the page is open |

Both play muted, and never for people whose system asks for less motion.

## How to make them

1. Open https://higgsfield.ai, sign in with your own account and choose a
   video model (image-to-video or text-to-video).
2. Paste a prompt from below. Make a few versions and pick the best.
3. Download as MP4 and save it with the exact file name above.
4. Keep each file small, so the shop still opens fast on a phone:
   - intro: 4-6 seconds, under 3 MB
   - login: 6-10 seconds, under 4 MB, start and end on the same frame so the
     loop is smooth
   - 1920x1080 (16:9), no sound needed (it is muted)
5. Check them: run the site, open it in a private window (the intro shows
   only once per browser) and open the Log in page on a wide screen.

The video files are not secret, so they can be committed. If they are large,
ask your mentor first (git keeps every version of a big file forever).

## Prompts

### intro.mp4: the logo is printed

> Macro shot of a 3D printer nozzle printing a small orange cube-shaped box
> logo layer by layer on a clean white print bed. Warm soft studio light,
> shallow depth of field, slow push-in camera. The last layer finishes and
> the camera settles on the finished orange box. Minimal, premium product
> commercial style, white and warm orange colours, no text, 5 seconds.

### login.mp4: calm workshop loop

> Slow cinematic loop in a small bright 3D printing workshop. A 3D printer
> prints an orange plant pot; fine filament layers build up, the print head
> glides smoothly. Finished printed items (a phone stand, a small vase, a
> desk organiser) sit softly out of focus in the background. Warm daylight,
> orange and teal colour accents, gentle camera drift, no people, no text,
> seamless loop, 8 seconds.

Tips: if a result shows text or a brand logo, generate it again (the site
shows the store name itself). Darker videos work best on the login panel,
because the white text sits on top of it.
