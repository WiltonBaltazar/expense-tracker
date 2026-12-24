/** Whole meticais, for prose and headline figures where cents are noise. */
export const fmtShort = (v) => Math.round(Number(v)).toLocaleString('pt-BR') + ' MT';
