import React, { useState } from 'react';
import BrandPanel from './BrandPanel';

export default function Register({ onNavigateToLogin, onRegisterSuccess }) {
  const [formData,setFormData]=useState({email:'',password:'',fullName:'',phone:''});
  const [errorMessage,setErrorMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const handleChange=e=>setFormData({...formData,[e.target.name]:e.target.value});
  const handleSubmit=async e=>{
    e.preventDefault();
    setBusy(true);
    try{await onRegisterSuccess(formData)}
    catch(error){setErrorMessage(error.message)}
    finally{setBusy(false)}
  };

  return (
    <div className="bg-[#fff7ee] flex flex-col lg:flex-row min-h-screen w-full relative" data-name="Register">
      {/* Brand Panel */}
      <BrandPanel />

      {/* Form Panel */}
      <div className="bg-[#fff7ee] flex flex-1 flex-col items-center justify-center p-6 sm:p-10 lg:p-16 relative" data-name="form-panel">
        <div className="w-full max-w-[420px] flex flex-col gap-[18px]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px] w-full" data-name="form">
              {errorMessage && <p role="alert">{errorMessage}</p>}
              <div className="flex flex-col gap-1.5">
                <h2 className="font-bold text-[#3b2417] text-[32px] leading-tight">
                  Create your account
                </h2>
                <p className="font-normal text-[#8a7568] text-[15px] leading-[22px]">
                  Sign up to discover home bakeries near you and place your first order.
                </p>
              </div>

              {/* Field: Full Name */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Full name">
                <label htmlFor="reg-fullname" className="font-medium text-[#3b2417] text-[13px]">
                  Full name
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="reg-fullname"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Aisha Al Balushi"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full h-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#b3a398] text-[15px]"
                  />
                </div>
              </div>

              {/* Field: Email */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Email">
                <label htmlFor="reg-email" className="font-medium text-[#3b2417] text-[13px]">
                  Email
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    spellCheck="false"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full h-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#b3a398] text-[15px]"
                  />
                </div>
              </div>

              {/* Field: Phone number */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Phone number">
                <label htmlFor="reg-phone" className="font-medium text-[#3b2417] text-[13px]">
                  Phone number
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="+968 9XXX XXXX"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full h-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#b3a398] text-[15px]"
                  />
                </div>
              </div>

              {/* Field: Password */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Password">
                <label htmlFor="reg-password" className="font-medium text-[#3b2417] text-[13px]">
                  Password
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full h-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#b3a398] text-[15px]"
                  />
                </div>
              </div>

              {/* Button: Create account */}
              <button
                disabled={busy} type="submit"
                className="bg-[#b9471f] hover:bg-[#a03c18] active:bg-[#8f3312] text-white font-semibold text-[16px] h-[52px] rounded-[12px] flex items-center justify-center cursor-pointer transition-colors mt-1 shadow-sm"
                data-name="btn-create-account"
              >
                Create account
              </button>

              {/* Switch Row */}
              <div className="flex items-center justify-center gap-[6px] text-[14px] text-[#8a7568] mt-1" data-name="switch-row">
                <span>Already have an account?</span>
                <button
                  type="button"
                  onClick={onNavigateToLogin}
                  className="font-semibold text-[#b9471f] hover:underline cursor-pointer"
                  data-name="link-to-login"
                >
                  Log in
                </button>
              </div>
            </form>        </div>
      </div>
    </div>
  );
}
