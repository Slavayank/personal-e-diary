import type { CSSProperties } from 'react';

export const sunsetDuration = 3400;

const fireworks = [
    { left: 23, top: 38, delay: 270, color: '#cf4271', glow: '#ffb78b', radius: 91, turn: 8 },
    { left: 75, top: 44, delay: 630, color: '#b04db1', glow: '#ffc0df', radius: 84, turn: 17 },
    { left: 50, top: 29, delay: 1000, color: '#d97421', glow: '#ffe099', radius: 104, turn: 0 },
];

const sparksPerFirework = 21;

export const DiarySunset = () => (
    <div className="diary-sunset" aria-hidden="true">
        <div className="diary-sunset__rays" />
        <div className="diary-sunset__sky">
            {fireworks.map(firework => {
                const burstStyle = {
                    left: `${firework.left}%`,
                    top: `${firework.top}%`,
                    '--firework-color': firework.color,
                    '--firework-glow': firework.glow,
                    '--firework-delay': `${firework.delay}ms`,
                } as CSSProperties;

                return <div key={firework.left} className="diary-firework" style={burstStyle}>
                    {Array.from({ length: sparksPerFirework }, (_, index) => {
                        const angle = index * 360 / sparksPerFirework + firework.turn;
                        const radians = angle * Math.PI / 180;
                        const radius = firework.radius * (.56 + (index % 4) * .14);
                        const sparkStyle = {
                            '--spark-x': Math.cos(radians).toFixed(4),
                            '--spark-y': Math.sin(radians).toFixed(4),
                            '--spark-radius': `min(${radius.toFixed(1)}px, ${(radius / 5.3).toFixed(1)}cqw)`,
                            '--spark-angle': `${angle}deg`,
                            '--spark-size': `${8 + (index % 4) * 2}px`,
                            '--spark-duration': `${1260 + (index % 5) * 120}ms`,
                        } as CSSProperties;

                        return <i key={index} className="diary-firework__spark" style={sparkStyle} />;
                    })}
                </div>;
            })}
        </div>
    </div>
);
