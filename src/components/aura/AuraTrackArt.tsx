import React, {useState} from 'react';

interface AuraTrackArtProps {
  src: string | null;
  label: string;
  className?: string;
}

export const AuraTrackArt: React.FC<AuraTrackArtProps> = ({
  src,
  label,
  className = 'w-11 h-11 rounded-xl',
}) => {
  const [errored, setErrored] = useState(false);
  const initial = (String(label || '?').trim()[0] || '?').toUpperCase();

  if (src && !errored) {
    return (
      <div
        style={{backgroundColor: 'var(--aura-surface)'}}
        className={`overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        backgroundColor: 'var(--aura-surface)',
        color: 'var(--aura-text)',
      }}
      className={`shrink-0 grid place-items-center font-bold text-base ${className}`}
    >
      {initial}
    </div>
  );
};
