import React from 'react';

interface RulerProps {
  orientation: 'horizontal' | 'vertical';
  zoom: number;
  offset: number;
  length: number;
}

export const Ruler: React.FC<RulerProps> = ({ orientation, zoom, offset, length }) => {
  const step = 50 * zoom;
  const majorMarks: number[] = [];

  // Start from offset
  const startMark = Math.floor(-offset / step) * 50;
  const endMark = startMark + (length / zoom) + 100;

  for (let pos = startMark; pos <= endMark; pos += 50) {
    majorMarks.push(pos);
  }

  if (orientation === 'horizontal') {
    return (
      <div className="h-5 w-full bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 font-mono relative overflow-hidden select-none">
        {majorMarks.map((pos) => {
          const screenX = pos * zoom + offset;
          if (screenX < 0 || screenX > length) return null;
          return (
            <div
              key={pos}
              className="absolute top-0 flex flex-col items-start"
              style={{ left: `${screenX}px` }}
            >
              <div className="h-2 w-[1px] bg-slate-400 dark:bg-slate-600" />
              <span className="text-[9px] -translate-x-1/2 pl-1 leading-none">{pos}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-5 h-full bg-slate-100 dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 font-mono relative overflow-hidden select-none">
      {majorMarks.map((pos) => {
        const screenY = pos * zoom + offset;
        if (screenY < 0 || screenY > length) return null;
        return (
          <div
            key={pos}
            className="absolute left-0 flex items-center"
            style={{ top: `${screenY}px` }}
          >
            <div className="w-2 h-[1px] bg-slate-400 dark:bg-slate-600" />
            <span className="text-[9px] -translate-y-1/2 pl-0.5 leading-none rotate-90 origin-left">
              {pos}
            </span>
          </div>
        );
      })}
    </div>
  );
};
