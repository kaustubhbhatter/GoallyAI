import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: React.ReactNode;
}

const Input: React.FC<InputProps> = ({ label, icon, className = '', ...props }) => {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-300 mb-1 ml-1">
        {label}
      </label>
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-white transition-colors">
          {icon}
        </div>
        <input
          className={`
            w-full pl-10 pr-4 py-3 bg-black/40 border border-gray-600 rounded-lg 
            text-white placeholder-gray-500 
            focus:outline-none focus:border-white focus:ring-1 focus:ring-white 
            transition-all duration-200
            ${className}
          `}
          {...props}
        />
      </div>
    </div>
  );
};

export default Input;