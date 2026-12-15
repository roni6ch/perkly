import type { PointerEvent, ReactNode } from 'react';

/** Leans a card toward the mouse and moves a light across it. Touch and reduced motion stay flat (see CSS). */
export function Tilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 11}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
    el.style.setProperty('--ga', `${x * 360}deg`);
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    for (const p of ['--rx', '--ry', '--gx', '--gy', '--ga']) e.currentTarget.style.removeProperty(p);
  };
  return (
    <div className={`tilt ${className}`} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </div>
  );
}
