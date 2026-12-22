import { ppgPulse } from '../data/mockModel';

const W = 1600;
const H = 220;
const MID = 122;
const CX = 800;

/** A resting pulse line across the whole width; no beat is drawn where the line passes through the ring. */
const TRACE = (() => {
  const PX_PER_S = 118;
  const BEAT = 100;
  const starts: number[] = [];
  for (let x = CX + 96; x < W; x += BEAT) starts.push(x);
  for (let x = CX - 176; x > -BEAT; x -= BEAT) starts.push(x);
  let d = `M0,${MID}`;
  for (let x = 2; x <= W; x += 2) {
    const v = starts.reduce((sum, at) => sum + ppgPulse((x - at) / PX_PER_S, 857), 0);
    d += `L${x},${(MID - v * 66).toFixed(1)}`;
  }
  return d;
})();

// The ring seen three-quarters on: a front rim (left) and the band running back to the right.
const FRONT = CX - 16;
const DEPTH = 34;
const ellipse = (cx: number, rx: number, ry: number) =>
  `M${cx},${MID - ry}A${rx},${ry} 0 1 1 ${cx},${MID + ry}A${rx},${ry} 0 1 1 ${cx},${MID - ry}Z`;
const BODY = `M${FRONT},${MID - 84}L${FRONT + DEPTH},${MID - 84}A52,84 0 0 1 ${FRONT + DEPTH},${MID + 84}L${FRONT},${MID + 84}A52,84 0 0 1 ${FRONT},${MID - 84}Z`;
const HOLE = ellipse(FRONT, 42, 72);

/** The ring with the pulse trace threaded through it, from one screen edge to the other. */
export function RingArt({ active = false, className = '' }: { active?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <linearGradient id="ring-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d6766" />
          <stop offset="0.16" stopColor="#d9d4d2" />
          <stop offset="0.34" stopColor="#8a8382" />
          <stop offset="0.72" stopColor="#4a4544" />
          <stop offset="1" stopColor="#1d1a1a" />
        </linearGradient>
        <clipPath id="ring-front">
          <path d={`${BODY}${HOLE}`} clipRule="evenodd" />
        </clipPath>
        <clipPath id="ring-hole">
          <path d={HOLE} />
        </clipPath>
      </defs>

      {/* Band, then the dark inside of it with the far rim catching a little light. */}
      <path d={BODY} fill="url(#ring-metal)" />
      <path d={HOLE} fill="#0d0b0b" />
      <g clipPath="url(#ring-hole)">
        <path d={`${HOLE}${ellipse(FRONT + DEPTH, 42, 72)}`} fillRule="evenodd" fill="#2a2625" />
        <circle cx={FRONT + 27} cy={MID + 38} r="4.5" fill="#ff3b47" className={active ? 'breathe' : ''} />
        <circle cx={FRONT + 20} cy={MID + 51} r="3.5" fill="#4bd391" className={active ? 'breathe' : ''} />
      </g>

      <path d={TRACE} pathLength={1} className="draw-trace" fill="none" stroke="var(--trace)" strokeWidth="3" strokeLinejoin="round" />

      {/* The right side of the band again, over the line: this is what threads it. */}
      <g clipPath="url(#ring-front)">
        <rect x={FRONT} y={MID - 90} width="120" height="180" fill="url(#ring-metal)" />
      </g>
      <path d={ellipse(FRONT, 47, 78)} fill="none" stroke="#efeae8" strokeOpacity="0.35" strokeWidth="1.5" />
    </svg>
  );
}
