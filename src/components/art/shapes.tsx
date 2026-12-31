import type { ReactNode, SVGProps } from 'react'

export const LIGHT = '#ffcf70'

/** Every drawing is decoration: whatever it shows is also written in words beside it. */
export function Drawing({ children, className = '', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} className={`kabahay-art ${className}`} aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

export function Fade({ id, stops }: { id: string; stops: [at: number, color: string, opacity?: number][] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([at, color, opacity = 1]) => (
        <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />
      ))}
    </linearGradient>
  )
}

export const Line = ({ d, color, width, ...rest }: { d: string; color: string; width: number } & Omit<SVGProps<SVGPathElement>, 'd' | 'width'>) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" {...rest} />
)

export const At = ({ x, y, scale = 1, children }: { x: number; y: number; scale?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>{children}</g>
)
