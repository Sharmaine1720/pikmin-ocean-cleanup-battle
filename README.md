# Pikmin: Ocean Cleanup Battle

Two students share a landscape smartboard and race to clear the ocean. Designed for Grade 4–6 English learners, the activity practices recognizing everyday waste and matching it to four English recycling labels.

## Before class

Use a current Chrome or Edge browser in landscape. Choose **Full Screen** or use the browser's fullscreen command. Check **Sound On** and the classroom volume. No microphone, account, backend or external libraries are needed.

1. Open **Multi-Touch Test**. Hold a finger on red and press blue with a second finger. Both panels should stay active with distinct IDs and show **MULTI-TOUCH DETECTED!**
2. Release and tap both sides repeatedly. Check that both totals increase and active counts return to zero. A mouse or alternating taps cannot confirm multi-touch.
3. Select **Home**, then **START**. Both teams start on GO.

True simultaneous input requires the board, touch drivers, operating system and browser to expose independent touch pointers. Test on the actual classroom board. If only one ID appears, check the board's USB touch connection, enable multi-touch in its drivers, disable conflicting system gestures and try a local browser instead of a mirrored or remote session. A mouse works for practice.

## How to play

Red plays left and blue plays right. Each side gets the same shuffled layout. Tap any trash item, wait for the three swimmers to lift it, then tap the matching bin. A wrong choice allows unlimited retries. Only completed deposits score.

| Bin | Items |
| --- | --- |
| Plastic | Water bottle, shampoo bottle |
| Paper | Newspaper, cardboard box |
| Metal | Soda can, tuna can |
| Glass | Juice bottle, jam jar |

Rescue the starfish at 2, jellyfish at 5 and clownfish at 8. The first team to finish wins. The clock keeps running for the other team. Finishes within 50 milliseconds tie. **Finish Round** compares completed deposits if neither team finished. Unfinished missions have no completion time. **Restart Round** reshuffles. **Home** leaves the round. Confirmation dialogs do not pause the clock.

## Run and publish

For local testing, run `python3 -m http.server 3000` in the repository root and open the local server on port 3000. Serve over HTTP or HTTPS to match GitHub Pages.

1. Commit the root files and the assets tree including sprites. Push or merge the game into `main` on GitHub.
2. In **Settings → Pages**, under **Build and deployment**, select **Deploy from a branch**.
3. Select **main** and **/ (root)**, then **Save**.
4. Wait for the Pages deployment to succeed and open **Visit site**. The default address is `https://sharmaine1720.github.io/pikmin-ocean-cleanup-battle/`.
5. If the site returns 404, check the deployment status and confirm that index.html is at the published root. If loading reports an image error, check the exact case and path in the published branch. Hard-refresh after updates.

## Files and processing

- `index.html` contains the stage, controls and confirmation dialog.
- `style.css` handles the responsive layout and effects.
- `script.js` prioritizes the homepage, preloads sprites, tracks input, animates each team and generates Web Audio tones.
- `assets/backgrounds/` contains three unmodified scenes.
- `assets/pikmin/` and `assets/sea_creatures/` contain two divers and three animals.
- `assets/assets/trash/` and `assets/assets/bins/` contain eight items and four bins. The repeated assets directory is intentional.

- `assets/sprites/` contains 17 transparent WebP files generated from the original objects.

Keep the original 20 JPGs and the generated sprites in the repository. The homepage loads first. The game then downloads the other two backgrounds and all sprites in parallel. Pressing START early queues the round until all images are decoded.

Only when changing object artwork, run `python tools/sprites.py` with Python Playwright and Chromium installed, then commit the regenerated sprites. The offline Canvas helper removes edge-connected near-black or near-white pixels, crops margins and scales to at most 320 pixels. No build step is needed for GitHub Pages.

Pointer down assigns each pointer ID to its original panel. Pointer up, cancellation and window blur clear tracking. Each side has its own action state, movement, cargo, feedback, score and completion time. Both use the same animation frame clock. Extra taps during pickup or deposit cannot double-score.

## Verification and limits

Headless Chromium with Playwright loaded all 20 images. Visual checks covered the home artwork, transparent sprites, bins and results. Layout assertions passed at 1920×1080, 1366×768 and 1024×768. Fullscreen entry and exit and sound toggling passed.

Simulated browser touches and Pointer Events covered simultaneous selections and deposits, a held first touch, non-primary input, mixed actions, overlapping swimming and depositing, wrong-bin independence, rapid repeats, cancellation and the diagnostic screen. Complete rounds exercised all eight classifications, the 2/5/8 rescues, continuing after a winner, a tie, early finish, replay and reset. The 50 ms boundary was checked separately.

Physical smartboard input, speaker output, branded Chrome and Edge, and the published Pages site still need device or deployment checks. Performance depends on the classroom computer. Use landscape mode and reset browser zoom if controls look crowded.
