import React from 'react';

interface HubFiveLogoProps {
  className?: string;
  size?: number | string;
  showCircleBackground?: boolean;
}

export default function HubFiveLogo({ 
  className = "w-6 h-6", 
  size,
  showCircleBackground = true 
}: HubFiveLogoProps) {
  // 5 loops rotated at 72 degree increments around center (50, 50)
  // Generating smooth 3D interlaced pentagonal ribbon knot
  const loops = [0, 72, 144, 216, 288];

  const logoSymbol = (
    <g transform="translate(50, 50) scale(0.95) translate(-50, -50)">
      {/* Base 5-lobed interconnected ribbon */}
      {loops.map((deg, i) => (
        <g key={i} transform={`rotate(${deg} 50 50)`}>
          <path
            d="M 50 25 C 37 25 32 38 42 54 C 47 62 53 62 58 54 C 68 38 63 25 50 25 Z"
            fill="none"
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.95"
          />
        </g>
      ))}

      {/* Overlapping weave segments to give 3D interlaced ribbon depth */}
      {loops.map((deg, i) => (
        <g key={`weave-${i}`} transform={`rotate(${deg} 50 50)`}>
          <path
            d="M 37.5 35 C 33 42 36 50 42 54 C 45 58 48 58 51 55"
            fill="none"
            stroke="white"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );

  if (!showCircleBackground) {
    return (
      <svg 
        viewBox="0 0 100 100" 
        className={className} 
        style={size ? { width: size, height: size } : undefined}
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {logoSymbol}
      </svg>
    );
  }

  return (
    <svg 
      viewBox="0 0 100 100" 
      className={className}
      style={size ? { width: size, height: size } : undefined}
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer vivid blue circle matching Image 2 */}
      <circle cx="50" cy="50" r="48" fill="#0052d4" />
      {logoSymbol}
    </svg>
  );
}
