import type { CarModel, DriverSpecies } from '../types/game';

interface DriverAvatarProps {
  species: DriverSpecies;
  helmetColor: string;
  furColor: string;
  accentColor?: string;
  size?: number;
}

export function DriverAvatar({
  species,
  helmetColor,
  furColor,
  accentColor = '#3B82F6',
  size = 48,
}: DriverAvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Background circle */}
      <circle cx="32" cy="32" r="30" fill="#1E2636" stroke="#334155" strokeWidth="2" />

      {/* Ears by species */}
      {species === 'cat' && (
        <>
          <polygon points="16,24 20,9 29,19" fill={furColor} stroke={helmetColor} strokeWidth="1.5" />
          <polygon points="48,24 44,9 35,19" fill={furColor} stroke={helmetColor} strokeWidth="1.5" />
          <polygon points="19,21 21,13 26,18" fill={accentColor} />
          <polygon points="45,21 43,13 38,18" fill={accentColor} />
        </>
      )}
      {species === 'bear' && (
        <>
          <circle cx="17" cy="18" r="7" fill={furColor} stroke={helmetColor} strokeWidth="1.5" />
          <circle cx="47" cy="18" r="7" fill={furColor} stroke={helmetColor} strokeWidth="1.5" />
          <circle cx="17" cy="18" r="3.5" fill={accentColor} />
          <circle cx="47" cy="18" r="3.5" fill={accentColor} />
        </>
      )}
      {species === 'shiba' && (
        <>
          <polygon points="14,25 18,10 29,20" fill={furColor} stroke="#78350F" strokeWidth="1.2" />
          <polygon points="50,25 46,10 35,20" fill={furColor} stroke="#78350F" strokeWidth="1.2" />
          <polygon points="18,22 20,14 26,19" fill={accentColor} />
          <polygon points="46,22 44,14 38,19" fill={accentColor} />
        </>
      )}
      {species === 'bunny' && (
        <>
          <ellipse cx="23" cy="14" rx="5" ry="12" transform="rotate(-10 23 14)" fill={furColor} stroke={accentColor} strokeWidth="1.5" />
          <ellipse cx="41" cy="14" rx="5" ry="12" transform="rotate(10 41 14)" fill={furColor} stroke={accentColor} strokeWidth="1.5" />
          <ellipse cx="23" cy="14" rx="2.2" ry="7" transform="rotate(-10 23 14)" fill="#FBCFE8" />
          <ellipse cx="41" cy="14" rx="2.2" ry="7" transform="rotate(10 41 14)" fill="#FBCFE8" />
        </>
      )}

      {/* Shoulders / Racing Suit */}
      <path d="M13 57 C14 45, 50 45, 51 57 Z" fill={helmetColor} />
      <rect x="29" y="47" width="6" height="10" fill={accentColor} opacity="0.85" />

      {/* Helmet shell */}
      <circle cx="32" cy="34" r="16" fill={helmetColor} />
      <path d="M22 23 A16 16 0 0 1 42 23 L38 27 A12 12 0 0 0 26 27 Z" fill="#FFFFFF" opacity="0.22" />

      {/* Cute face inside visor window */}
      <rect x="19" y="29" width="26" height="13" rx="6.5" fill={furColor} />

      {/* Eyes */}
      <circle cx="26" cy="34.5" r="2.3" fill="#0F172A" />
      <circle cx="38" cy="34.5" r="2.3" fill="#0F172A" />
      <circle cx="26.8" cy="33.7" r="0.8" fill="#FFFFFF" />
      <circle cx="38.8" cy="33.7" r="0.8" fill="#FFFFFF" />

      {/* Blush */}
      <ellipse cx="22.5" cy="38" rx="2.2" ry="1.2" fill="#FB7185" opacity="0.55" />
      <ellipse cx="41.5" cy="38" rx="2.2" ry="1.2" fill="#FB7185" opacity="0.55" />

      {/* Smile / nose */}
      <path d="M30 37.5 Q32 39.8 34 37.5" fill="none" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />

      {/* Tinted visor rim */}
      <path d="M19 30 Q32 25 45 30" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

interface CarPreviewProps {
  car: CarModel;
  width?: number;
  height?: number;
}

export function CarPreview({ car, width = 92, height = 46 }: CarPreviewProps) {
  return (
    <svg width={width} height={height} viewBox="0 0 110 56" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="55" cy="48" rx="46" ry="5" fill="#000000" opacity="0.45" />

      {/* Side-profile crisp race car */}
      {car.bodyStyle === 'formula' ? (
        <>
          <polygon points="10,20 20,20 22,36 12,36" fill={car.secondaryColor} />
          <path d="M16,32 L38,24 L68,26 L98,35 L100,40 L16,40 Z" fill={car.primaryColor} />
          <path d="M40,24 L62,25 L66,31 L38,31 Z" fill={car.stripeColor} opacity="0.9" />
          <rect x="92" y="37" width="12" height="3" rx="1" fill={car.secondaryColor} />
        </>
      ) : car.bodyStyle === 'muscle' ? (
        <>
          <path d="M10,38 L13,27 L34,25 L48,15 L72,15 L84,25 L100,29 L102,39 Z" fill={car.primaryColor} />
          <path d="M48,17 L70,17 L79,25 L41,25 Z" fill="#0F172A" />
          <rect x="14" y="31" width="84" height="3.5" fill={car.stripeColor} />
          <rect x="9" y="24" width="10" height="4" rx="1" fill={car.stripeColor} />
        </>
      ) : car.bodyStyle === 'rally' ? (
        <>
          <path d="M12,38 L15,24 L26,15 L64,15 L82,25 L99,29 L100,39 Z" fill={car.primaryColor} />
          <path d="M29,18 L61,18 L75,26 L23,26 Z" fill="#0F172A" />
          <polygon points="12,24 20,24 22,18 10,18" fill={car.stripeColor} />
          <rect x="16" y="31" width="80" height="3.5" fill={car.stripeColor} />
        </>
      ) : (
        <>
          <path d="M10,38 L14,27 L36,24 L50,15 L73,16 L85,26 L101,31 L101,39 Z" fill={car.primaryColor} />
          <path d="M51,18 L70,18.5 L80,26 L42,26 Z" fill="#0F172A" />
          <polygon points="9,25 18,25 16,20 7,20" fill={car.secondaryColor} />
          <rect x="20" y="32" width="76" height="3" fill={car.stripeColor} opacity="0.88" />
        </>
      )}

      {/* Headlight & taillight */}
      <rect x="95" y="30" width="6" height="3" rx="1" fill="#FEF08A" />
      <rect x="10" y="29" width="4" height="4" rx="1" fill="#FF3B5C" />

      {/* Wheels */}
      <circle cx="29" cy="40" r="9.5" fill="#090D16" stroke="#334155" strokeWidth="1.5" />
      <circle cx="29" cy="40" r="4.5" fill="#94A3B8" />
      <circle cx="80" cy="40" r="9.5" fill="#090D16" stroke="#334155" strokeWidth="1.5" />
      <circle cx="80" cy="40" r="4.5" fill="#94A3B8" />
    </svg>
  );
}
