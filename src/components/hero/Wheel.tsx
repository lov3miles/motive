/**
 * Фоновый колёсный диск первого экрана. Чистый SVG, только серые тона:
 * шина с протектором и надписями-рисками, обод с полкой, 5 пар Y-спиц с фасками,
 * перфорированный тормозной диск с проточками, суппорт, ступица с гайками.
 * Слои с data-spin (протектор с диском, спицы) вращает HeroFx: медленно сами по себе и быстрее при прокрутке.
 * Суппорт и блик стоят на месте.
 */

const TAU = Math.PI * 2;
const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
const deg = (d: number) => (d * Math.PI) / 180;

// Повторяющиеся детали собраны в одну фигуру: в странице на сотни элементов меньше
// Протектор: блоки по внешнему краю шины
const treadBlocks = Array.from({ length: 90 }, (_, i) => {
  const a = (i / 90) * TAU;
  const w = deg(1.5);
  return `M${p(486, a - w)} L${p(500, a - w * 0.6)} L${p(500, a + w * 0.6)} L${p(486, a + w)} Z`;
}).join('');

// Риски на боковине (как рельеф надписей), без марок
const sideTicks = Array.from({ length: 140 }, (_, i) => {
  const a = (i / 140) * TAU;
  const long = i % 10 === 0;
  return `M${p(long ? 404 : 410, a)} L${p(418, a)}`;
}).join('');

// Тормозной диск: три ряда отверстий со сдвигом
const holes = [0, 1, 2].flatMap((ring) =>
  Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * TAU + ring * deg(4);
    const r = 6.5 - ring * 0.6;
    const R = 176 + ring * 26;
    const x = Math.cos(a) * R, y = Math.sin(a) * R;
    // круг двумя дугами, чтобы все отверстия были одной фигурой
    return `M${(x - r).toFixed(2)},${y.toFixed(2)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  }),
).join('');
// Проточки: дуги-слоты между рядами
const slots = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * TAU + deg(9);
  return `M${p(160, a)} Q${p(210, a + deg(7))} ${p(252, a + deg(19))}`;
}).join('');
// Вентиляционные рёбра, видны на кромке диска
const vanes = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * TAU;
  return `M${p(256, a)} L${p(264, a + deg(2))}`;
}).join('');

// Спицы: 5 пар, у ступицы сходятся, к ободу расходятся
type Spoke = { body: string; face: string; edge: string };
const spokes: Spoke[] = [];
for (let i = 0; i < 5; i++) {
  const base = (i / 5) * TAU - Math.PI / 2;
  for (const side of [-1, 1]) {
    const hubA = base + side * deg(2.2);
    const rimA = base + side * deg(13);
    const hw = deg(8); // полуширина у ступицы
    const rw = deg(4.4); // полуширина у обода
    const mid = (_r: number, t: number) => hubA + (rimA - hubA) * t;
    // тело спицы с лёгким изгибом
    const body = [
      `M${p(108, hubA - hw)}`,
      `Q${p(220, mid(220, 0.45) - hw * 0.7)} ${p(336, rimA - rw)}`,
      `L${p(336, rimA + rw)}`,
      `Q${p(220, mid(220, 0.45) + hw * 0.7)} ${p(108, hubA + hw)}`,
      'Z',
    ].join(' ');
    // лицевая грань уже тела — фаска по краям
    const face = [
      `M${p(116, hubA - hw * 0.55)}`,
      `Q${p(220, mid(220, 0.45) - hw * 0.38)} ${p(330, rimA - rw * 0.5)}`,
      `L${p(330, rimA + rw * 0.5)}`,
      `Q${p(220, mid(220, 0.45) + hw * 0.38)} ${p(116, hubA + hw * 0.55)}`,
      'Z',
    ].join(' ');
    // светлая кромка на одной стороне (свет сверху слева)
    const edge = `M${p(112, hubA - side * hw * 0.8)} Q${p(220, mid(220, 0.45) - side * hw * 0.55)} ${p(333, rimA - side * rw * 0.8)}`;
    spokes.push({ body, face, edge });
  }
}

// Гайки: шестигранники
const hex = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + Math.PI / 6;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
const nuts = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * TAU - Math.PI / 2 + TAU / 10;
  return { x: +(Math.cos(a) * 66).toFixed(2), y: +(Math.sin(a) * 66).toFixed(2) };
});

// Суппорт: дуга поверх тормозного диска, справа сверху
const caliper = (() => {
  const a0 = deg(-62), a1 = deg(-22);
  return `M${p(282, a0)} A282,282 0 0 1 ${p(282, a1)} L${p(196, a1 + deg(3))} A196,196 0 0 0 ${p(196, a0 - deg(3))} Z`;
})();

export function Wheel({ className = '' }: { className?: string }) {
  return (
    <div className={`wheel relative ${className}`} aria-hidden="true">
      <svg viewBox="-510 -510 1020 1020" className="wheel-svg">
        <defs>
          <radialGradient id="w-tire" r="0.5">
            <stop offset="0.66" stopColor="#3a3a3a" />
            <stop offset="0.8" stopColor="#4a4a4a" />
            <stop offset="0.93" stopColor="#383838" />
            <stop offset="1" stopColor="#2a2a2a" />
          </radialGradient>
          <linearGradient id="w-lip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d6d6d4" />
            <stop offset="0.35" stopColor="#8d8d8b" />
            <stop offset="0.6" stopColor="#5d5d5c" />
            <stop offset="1" stopColor="#a9a9a7" />
          </linearGradient>
          <radialGradient id="w-barrel" r="0.5">
            <stop offset="0.5" stopColor="#2a2a2a" />
            <stop offset="1" stopColor="#1c1c1c" />
          </radialGradient>
          <radialGradient id="w-disc" r="0.5">
            <stop offset="0.4" stopColor="#6e6e6c" />
            <stop offset="0.75" stopColor="#8c8c8a" />
            <stop offset="0.95" stopColor="#7a7a78" />
            <stop offset="1" stopColor="#5a5a58" />
          </radialGradient>
          <linearGradient id="w-spoke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4c4c4b" />
            <stop offset="1" stopColor="#2c2c2c" />
          </linearGradient>
          <linearGradient id="w-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7d7d7b" />
            <stop offset="0.5" stopColor="#5b5b5a" />
            <stop offset="1" stopColor="#434342" />
          </linearGradient>
          <radialGradient id="w-hub" r="0.5">
            <stop offset="0" stopColor="#8e8e8c" />
            <stop offset="1" stopColor="#3a3a39" />
          </radialGradient>
          <linearGradient id="w-caliper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9a9a98" />
            <stop offset="1" stopColor="#5c5c5b" />
          </linearGradient>
          <linearGradient id="w-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.25" />
          </linearGradient>
          <clipPath id="w-rim-clip">
            <circle r="336" />
          </clipPath>
        </defs>

        {/* Неподвижная основа: шина, кольца, обод (симметричны, вращать незачем) */}
        <circle r="500" fill="url(#w-tire)" />
        <circle r="440" fill="none" stroke="#2c2c2c" strokeWidth="3" />
        <circle r="372" fill="none" stroke="#2f2f2f" strokeWidth="10" />
        <circle r="358" fill="url(#w-lip)" />
        <circle r="344" fill="#3c3c3b" />
        <circle r="338" fill="url(#w-barrel)" />
        <circle r="330" fill="none" stroke="#111" strokeOpacity="0.5" strokeWidth="16" />
      </svg>

      {/*
        Вращающиеся части — отдельные слои. HeroFx крутит их CSS-трансформом:
        браузер поворачивает готовую картинку на видеокарте и не перерисовывает SVG каждый кадр.
      */}
      <div data-spin className="wheel-layer">
        <svg viewBox="-510 -510 1020 1020" className="wheel-svg">
          <path fill="#262626" d={treadBlocks} />
          <path stroke="#555" strokeWidth="2.2" strokeLinecap="round" d={sideTicks} />
          <g clipPath="url(#w-rim-clip)">
            <circle r="266" fill="#444443" />
            <path stroke="#2e2e2d" strokeWidth="2" d={vanes} />
            <circle r="256" fill="url(#w-disc)" />
            <circle r="256" fill="none" stroke="#5f5f5d" strokeWidth="1.5" />
            <path fill="none" stroke="#5b5b59" strokeWidth="5" strokeLinecap="round" d={slots} />
            <path fill="#2a2a29" d={holes} />
            <circle r="150" fill="#4e4e4d" />
            <circle r="150" fill="none" stroke="#3a3a39" strokeWidth="3" />
          </g>
        </svg>
      </div>

      {/* Суппорт стоит на месте, между диском и спицами */}
      <svg viewBox="-510 -510 1020 1020" className="wheel-svg wheel-layer">
        <g clipPath="url(#w-rim-clip)">
          <path d={caliper} fill="url(#w-caliper)" />
          <path d={caliper} fill="none" stroke="#3e3e3d" strokeWidth="3" />
          <path d={`M${p(262, deg(-52))} A262,262 0 0 1 ${p(262, deg(-32))}`} fill="none" stroke="#b5b5b3" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        </g>
      </svg>

      <div data-spin className="wheel-layer">
        <svg viewBox="-510 -510 1020 1020" className="wheel-svg">
          <g clipPath="url(#w-rim-clip)">
            {spokes.map((s, i) => (
              <g key={i}>
                <path d={s.body} fill="url(#w-spoke)" />
                <path d={s.face} fill="url(#w-face)" />
                <path d={s.edge} fill="none" stroke="#a8a8a6" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
              </g>
            ))}
            <circle r="112" fill="#3a3a39" />
            <circle r="104" fill="url(#w-hub)" />
            <circle r="104" fill="none" stroke="#2b2b2a" strokeWidth="3" />
            {nuts.map((n, i) => (
              <g key={i}>
                <circle cx={n.x} cy={n.y} r="17" fill="#2a2a29" />
                <polygon points={hex(n.x, n.y, 12)} fill="#8a8a88" stroke="#3a3a39" strokeWidth="2" />
                <circle cx={n.x} cy={n.y} r="4.5" fill="#555" />
              </g>
            ))}
            <circle r="36" fill="#2f2f2e" />
            <circle r="30" fill="url(#w-hub)" />
            <circle r="30" fill="none" stroke="#9a9a98" strokeWidth="1.5" />
            {/* вентиль */}
            <rect x="-5" y="-352" width="10" height="22" rx="4" fill="#3a3a39" transform="rotate(18)" />
          </g>
        </svg>
      </div>

      {/* Блик от света сверху слева — не вращается */}
      <svg viewBox="-510 -510 1020 1020" className="wheel-svg wheel-layer">
        <circle r="337" fill="none" stroke="#9a9a98" strokeWidth="2" opacity="0.6" />
        <circle r="358" fill="url(#w-sheen)" />
        <circle r="500" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="2" />
      </svg>
    </div>
  );
}
