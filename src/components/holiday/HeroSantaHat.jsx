import { motion } from 'framer-motion';

/**
 * Realistic Santa hat for the hero wordmark (art: public/holiday/santa-hat.svg):
 * velvet crown whose tip folds over and hangs down the side, plush fur band and
 * pom-pom, and a soft shadow cast onto the letter. Drops onto the "N" once the
 * page has loaded.
 *
 * Sized in em, so it tracks the heading's font size at every breakpoint, and
 * positioned so the fur band sits on the top-left corner of the N.
 */
const HeroSantaHat = () => (
  <motion.img
    src="/holiday/santa-hat.svg"
    alt=""
    aria-hidden="true"
    draggable="false"
    initial={{ opacity: 0, y: '-0.3em', rotate: -30 }}
    animate={{ opacity: 1, y: 0, rotate: -8 }}
    transition={{ duration: 0.9, delay: 0.8, type: 'spring', bounce: 0.4 }}
    className="pointer-events-none select-none absolute w-[0.66em] max-w-none h-auto left-[-0.2em] top-[-0.37em]"
    style={{ transformOrigin: '57% 82%' }}
  />
);

export default HeroSantaHat;
