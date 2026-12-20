import {useState} from 'react';
import {api} from '../api';

export default function ForgotPassword({hash}){
  const token=new URLSearchParams(hash.split('?')[1]).get('token');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  async function submit(event){
    event.preventDefault();
    const {email,password,confirm}=Object.fromEntries(new FormData(event.currentTarget));
    if(token && password!==confirm) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      if(token){
        await api('account/reset',{token,password});
        setMessage('Your password has been changed. Log in with your new password.');
      }else{
        const result=await api('account/forgot',{email});
        setMessage(result.preview
          ? 'Local preview only. If the account exists, open %USERPROFILE%\\.home-bakery\\mail\\latest-reset.txt for the reset link. It expires in 15 minutes.'
          : 'If the account exists, check your inbox for a link valid for 15 minutes.');
      }
    } catch(err){setError(err.message)}
    finally {setBusy(false)}
  }
  return <>
    <h1>{token?'Reset password':'Forgot password?'}</h1>
    {message ? <p role="status">{message}</p> : <form onSubmit={submit}>
      {token ? <>
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} required/></label>
        <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={8} required/></label>
      </> : <>
        <p>Enter the email address you used to sign up for Home Bakery.</p>
        <label>Email<input name="email" type="email" autoComplete="email" required/></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy?'Please wait…':token?'Update password':'Request reset link'}</button>
    </form>}
    {token && !message && <a href="#forgot-password">Request a new link</a>}
    <a href="#login">Back to login →</a>
  </>;
}
