
import React from 'react';
import { COLORS } from '../constants';

interface SousAvatarProps {
  isThinking?: boolean;
}

const SousAvatar: React.FC<SousAvatarProps> = ({ isThinking }) => {
  return (
    <div className={`relative flex items-center justify-center w-12 h-12 rounded-full border-2 border-[${COLORS.COPPER}] bg-white shadow-sm overflow-hidden`}>
      <svg 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke={COLORS.COPPER} 
        strokeWidth="1.5" 
        className={`w-8 h-8 ${isThinking ? 'animate-bounce' : ''}`}
      >
        <path d="M6 10c0-4.418 3.582-8 8-8s8 3.582 8 8v2H6v-2z" />
        <path d="M4 12h16c1.105 0 2 .895 2 2v2H2v-2c0-1.105.895-2 2-2z" />
        <path d="M4 16h16v4H4v-4z" />
      </svg>
    </div>
  );
};

export default SousAvatar;
