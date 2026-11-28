# Sarah's Cupcake Party

A tiny wordless web game: Sarah the bunny wakes up, gathers cupcake ingredients,
invites the animals and throws a party. No text, no timer, no way to fail.

## Play

- **Online (public):** https://dlobser.github.io/bunny-cupcake-party/ (GitHub Pages; works with touch, keyboard and joysticks).
  Pushing to `main` updates it within a minute or two.
- **Online (private claude.ai copy):** https://claude.ai/artifact/KPhvfuvsCrFd3EbShFVL76, built from `publish.html`
  (same `js/` files). The joystick may not work there, because the hosting frame can block gamepads.
- **Desktop:** open `index.html` in Chrome or Edge, or run a local server:
  `python -m http.server 8765` and open http://localhost:8765
- **Phone/tablet (same Wi-Fi):** run the server above on the PC, then open
  `http://<your-PC-IP>:8765` on the phone. The first tap goes full screen.

## Controls

| Input | How |
|---|---|
| Thrustmaster joystick / any gamepad | Push the stick (hat switch and d-pad work too). Press any button once if the browser hasn't noticed the stick yet. |
| Keyboard | Arrow keys or WASD |
| Phone / mouse | Press anywhere and drag; a joystick appears under the finger |

The top-left buttons toggle sound and full screen.

## The story

0. A wordless splash picture (Daddy, Sarah and Mommy with a tray of cupcakes). Tap, click, press a key or a button to dismiss it.
1. Sarah sleeps; any push wakes her. Mommy shows a picture list (flour, olive oil, egg, milk).
2. Porch flour, olive tree (shake → oil), chickens (egg), cow (milk). Bumping animals gives them a party balloon.
3. Mommy bakes. Then each friend joins a conga line: turtle (rides in the basket), goose (flaps out of the pond), dog, alpaca, alligator (big grin), fox (pops out of the pumpkin), chickens, cow.
4. Party in the kitchen with everyone, Daddy included: party hats, a big hug from Daddy, cupcakes, and a final table photo of Sarah and Daddy with drinks.
   The animals dance the whole time: hops, spins, backflips, wiggles, squash-and-stretch, shimmies, leans and moonwalks,
   plus moves they all do together (a group backflip, "the wave" from left to right, a group spin and a group moonwalk).
5. Right after the party, night falls. Mommy and Daddy head to the bedroom, the arrow leads Sarah to the big bed (if the child stops for 4 seconds she walks there by herself), and all three climb in and fall asleep together while the animals curl up around the bed. Then a new day starts.

### The secret: a trip to the moon

All the way in the top-right corner, past the alpaca, is a rocket (no arrow points to it).
Walk into its door and it rumbles, blasts off, and flies through space to the moon (about 5 seconds).
If animal friends are following Sarah, one of them (picked at random) hops in too and waves from the little top window.
On the way up, that friend shows in a big porthole next to the rocket. If more than one friend is following, yellow
arrows appear on either side: hold left or right (keys, joystick or a drag on a phone), or tap an arrow, to switch
to another friend (the dots underneath show which one). The trip takes a little longer then (about 3.4 seconds instead of 2.2) to give time to pick.
The stick has to be let go once before switching starts, so walking into the rocket while holding right doesn't change the friend.
Friends who stay behind wait on Earth where they were.
On the moon Sarah and her friend wear bubble space helmets (the turtle hops out of the basket and bounces along too), and Sarah can:

- pick glowing moon flowers (they grow back),
- feed them to the brontosaurus, T-rex and triceratops (hearts and a happy dance),
- bring 3 flowers to the witches' cauldron: they brew them up and cast a spell on Sarah that lasts 10 seconds
  (a ring at the top of the screen runs down, and she sparkles when it's about to wear off),
- stand still next to the witches to dance with them.

The spells: the first brew is always the **flying broom**; after that they come in a shuffled order, never the same one twice in a row:

| Spell | What happens |
|---|---|
| Flying broom | She flies, faster, right over the craters. |
| Fireworks | The sky goes dark and fireworks burst into rings, hearts and stars. |
| Giant | Sarah grows 3x, stomps (the camera shakes) and steps over craters. |
| Pony | She turns into a pony with her black hair and a pink saddle, and gallops. |
| Kitten | She turns into a kitten with her black bangs and a pink collar. |
| Rainbow | The ground, dinos, witches and flowers turn rainbow colours, rainbows pop up everywhere, and she leaves a rainbow trail. |

Walking back into the rocket ends any spell and flies her (and her friend) home, and Earth picks up exactly where she left off.
The moon remembers its flowers and which spells have been cast between visits.

Daddy waits at different spots around the yard and runs over for a hug when he sees Sarah.
If the child stops for 8 seconds, an animal comes over with heart and star bubbles for 10–20 seconds, then goes home.

The yellow arrow next to Sarah follows the walkable path (around the pond, creek, fences and walls), so when the way is clear it points straight at the goal.

## Tweaks

- Walking speed: `SPEED` in `js/game.js`
- Idle seconds before an animal visits: `G.idleT > 8` in `updateIdle()` (js/game.js)
- Seconds before Sarah walks to bed by herself at bedtime: `G.bedIdle > 4` in `update()` (js/game.js)
- Debug: open with `?debug` for a status line; keys `1` wake, `2` jump to gathering, `3` fill the basket, `4` collect all friends, `5` skip to bedtime, `6` stand next to the rocket, `7` cast the next spell (on the moon), `8` get 3 moon flowers (on the moon).
