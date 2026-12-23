/**
 * Holiday add-on for the sprite rig: a Santa hat worn on the head, kept out of
 * extras.js so the rig files stay untouched.
 *
 * Call after the rigs are registered (extras.js installs its props at
 * register time). Adds an `acc_santa` node to each character's head, plus a
 * "<outfit>+santa" variant of every outfit (and plain "santa"), so
 * hero.outfit('hr+santa') wears the lanyard and the hat. The marketing cap is
 * switched off under the hat.
 */
const SRC = '../props/santa.svg';
const SIZE = [440, 400];

export function installSantaHat(Rig) {
  const { anchors, OUTFITS } = Rig.EXTRAS;

  ['boy', 'girl'].forEach((kind) => {
    const A = anchors(kind);
    const head = A.N.head;
    head.kids = head.kids || [];
    if (head.kids.some((k) => k.n === 'acc_santa')) return;
    // Sized from the head like the marketing cap: a little wider than the
    // head, with the fur band resting just above the eyes.
    const w = A.headBase.w * 1.3;
    const h = (w * SIZE[1]) / SIZE[0];
    const bandBottom = A.eyes[1] - 52;
    const x = A.hc[0] - w * 0.47;
    const y = bandBottom - h * (370 / SIZE[1]);
    head.kids.push({
      n: 'acc_santa',
      p: A.H.slice(),
      def: 'off',
      states: { off: [], on: [{ src: SRC, x, y, w, h, flip: false }] },
    });
  });

  if (!OUTFITS.santa) {
    Object.keys(OUTFITS).forEach((name) => {
      OUTFITS[`${name}+santa`] = { ...OUTFITS[name], acc_cap: 'off', acc_santa: 'on' };
    });
    OUTFITS.santa = { acc_santa: 'on' };
  }
}
