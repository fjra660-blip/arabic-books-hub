import React from 'react';

/**
 * Soft decorative feather & vintage fountain pen corner ornaments for classic parchment cards.
 */
export const QuillCornerOrnaments: React.FC<{ variant?: 'quill' | 'nib' }> = ({
  variant = 'quill',
}) => {
  return (
    <div className="pointer-events-none select-none" aria-hidden="true">
      {/* Top-right soft vintage feather quill */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-2.5 right-2.5 w-11 h-11 text-[#B58932] opacity-25"
      >
        {variant === 'quill' ? (
          <>
            <path
              d="M52 10C41 11 29 19 22 31C19 36 17 42 15 49L21 44C28 41 34 36 39 29C45 21 49 15 52 10Z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M12 52C18 44 33 27 50 12"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M36 22L43 22M30 28L38 28M25 35L32 35"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M46 14L50 18L26 42L18 46L22 38L46 14Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M18 46L28 36" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
            <circle cx="29" cy="35" r="1.4" fill="currentColor" />
          </>
        )}
      </svg>

      {/* Bottom-left subtle antique pen & corner flourish */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute bottom-2.5 left-2.5 w-10 h-10 text-[#9A7126] opacity-20"
      >
        <path
          d="M14 50L18 39L38 19L45 26L25 46L14 50Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M34 23L41 30M14 50L25 39"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="26" cy="38" r="1.2" fill="currentColor" />
      </svg>
    </div>
  );
};
