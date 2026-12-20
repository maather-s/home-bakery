import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';

export function resetDelivery(port,local) {
  const {RESEND_API_KEY,RESET_FROM,APP_URL}=process.env;
  if(RESEND_API_KEY && RESET_FROM && APP_URL?.startsWith('https://')){
    return async (email,token)=>{
      const link=new URL('/#forgot-password?token='+token,APP_URL);
      const response=await fetch('https://api.resend.com/emails',{
        method:'POST',
        headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({from:RESET_FROM,to:[email],subject:'Reset your Home Bakery password',
          text:'Open this link within 15 minutes to reset your password. If you did not request it, ignore this email.\n'+link}),
        signal:AbortSignal.timeout(10000)
      });
      if(!response.ok) throw new Error('Email delivery failed');
    };
  }
  if(local && process.argv.includes('--dev')){
    const directory=join(homedir(),'.home-bakery','mail');
    return Object.assign(async (email,token)=>{
      await mkdir(directory,{recursive:true,mode:0o700});
      await writeFile(join(directory,'latest-reset.txt'),
        email+'\nhttp://127.0.0.1:'+port+'/#forgot-password?token='+token+'\nExpires in 15 minutes.',
        {mode:0o600});
    },{preview:true});
  }
}
