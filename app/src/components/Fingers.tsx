import { ppgPulse } from '../data/mockModel';
import { LeafStrip } from './Leaf';

const FINGER = { w: 54, gap: 26 };
/** Index, middle and ring finger: how far each reaches down, as in a hand laid on a wrist. */
const LENGTH = [118, 130, 122];
const W = 3 * FINGER.w + 2 * FINGER.gap;
const H = 134;

/**
 * The three fingers that read the nadi, with fingertips dyed in alta. A finger rests on the
 * pulse when it is `down` and lifts away when it isn't. The index finger wears the ring.
 * Decorative: what each finger stands for is always written next to it.
 */
export function Fingers({ down, beat = 0, className = '' }: { down: [boolean, boolean, boolean]; beat?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className={`block overflow-visible ${className}`}>
      {LENGTH.map((len, i) => (
        <g key={i} className="finger" style={{ transform: down[i] ? 'none' : 'translateY(-34px)' }}>
          {/* A new key restarts the small press on every beat. */}
          <g key={down[i] ? beat : 'up'} className={down[i] && beat ? 'finger-press' : ''}>
            <Finger x={i * (FINGER.w + FINGER.gap)} len={len} ring={i === 0} />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Finger({ x, len, ring }: { x: number; len: number; ring: boolean }) {
  const w = FINGER.w;
  // Starts far above the drawing so a lifted finger never shows its end.
  const outline = `M${x + 2},-60 L${x + 1},${len - 66} C${x - 1},${len - 30} ${x + 4},${len} ${x + w / 2},${len} C${x + w - 4},${len} ${x + w + 1},${len - 30} ${x + w - 1},${len - 66} L${x + w - 2},-60 Z`;
  const tip = `M${x + 0.6},${len - 44} C${x + 1},${len - 14} ${x + 9},${len} ${x + w / 2},${len} C${x + w - 9},${len} ${x + w - 1},${len - 14} ${x + w - 0.6},${len - 44} Q${x + w / 2},${len - 54} ${x + 0.6},${len - 44} Z`;
  const nx = x + w / 2;
  const ny = len - 24;
  return (
    <>
      <path d={outline} fill="var(--skin)" />
      <path d={tip} fill="var(--alta)" />
      <path d={`M${nx - 11},${ny + 10} L${nx - 12},${ny - 4} C${nx - 12},${ny - 17} ${nx + 12},${ny - 17} ${nx + 12},${ny - 4} L${nx + 11},${ny + 10} Q${nx},${ny + 20} ${nx - 11},${ny + 10} Z`} fill="#b9615c" />
      <path d={`M${x + 14},${len - 70} q${w / 2 - 14},7 ${w - 28},0 M${x + 18},${len - 77} q${w / 2 - 18},5 ${w - 36},0`} fill="none" stroke="var(--fg)" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      {ring && (
        <>
          <path d={`M${x - 3},4 Q${nx},14 ${x + w + 3},4 V22 Q${nx},32 ${x - 3},22 Z`} fill="#cfcac2" stroke="var(--fg)" strokeWidth="1.8" strokeLinejoin="round" />
          <path d={`M${x + 4},11.5 Q${nx},19 ${x + w - 14},12.5`} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      <path d={outline} fill="none" stroke="var(--fg)" strokeWidth="1.8" />
    </>
  );
}

/** One still pulse line, for the welcome screens. */
const TRACE = (() => {
  let d = '';
  for (let x = 0; x <= 640; x += 2) {
    let v = 0;
    for (let at = 18; at < 640; at += 98) v += ppgPulse((x - at) / 112, 860);
    d += `${x ? 'L' : 'M'}${x},${(60 - v * 44).toFixed(1)}`;
  }
  return d;
})();

/** The hand reading a pulse written on a palm leaf: the picture that opens the app. */
export function FingersOnLeaf({ searching = false }: { searching?: boolean }) {
  return (
    <div className="-mx-2">
      <Fingers down={searching ? [false, false, false] : [true, true, true]} className="relative z-10 mx-auto h-[150px]" />
      <LeafStrip className="-mt-2 h-24">
        <svg aria-hidden viewBox="0 0 640 72" preserveAspectRatio="xMidYMid slice" className="size-full">
          <path d={TRACE} pathLength={1} className="draw-trace" fill="none" stroke="var(--trace)" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      </LeafStrip>
    </div>
  );
}
