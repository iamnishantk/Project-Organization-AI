
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 tracking-tight">
        Project Organize AI
      </h1>
      <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-400">
        Upload a photo of a messy space, and watch AI transform it into a clean, organized, and beautiful room.
      </p>
    </header>
  );
};

export default Header;
