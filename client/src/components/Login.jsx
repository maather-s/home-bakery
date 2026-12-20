import React, { useState } from 'react';
import BrandPanel from './BrandPanel';


export default function Login({ onNavigateToRegister, onLoginSuccess, admin }) {
  const [formData,setFormData]=useState({email:'',password:'',fullName:'',phone:''});
  const [errorMessage,setErrorMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const handleChange=e=>setFormData({...formData,[e.target.name]:e.target.value});
  const handleSubmit=async e=>{
    e.preventDefault();
    setBusy(true);
    try{await onLoginSuccess(formData)}
    catch(error){setErrorMessage(error.message)}
    finally{setBusy(false)}
  };

  return (
    <div className="bg-[#fff7ee] flex flex-col lg:flex-row min-h-screen w-full relative" data-name="Login">
      {/* Brand Panel */}
      <BrandPanel />

      {/* Form Panel */}
      <div className="bg-[#fff7ee] flex flex-1 flex-col items-center justify-center p-6 sm:p-10 lg:p-16 relative" data-name="form-panel">
        <div className="w-full max-w-[420px] flex flex-col gap-[18px]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px] w-full" data-name="form">
              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <h2 className="font-bold text-[#3b2417] text-[32px] leading-tight">
                  {admin?'Administrator login':'Welcome to Home Bakery'}
                </h2>
                <p className="font-normal text-[#8a7568] text-[15px] leading-[22px]">
                  Log in to explore home bakeries and order your favourites.
                </p>
              </div>

              {errorMessage && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-xl">
                  {errorMessage}
                </div>
              )}

              {/* Field: Email */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Email">
                <label htmlFor="login-email" className="font-medium text-[#3b2417] text-[13px]">
                  Email
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="login-email"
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

              {/* Field: Password */}
              <div className="flex flex-col gap-[6px] w-full" data-name="field/Password">
                <label htmlFor="login-password" className="font-medium text-[#3b2417] text-[13px]">
                  Password
                </label>
                <div className="bg-white border border-[#eadccb] rounded-[12px] h-[50px] px-[16px] flex items-center w-full focus-within:border-[#b9471f] focus-within:ring-2 focus-within:ring-[#b9471f]/15 transition-all">
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full h-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#b3a398] text-[15px]"
                  />
                </div>
              </div>

              {/* Forgot Password Row */}
              <div className="flex justify-end -mt-1" data-name="forgot-row">
                <a
                  href="#forgot-password"
                  
                  className="font-semibold text-[#b9471f] text-[13px] hover:underline cursor-pointer"
                >
                  Forgot password?
                </a>
              </div>

              {/* Button: Log in */}
              <button
                disabled={busy} type="submit"
                className="bg-[#b9471f] hover:bg-[#a03c18] active:bg-[#8f3312] text-white font-semibold text-[16px] h-[52px] rounded-[12px] flex items-center justify-center cursor-pointer transition-colors mt-1 shadow-sm"
                data-name="btn-login"
              >
                Log in
              </button>

              {/* Switch Row */}
              <div className="flex items-center justify-center gap-[6px] text-[14px] text-[#8a7568] mt-1" data-name="switch-row">
                <span>New to Home Bakery?</span>
                <button
                  type="button"
                  onClick={onNavigateToRegister}
                  className="font-semibold text-[#b9471f] hover:underline cursor-pointer"
                >
                  Create account
                </button>
              </div>

              {/* Admin Link */}
              <div className="flex justify-center mt-2">
                <a
                  href={admin?'#login':'#admin-login'}
                  className="font-medium text-[#8b7568] text-[13px] hover:text-[#3b2417] transition-colors cursor-pointer"
                >
                  {admin?'Customer login':'Admin? Sign in to the admin panel →'}
                </a>
              </div>
            </form>        </div>
      </div>
    </div>
  );
}
