import type { CSSProperties } from 'react';

export const sunriseDuration = 3200;

const sunPaths = [
    { start: 45, end: 9, rise: 78, size: 31, delay: 150, duration: 2160, opacity: .8 },
    { start: 47, end: 29, rise: 94, size: 22, delay: 360, duration: 2310, opacity: .76 },
    { start: 50, end: 49, rise: 88, size: 38, delay: 100, duration: 2190, opacity: .9 },
    { start: 54, end: 75, rise: 98, size: 28, delay: 220, duration: 2250, opacity: .82 },
    { start: 57, end: 91, rise: 71, size: 34, delay: 300, duration: 2130, opacity: .76 },
    { start: 26, end: 16, rise: 58, size: 16, delay: 560, duration: 1940, opacity: .62 },
    { start: 71, end: 85, rise: 92, size: 18, delay: 520, duration: 2140, opacity: .63 },
    { start: 42, end: 22, rise: 69, size: 23, delay: 690, duration: 2050, opacity: .69 },
    { start: 59, end: 68, rise: 65, size: 20, delay: 730, duration: 1960, opacity: .72 },
    { start: 52, end: 60, rise: 83, size: 26, delay: 890, duration: 2060, opacity: .82 },
];

export const DiarySunrise = () => (
    <div className="diary-sunrise" aria-hidden="true">
        <div className="diary-sunrise__sky">
            {sunPaths.map((path, index) => {
                const flight = {
                    '--sun-start': `${path.start}%`,
                    '--sun-end': `${path.end}%`,
                    '--sun-rise': `${path.rise}cqh`,
                    '--sun-size': `${path.size}px`,
                    '--sun-delay': `${path.delay}ms`,
                    '--sun-duration': `${path.duration}ms`,
                    '--sun-opacity': path.opacity,
                    '--sun-tilt': path.end < path.start ? '-56deg' : '48deg',
                } as CSSProperties;

                return <div key={path.end} className="diary-sunrise__flight" style={flight}>
                    <i className="diary-sunrise__sun" />
                    <i className="diary-sunrise__spark" />
                    {index % 2 === 0 && <i className="diary-sunrise__spark diary-sunrise__spark--small" />}
                </div>;
            })}
        </div>
    </div>
);
