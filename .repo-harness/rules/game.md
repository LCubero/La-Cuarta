# Game Rules

Load when: changing physics, rendering, interface, controls, art, audio, or saved state.

## Physics

- SI units at real scale, fixed timestep, never tied to the display refresh rate.
- Colliders are simple shapes in code; the coin is a true cylinder with a rounded rim, never a polygon prism.
- What moves (ball, cart) follows a pure function of time that the screen and the physics share: the same throw at the same moment always ends the same.
- Never fake an outcome: no hidden nudges, magnets, or forced landings. Tune materials and the solver instead.
- Change a physics constant only with a before/after measurement of tunneling, on-edge rests, and settling time.
- Game rules live in pure functions tested without a browser. `docs/reglas.md` owns the rules.

## Rendering And Performance

- First load budget: 3 MB transferred. Target 60 fps on the reference phone; headless browsers never measure it.
- The coin must stay distinguishable from the floor in every view. Move the camera before scaling the coin. Only the coin to reach is drawn larger, and only while aiming; its circle always shows the true cuarta.
- Pause stops physics, animation, and sound; elapsed time is discarded on resume.

## Art And Content

- Coins are fictional: no real coin design, coat of arms, or "BCCR". No betting, real money, or prizes. Stars won by playing may be spent on looks only: never on anything that changes a throw, and never taking away what was won.
- Label a tradition as documented, recalled, or house rule. Never present a house rule as official.
- Editable originals stay outside the player's download.
- Learn from unlicensed or copyleft repositories; never copy their code.

## Controls

- Every action works with touch, mouse, and keyboard. Respect reduced motion. Start muted.

## Interface

- Before designing, research similar games and interfaces (web, GitHub, images) for ideas.
- Keep it friendly, ordered, aligned, and readable: consistent margins and spacing, nothing overlapping or touching, no layout jumps.
- One visual language: what can be moved has yellow arrows; what cannot is grey or has none. Yellow arrows mean nothing else: the coin to reach has one red and white circle on the floor, and no other mark.
- Every number on screen carries its name, and every button says where it leads.
- Any wait (rival, flight, result) ends with a tap, a click, or space. Skipping never changes the outcome.
- Heavy first-time work happens while loading, never during a throw. Check it with a throttled CPU.
- Measure in the browser, never assume: alignment, overflow, overlap, layout shift, and WCAG AA contrast, on phone, tablet, laptop, and large screens, in portrait and landscape.
- Cover the main browser engines (Chromium, WebKit, Firefox). Name every device or system not tested; emulation is not a real device.
