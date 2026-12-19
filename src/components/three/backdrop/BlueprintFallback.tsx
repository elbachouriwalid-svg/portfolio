/**
 * Static fallback when WebGL is unavailable: a blueprint-style line drawing
 * of a gear pair and a bearing section, slowly rotating (CSS only, disabled
 * by prefers-reduced-motion).
 */
function gearPath(cx: number, cy: number, z: number, rRoot: number, rTip: number) {
  const step = (Math.PI * 2) / z;
  let d = "";
  for (let i = 0; i < z; i++) {
    const a = i * step;
    const pts = [
      [rRoot, a],
      [rTip, a + step * 0.2],
      [rTip, a + step * 0.38],
      [rRoot, a + step * 0.58],
    ];
    pts.forEach(([r, ang], k) => {
      const x = (cx + Math.cos(ang) * r).toFixed(1);
      const y = (cy + Math.sin(ang) * r).toFixed(1);
      d += `${i === 0 && k === 0 ? "M" : "L"}${x} ${y} `;
    });
  }
  return d + "Z";
}

export function BlueprintFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg
        className="blueprint-spin absolute -right-24 top-1/2 -translate-y-1/2 w-[760px] max-w-none opacity-[0.22]"
        viewBox="0 0 600 600"
        fill="none"
        stroke="#1677FF"
        strokeWidth="1.2"
      >
        <path d={gearPath(300, 300, 28, 228, 262)} />
        <circle cx="300" cy="300" r="70" />
        <circle cx="300" cy="300" r="170" strokeDasharray="4 8" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={300 + Math.cos((a * Math.PI) / 180) * 150} cy={300 + Math.sin((a * Math.PI) / 180) * 150} r="34" />
        ))}
      </svg>
      <svg
        className="blueprint-spin-rev absolute -left-28 bottom-[-120px] w-[460px] max-w-none opacity-[0.18]"
        viewBox="0 0 400 400"
        fill="none"
        stroke="#36C5F0"
        strokeWidth="1.2"
      >
        <circle cx="200" cy="200" r="190" />
        <circle cx="200" cy="200" r="150" />
        <circle cx="200" cy="200" r="95" />
        <circle cx="200" cy="200" r="62" />
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          return <circle key={i} cx={200 + Math.cos(a) * 122} cy={200 + Math.sin(a) * 122} r="26" />;
        })}
      </svg>
    </div>
  );
}
