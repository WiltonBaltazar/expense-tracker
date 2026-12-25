import { useEffect, useRef, useState } from 'react';
import { focus } from '@/Components/Landing/styles';

const MIN = [30, 10, 10];
const START = [50, 30, 20];
const PARTS = [
    { name: 'Necessidades', what: 'Casa, comida, transporte', tone: 'bg-brand-800 text-white', soft: 'text-brand-100' },
    { name: 'Desejos',      what: 'Lazer, restaurantes',      tone: 'bg-brand-300 text-brand-950', soft: 'text-brand-900' },
    { name: 'Economia',     what: 'Poupança e metas',         tone: 'bg-brand-100 text-brand-950', soft: 'text-brand-900' },
];

const num = (v) => Math.round(v).toLocaleString('pt-BR');
const digits = (s) => s.replace(/\D/g, '');

/** Moves the boundary after part `i`, keeping both neighbours above their minimum. */
function moveBoundary(split, i, delta) {
    const d = Math.max(MIN[i] - split[i], Math.min(split[i + 1] - MIN[i + 1], Math.round(delta)));
    return split.map((v, n) => (n === i ? v + d : n === i + 1 ? v - d : v));
}

function Divider({ index, split, onMove, onDragging, box }) {
    const drag = useRef(null);
    const max = split[index] + split[index + 1] - MIN[index + 1];

    function start(e) {
        const wide = window.matchMedia('(min-width: 1024px)').matches;
        const panels = [...box.current.querySelectorAll('[data-part]')];
        // On phones every part has a fixed minimum height; only the rest is proportional
        const fixed = panels.reduce((sum, p) => sum + parseFloat(getComputedStyle(p).flexBasis), 0);
        const space = (wide ? box.current.clientWidth : box.current.clientHeight) - fixed;
        drag.current = { wide, space, from: wide ? e.clientX : e.clientY, split };
        e.currentTarget.setPointerCapture(e.pointerId);
        onDragging(true);
    }

    function move(e) {
        const d = drag.current;
        if (d) onMove(moveBoundary(d.split, index, (((d.wide ? e.clientX : e.clientY) - d.from) / d.space) * 100));
    }

    function stop() {
        drag.current = null;
        onDragging(false);
    }

    function key(e) {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -100, End: 100 }[e.key];
        if (!step) return;
        e.preventDefault();
        onMove(moveBoundary(split, index, step));
    }

    return (
        <div className="relative z-10 flex-none">
            <div role="separator" tabIndex={0} aria-label={`Divisão entre ${PARTS[index].name} e ${PARTS[index + 1].name}`}
                aria-valuenow={split[index]} aria-valuemin={MIN[index]} aria-valuemax={max}
                aria-valuetext={`${PARTS[index].name} ${split[index]}%, ${PARTS[index + 1].name} ${split[index + 1]}%`}
                onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onKeyDown={key}
                className={`group absolute touch-none select-none flex items-center justify-center rounded-lg
                    left-1/2 -translate-x-1/2 -top-[22px] w-20 h-11 cursor-row-resize
                    lg:left-0 lg:top-0 lg:h-full lg:w-11 lg:cursor-col-resize ${focus}`}>
                <span aria-hidden="true" className="flex items-center justify-center gap-[3px] rounded-md bg-white text-brand-900 shadow-[0_1px_4px_rgba(0,51,36,0.28)] transition-transform duration-200 group-hover:scale-110 group-active:scale-95 w-11 h-6 flex-col lg:w-6 lg:h-11 lg:flex-row">
                    <span className="bg-current rounded-full w-4 h-0.5 lg:w-0.5 lg:h-4" />
                    <span className="bg-current rounded-full w-4 h-0.5 lg:w-0.5 lg:h-4" />
                </span>
            </div>
        </div>
    );
}

export function IncomeField({ value, onChange }) {
    const input = useRef(null);

    function change(e) {
        const el = e.target;
        const after = digits(el.value.slice(el.selectionStart)).length;
        onChange(Number(digits(el.value).slice(0, 8)));
        // Thousand separators move the text, so put the caret back beside the same digit
        requestAnimationFrame(() => {
            if (!input.current) return;
            let at = input.current.value.length;
            for (let left = after; left > 0 && at > 0; at--) if (/\d/.test(input.current.value[at - 1])) left--;
            input.current.setSelectionRange(at, at);
        });
    }

    return (
        <div>
            <label htmlFor="income" className="block text-[15px] font-medium text-gray-700 mb-1.5">Quanto recebe por mês?</label>
            <div className="flex items-baseline rounded-lg border border-gray-500 bg-white px-4 focus-within:border-brand-800 focus-within:ring-2 focus-within:ring-brand-800/25">
                <input ref={input} id="income" data-large-text type="text" inputMode="numeric" autoComplete="off" value={value ? num(value) : ''} placeholder="0" onChange={change}
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 h-[56px] text-[28px] font-bold tracking-[-0.02em] tabular-nums text-gray-900 placeholder:text-gray-500 focus:ring-0 caret-brand-800" />
                <span className="pl-2 text-[17px] font-medium text-gray-600">MT</span>
            </div>
        </div>
    );
}

/** The budget rule as the page itself: each part takes its share of the screen. */
export default function IncomeSplit({ income }) {
    const box = useRef(null);
    const [split, setSplit] = useState(START);
    const [settled, setSettled] = useState(false);
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setSettled(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    const needs = Math.round((income * split[0]) / 100);
    const wants = Math.round((income * split[1]) / 100);
    const amounts = [needs, wants, income - needs - wants];
    const notes = [
        `cerca de ${num(needs / 30)} MT por dia`,
        `cerca de ${num(wants / 4)} MT por semana`,
        `${num(amounts[2] * 12)} MT num ano`,
    ];

    return (
        <div ref={box} role="group" aria-label="Divisão da renda" className="flex flex-col lg:flex-row h-[480px] lg:h-[clamp(400px,calc(100svh-400px),600px)]">
            {PARTS.map((p, i) => {
                const text = num(amounts[i]);
                return [
                    i > 0 && <Divider key={`d${i}`} index={i - 1} split={split} onMove={setSplit} onDragging={setDragging} box={box} />,
                    <div key={p.name} data-part style={{ flexGrow: settled ? split[i] : 33 }}
                        className={`${p.tone} min-w-0 overflow-hidden basis-[92px] lg:basis-0 shrink
                            ${dragging ? '' : 'transition-[flex-grow] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none'}`}>
                        <div className={`h-full grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-4 px-5 sm:px-8
                            lg:flex lg:flex-col lg:items-stretch lg:justify-between lg:py-9 ${i === 0 ? 'lg:pl-[max(1.25rem,calc((100vw-80rem)/2))] lg:pr-10' : i === 2 ? 'lg:pl-7 lg:pr-[min(25%,max(1.25rem,calc((100vw-80rem)/2)))]' : 'lg:pl-7 lg:pr-3'}`}>
                        <div className="[container-type:inline-size]">
                            <p className="font-bold tracking-[-0.02em] leading-tight [--cap:1.1875rem] lg:[--cap:clamp(1.0625rem,1.9vw,1.75rem)]"
                                style={{ fontSize: `min(var(--cap), calc(100cqi / ${p.name.length * 0.58}))` }}>{p.name}</p>
                            <p className="font-semibold tabular-nums text-[17px] lg:text-[20px] mt-0.5">{split[i]}%</p>
                            <p className={`text-[14px] lg:text-[16px] leading-snug mt-0.5 lg:mt-2 ${p.soft}`}>{p.what}</p>
                        </div>
                        <div className="text-right lg:text-left [container-type:inline-size]">
                            <p className="font-bold tabular-nums tracking-[-0.04em] leading-none [--cap:2.25rem] [--unit:2rem] lg:[--cap:5.5rem] lg:[--unit:0rem]"
                                style={{ fontSize: `min(var(--cap), calc((100cqi - var(--unit)) / ${Math.max(5, text.length) * 0.64}))` }}>{text}<span className="lg:hidden text-[17px] tracking-normal font-semibold"> MT</span></p>
                            <p className={`text-[14px] lg:text-[16px] leading-snug mt-1.5 lg:mt-3 ${p.soft}`}><span className="hidden lg:block">MT por mês</span><span className="lg:block lg:min-h-[2.75em]">{notes[i]}</span></p>
                        </div>
                        </div>
                    </div>,
                ];
            })}
        </div>
    );
}

