/**
 * RegionalBackground — Backgrounds regionais de alta qualidade para a tela de autenticação.
 *
 * Cada região recebe um fundo geométrico abstrato, profissional e moderno,
 * inspirado nas cores nacionais da bandeira do país, SEM parecer gerado por IA.
 * Usa apenas SVGs puros (não imagens raster), vetoriais e leves.
 *
 * Países suportados: MZ, BR, PT, GB, AO, ZA, IN, KE, NG, GH + fallback global.
 */

import { useCountry } from '@/contexts/CountryContext';

type CountryCode = 'MZ' | 'BR' | 'PT' | 'GB' | 'AO' | 'ZA' | 'IN' | 'KE' | 'NG' | 'GH' | 'GLOBAL';

interface RegionalBackgroundProps {
  className?: string;
}

/**
 * Retorna o código do país atual ou 'GLOBAL' como fallback.
 */
function getCountryCode(countryCode?: string): CountryCode {
  const codes: CountryCode[] = ['MZ', 'BR', 'PT', 'GB', 'AO', 'ZA', 'IN', 'KE', 'NG', 'GH', 'GLOBAL'];
  return (codes.includes(countryCode as CountryCode) ? countryCode : 'GLOBAL') as CountryCode;
}

/**
 * Moçambique — Verde, amarelo, vermelho e estrela branca (Padrão: padrão geométrico de ondas)
 */
function MZBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="mz-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#009739" />
          <stop offset="50%" stopColor="#FFD100" />
          <stop offset="100%" stopColor="#D40000" />
        </linearGradient>
        <pattern id="mz-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 40 L40 0 M20 40 L40 20 M0 20 L20 0" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mz-grad)" />
      <rect width="100%" height="100%" fill="url(#mz-pattern)" opacity="0.15" />
      <circle cx="20%" cy="30%" r="120" fill="rgba(255,255,255,0.06)" />
      <circle cx="80%" cy="70%" r="160" fill="rgba(255,209,0,0.08)" />
      <circle cx="50%" cy="90%" r="100" fill="rgba(212,0,0,0.05)" />
    </svg>
  );
}

/**
 * Brasil — Verde, amarelo, azul e branco (Padrão: losangos sobrepostos)
 */
function BRBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="br-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#009C3B" />
          <stop offset="50%" stopColor="#FFDF00" />
          <stop offset="100%" stopColor="#002776" />
        </linearGradient>
        <pattern id="br-pattern" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M30 0 L60 30 L30 60 L0 30 Z" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#br-grad)" />
      <rect width="100%" height="100%" fill="url(#br-pattern)" opacity="0.12" />
      <circle cx="15%" cy="25%" r="100" fill="rgba(255,223,0,0.07)" />
      <circle cx="85%" cy="75%" r="140" fill="rgba(0,39,118,0.06)" />
      <circle cx="40%" cy="85%" r="90" fill="rgba(0,156,59,0.05)" />
    </svg>
  );
}

/**
 * Portugal — Verde e vermelho (Padrão: linhas diagonais finas)
 */
function PTBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="pt-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#006600" />
          <stop offset="100%" stopColor="#FF0000" />
        </linearGradient>
        <pattern id="pt-pattern" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0 L0 30" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pt-grad)" />
      <rect width="100%" height="100%" fill="url(#pt-pattern)" opacity="0.1" />
      <circle cx="20%" cy="20%" r="100" fill="rgba(255,255,255,0.05)" />
      <circle cx="80%" cy="80%" r="150" fill="rgba(255,0,0,0.06)" />
    </svg>
  );
}

/**
 * Reino Unido — Azul, vermelho, branco (Padrão: cruz geométrica estilizada)
 */
function GBBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="gb-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="50%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <pattern id="gb-pattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M25 0 L25 50 M0 25 L50 25" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#gb-grad)" />
      <rect width="100%" height="100%" fill="url(#gb-pattern)" opacity="0.12" />
      <circle cx="10%" cy="15%" r="90" fill="rgba(255,255,255,0.06)" />
      <circle cx="90%" cy="85%" r="130" fill="rgba(220,38,38,0.07)" />
    </svg>
  );
}

/**
 * Angola — Vermelho, preto, amarelo (Padrão: triângulos sobrepostos)
 */
function AOBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ao-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C62828" />
          <stop offset="33%" stopColor="#212121" />
          <stop offset="66%" stopColor="#FFD600" />
          <stop offset="100%" stopColor="#C62828" />
        </linearGradient>
        <pattern id="ao-pattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M0 0 L50 50 M50 0 L0 50" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ao-grad)" />
      <rect width="100%" height="100%" fill="url(#ao-pattern)" opacity="0.1" />
      <circle cx="15%" cy="25%" r="90" fill="rgba(255,214,0,0.06)" />
      <circle cx="85%" cy="75%" r="140" fill="rgba(33,33,33,0.05)" />
    </svg>
  );
}

/**
 * África do Sul — Verde, amarelo, preto, vermelho, azul, branco (Padrão: Y estilizado)
 */
function ZABackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="za-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#007749" />
          <stop offset="25%" stopColor="#FFB81C" />
          <stop offset="50%" stopColor="#002395" />
          <stop offset="75%" stopColor="#DE3831" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <pattern id="za-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="2" fill="rgba(255,255,255,0.08)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#za-grad)" />
      <rect width="100%" height="100%" fill="url(#za-pattern)" opacity="0.1" />
      <circle cx="20%" cy="20%" r="100" fill="rgba(255,184,28,0.07)" />
      <circle cx="80%" cy="80%" r="150" fill="rgba(0,119,73,0.06)" />
    </svg>
  );
}

/**
 * Índia — Açafrão, branco, verde com azul marinho (Padrão: círculo com raios)
 */
function INBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="in-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="33%" stopColor="#FFFFFF" />
          <stop offset="66%" stopColor="#138808" />
          <stop offset="100%" stopColor="#000080" />
        </linearGradient>
        <pattern id="in-pattern" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <circle cx="30" cy="30" r="3" fill="rgba(255,255,255,0.08)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#in-grad)" />
      <rect width="100%" height="100%" fill="url(#in-pattern)" opacity="0.1" />
      <circle cx="15%" cy="20%" r="100" fill="rgba(255,153,51,0.08)" />
      <circle cx="85%" cy="80%" r="160" fill="rgba(19,136,8,0.06)" />
    </svg>
  );
}

/**
 * Quênia — Preto, vermelho, verde com branco (Padrão: escudo estilizado)
 */
function KEBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ke-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1A1A1A" />
          <stop offset="25%" stopColor="#BB0000" />
          <stop offset="50%" stopColor="#006600" />
          <stop offset="75%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#1A1A1A" />
        </linearGradient>
        <pattern id="ke-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 20 L20 0 M20 40 L40 20" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ke-grad)" />
      <rect width="100%" height="100%" fill="url(#ke-pattern)" opacity="0.1" />
      <circle cx="15%" cy="25%" r="90" fill="rgba(187,0,0,0.06)" />
      <circle cx="85%" cy="75%" r="130" fill="rgba(0,102,0,0.05)" />
    </svg>
  );
}

/**
 * Nigéria — Verde e branco (Padrão: listras verticais suaves)
 */
function NGBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ng-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="33%" stopColor="#008751" />
          <stop offset="66%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#008751" />
        </linearGradient>
        <pattern id="ng-pattern" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
          <rect width="15" height="30" fill="rgba(255,255,255,0.06)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ng-grad)" />
      <rect width="100%" height="100%" fill="url(#ng-pattern)" opacity="0.08" />
      <circle cx="20%" cy="30%" r="100" fill="rgba(0,135,81,0.07)" />
      <circle cx="80%" cy="70%" r="140" fill="rgba(255,255,255,0.05)" />
    </svg>
  );
}

/**
 * Gana — Vermelho, amarelo, verde com estrela negra (Padrão: estrela geométrica)
 */
function GHBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="gh-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#CE1126" />
          <stop offset="33%" stopColor="#FCD116" />
          <stop offset="66%" stopColor="#006B3F" />
          <stop offset="100%" stopColor="#CE1126" />
        </linearGradient>
        <pattern id="gh-pattern" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M25 0 L40 20 L50 25 L40 30 L25 50 L10 30 L0 25 L10 20 Z" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#gh-grad)" />
      <rect width="100%" height="100%" fill="url(#gh-pattern)" opacity="0.1" />
      <circle cx="20%" cy="20%" r="100" fill="rgba(255,209,22,0.07)" />
      <circle cx="80%" cy="80%" r="140" fill="rgba(0,107,63,0.06)" />
    </svg>
  );
}

/**
 * Global/Fallback — Azul neutro suave (Padrão: gradiente circular)
 */
function GLOBALBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="global-grad" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#1E6B9C" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </radialGradient>
        <pattern id="global-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="2" fill="rgba(255,255,255,0.06)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#global-grad)" />
      <rect width="100%" height="100%" fill="url(#global-pattern)" opacity="0.08" />
      <circle cx="30%" cy="30%" r="100" fill="rgba(14,165,233,0.06)" />
      <circle cx="70%" cy="70%" r="140" fill="rgba(30,107,156,0.05)" />
    </svg>
  );
}

const REGION_BACKGROUNDS: Record<CountryCode, () => JSX.Element> = {
  MZ: MZBackground,
  BR: BRBackground,
  PT: PTBackground,
  GB: GBBackground,
  AO: AOBackground,
  ZA: ZABackground,
  IN: INBackground,
  KE: KEBackground,
  NG: NGBackground,
  GH: GHBackground,
  GLOBAL: GLOBALBackground,
};

export function RegionalBackground({ className }: RegionalBackgroundProps) {
  const { country } = useCountry();
  const code = getCountryCode(country?.id);
  const Background = REGION_BACKGROUNDS[code] || REGION_BACKGROUNDS.GLOBAL;

  return (
    <div className={`absolute inset-0 z-0 overflow-hidden pointer-events-none ${className || ''}`}>
      <Background />
    </div>
  );
}
