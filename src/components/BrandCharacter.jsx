import { memo, useEffect, useRef } from 'react';
import useHolidaySeason from './holiday/useHolidaySeason';

/**
 * Nexlifie's brand characters (Nick = "boy", Neha = "girl"), driven by the
 * Skill Arcade sprite rig. The rig (~120 KB) is loaded on demand, so it never
 * touches the initial bundle. Parts live in /public/characters.
 *
 *   <BrandCharacter kind="girl" outfit="marketing" anim="megaphone" className="w-56" />
 *
 * `festive` puts a Santa hat on the character during the holiday season.
 */
let rigPromise;
const loadRig = () => {
  if (!rigPromise) {
    rigPromise = Promise.all([
      import('../characters/sprite_rig.js'),
      import('../characters/boy.rig.json'),
      import('../characters/girl.rig.json'),
    ]).then(async ([, boy, girl]) => {
      await import('../characters/extras.js');
      const { installSantaHat } = await import('../characters/santaHat.js');
      const Rig = window.SkillArcadeSpriteRig;
      Rig.register(boy.default);
      Rig.register(girl.default);
      installSantaHat(Rig);
      return Rig;
    });
  }
  return rigPromise;
};

const BrandCharacter = ({ kind = 'girl', anim = 'idle', outfit: baseOutfit = null, festive = false, flip = false, width = 420, outline = true, className = '' }) => {
  const holiday = useHolidaySeason();
  const outfit = festive && holiday ? (baseOutfit ? `${baseOutfit}+santa` : 'santa') : baseOutfit;
  const host = useRef(null);
  const hero = useRef(null);
  const latest = useRef({ anim, outfit, flip });
  latest.current = { anim, outfit, flip };

  useEffect(() => {
    let dead = false;
    loadRig().then((Rig) => {
      if (dead || !host.current) return;
      const h = new Rig.Character(host.current, kind, { width, base: `/characters/${kind}/`, outline });
      const l = latest.current;
      h.outfit(l.outfit);
      h.flip = l.flip;
      h.play(l.anim);
      h.start();
      hero.current = h;
    });
    return () => {
      dead = true;
      if (hero.current) hero.current.stop();
      if (host.current) host.current.innerHTML = '';
      hero.current = null;
    };
  }, [kind, width, outline]);

  useEffect(() => { hero.current?.play(anim); }, [anim]);
  useEffect(() => { hero.current?.outfit(outfit); }, [outfit]);
  useEffect(() => { if (hero.current) hero.current.flip = flip; }, [flip]);

  return <div ref={host} className={className} aria-hidden="true" />;
};

export default memo(BrandCharacter);
