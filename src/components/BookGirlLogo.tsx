import React from 'react';

/**
 * Subtle animated emblem of a girl holding an open classic book in warm autumn tones.
 */
export const BookGirlLogo: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm parchment medallion backdrop */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="#EFE6D5"
        stroke="#B8893A"
        strokeWidth="1.5"
      />
      <circle
        cx="32"
        cy="32"
        r="26.5"
        stroke="#D4AF37"
        strokeOpacity="0.35"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />

      {/* Floating autumn leaf accent */}
      <g className="animate-leaf-drift">
        <path
          d="M49 14C51.5 15.5 52.5 18.5 51 20.5C49 21 47 19.5 47 17.5C47 15.8 48 14.6 49 14Z"
          fill="#B6602A"
        />
        <path d="M49 14L49.5 21.5" stroke="#6E3B1B" strokeWidth="0.8" strokeLinecap="round" />
      </g>

      {/* Girl figure + open book */}
      <g className="animate-book-float">
        {/* Hair (back) */}
        <path
          d="M21 26C21 17.5 25.5 13 32 13C38.5 13 43 17.5 43 26V34C43 35.5 41.5 36.5 40 36.5H24C22.5 36.5 21 35.5 21 34V26Z"
          fill="#4A2C1A"
        />

        {/* Autumn cloak / sweater */}
        <path
          d="M19 49C19.5 41.5 24.5 36.5 32 36.5C39.5 36.5 44.5 41.5 45 49H19Z"
          fill="#6B3A24"
        />
        {/* Warm gold scarf collar */}
        <path
          d="M25.5 36.8C27.5 38.8 36.5 38.8 38.5 36.8C37.5 35.2 35 34.5 32 34.5C29 34.5 26.5 35.2 25.5 36.8Z"
          fill="#C5933B"
        />

        {/* Face */}
        <circle cx="32" cy="25" r="7.5" fill="#F6DFC9" />

        {/* Hair bangs framing face */}
        <path
          d="M24.2 24C25 18.8 28.5 16.5 32 16.5C35.5 16.5 39 18.8 39.8 24C37.5 21.8 34.8 20.5 32 20.5C29.2 20.5 26.5 21.8 24.2 24Z"
          fill="#3B2214"
        />

        {/* Gentle eyes & warm smile */}
        <circle cx="29.3" cy="25.2" r="0.9" fill="#2B1B12" />
        <circle cx="34.7" cy="25.2" r="0.9" fill="#2B1B12" />
        <path
          d="M30.3 28.2C31.3 29.1 32.7 29.1 33.7 28.2"
          stroke="#8C4F3E"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Open classic book held in front */}
        <g className="animate-page-glow">
          {/* Book cover */}
          <path
            d="M17.5 41.5L32 45L46.5 41.5V52.5L32 55.5L17.5 52.5V41.5Z"
            fill="#3B2314"
            stroke="#C5933B"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Left parchment page */}
          <path
            d="M19 40.5C23.5 39.5 28 40.8 32 43.5V53.5C28 51.2 23.5 50.2 19 51V40.5Z"
            fill="#FAF5EB"
            stroke="#D6C4A4"
            strokeWidth="0.8"
          />
          {/* Right parchment page */}
          <path
            d="M45 40.5C40.5 39.5 36 40.8 32 43.5V53.5C36 51.2 40.5 50.2 45 51V40.5Z"
            fill="#F3EBD9"
            stroke="#D6C4A4"
            strokeWidth="0.8"
          />
          {/* Tiny ink lines on pages */}
          <path
            d="M21.5 43.5H28.5M21.5 46H28M35.5 43.5H42.5M36 46H42.5"
            stroke="#8B6F56"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
        </g>

        {/* Hands holding the book */}
        <circle cx="20.5" cy="46.5" r="2.2" fill="#F2D4BA" stroke="#C59E82" strokeWidth="0.6" />
        <circle cx="43.5" cy="46.5" r="2.2" fill="#F2D4BA" stroke="#C59E82" strokeWidth="0.6" />
      </g>
    </svg>
  );
};
