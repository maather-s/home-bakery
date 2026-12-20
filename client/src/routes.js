const publicPages=['login','admin-login','register','forgot-password'];

export function resolvePage(hash,user){
  if(hash.startsWith('#forgot-password?')) return 'forgot-password';
  const page=hash.slice(1);
  if(!user && !publicPages.includes(page)) return 'login';
  return page || 'login';
}
