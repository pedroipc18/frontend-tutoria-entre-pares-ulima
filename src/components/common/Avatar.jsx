import React, { useState } from 'react';
import { getInitials } from '../../utils/dateUtils';

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-xs',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

export function Avatar({
  src,
  firstName = '',
  lastName = '',
  size = 'md',
  className = '',
  variant = 'primary',
}) {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(firstName, lastName);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={`${firstName} ${lastName}`.trim() || 'Foto de perfil'}
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-border shrink-0 ${className}`}
      />
    );
  }

  const toneClass =
    variant === 'coord'
      ? 'bg-accent/20 text-[#FFD991] border border-accent/40'
      : 'bg-primary-soft text-primary border border-primary/15';

  return (
    <div
      aria-label={`${firstName} ${lastName}`.trim()}
      className={`${sizeClass} rounded-full font-bold flex items-center justify-center shrink-0 ${toneClass} ${className}`}
    >
      {initials}
    </div>
  );
}
