/** Проявка: экспозиция и мягкое плечо, как у снимка. Свет линейный на входе, 0…1 для экрана на выходе */
const EXPOSURE = 1.0;
export const tone = (x) => {
  const v = Math.max(0, x) * EXPOSURE;
  const y = (v * (2.51 * v * 0.36 + 0.03 + 0.28)) / (v * (2.43 * v * 0.36 + 0.59) + 0.2);
  return Math.pow(Math.min(1, y), 1 / 2.2);
};
