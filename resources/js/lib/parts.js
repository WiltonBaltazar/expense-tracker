/**
 * The three parts every income is divided into. One set of colours for the landing page,
 * sign-up and the app, so amber and red are free to mean "careful" and "over the plan".
 */
export const PARTS = {
    necessidades: { name: 'Necessidades', hint: 'Casa, comida, transporte, saúde', tone: 'bg-brand-800 text-white', soft: 'text-brand-100', chip: 'bg-brand-800/10 text-brand-800' },
    desejos:      { name: 'Desejos', hint: 'Lazer, restaurantes, roupa', tone: 'bg-brand-300 text-brand-950', soft: 'text-brand-900', chip: 'bg-brand-300/40 text-brand-950' },
    economia:     { name: 'Poupança', hint: 'Metas e imprevistos', tone: 'bg-brand-100 text-brand-950', soft: 'text-brand-900', chip: 'bg-brand-100 text-brand-950' },
};

export const PART_KEYS = Object.keys(PARTS);
