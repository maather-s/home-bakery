import React from 'react';

export default function BrandPanel() {
  return (
    <div 
      className="bg-[#3b2417] text-[#fff7ee] w-full lg:w-[640px] shrink-0 p-8 sm:p-12 lg:p-[64px] flex flex-col justify-between min-h-[380px] lg:min-h-screen relative overflow-hidden" 
      data-name="brand-panel"
    >
      {/* Logo */}
      <div className="font-bold text-[24px] text-[#fff7ee] leading-normal flex items-center gap-3" data-name="logo">
        <span>🧁</span>
        <span>Home Bakery</span>
      </div>

      {/* Brand Copy */}
      <div className="flex flex-col gap-[18px] mt-12 lg:mt-auto" data-name="brand-copy">
        <div className="text-[40px] sm:text-[44px] leading-normal select-none tracking-wide">
          🥐 &nbsp;🍰 &nbsp;🍯 &nbsp;🥧
        </div>
        <h1 className="font-bold text-[34px] sm:text-[44px] leading-[1.18] sm:leading-[52px] text-[#fff7ee] tracking-tight">
          Fresh from your neighbourhood kitchens.
        </h1>
        <p className="font-normal text-[16px] sm:text-[18px] leading-[26px] sm:leading-[28px] text-[#d9c3a5]">
          Discover and order homemade sweets, desserts and pastries from home bakers in Bousher and Al Khuwair.
        </p>
      </div>
    </div>
  );
}
