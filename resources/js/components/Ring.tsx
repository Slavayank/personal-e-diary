import type { ReactNode } from 'react';

export type RingTone = 'perfect' | 'partial' | 'lost' | 'today' | 'inactive';

interface RingProps {
    fraction: number;
    tone?: RingTone;
    size?: number;
    thickness?: number;
    className?: string;
    children?: ReactNode;
}

export const Ring = ({ fraction, tone = 'partial', size = 44, thickness = 4, className = '', children }: RingProps) => {
    const radius = (size - thickness) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - Math.max(0, Math.min(1, fraction)));

    return (
        <span
            className={`pt-ring pt-ring--${tone} ${className}`.trim()}
            style={{ width: size, height: size }}
        >
            <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                <circle
                    className="pt-ring__track"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={thickness}
                />
                <circle
                    className="pt-ring__value"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={thickness}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </svg>
            {children !== undefined && <span className="pt-ring__content">{children}</span>}
        </span>
    );
};
