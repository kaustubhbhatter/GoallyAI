import React from 'react';
import { BACKGROUND_IMAGE_URL } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-noir-900 text-white">
      {/* Background Image Layer */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat grayscale brightness-[0.7] contrast-[1.1]"
        style={{ backgroundImage: `url(${BACKGROUND_IMAGE_URL})` }}
      />
      
      {/* Overlay Gradient for better text legibility */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/30" />
      
      {/* Content */}
      <div className="relative z-20 min-h-screen flex flex-col">
        {children}
      </div>
    </div>
  );
};

export default Layout;