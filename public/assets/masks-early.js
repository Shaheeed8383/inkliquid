// The early access form, on the home page and the masks page.
const early=document.querySelector('#early'),note=document.querySelector('#earlySay'),box=document.querySelector('#earlyWallet');
if(early)early.onsubmit=async e=>{
 e.preventDefault();const b=early.querySelector('button'),tell=(m,c)=>{note.textContent=m;note.className=c};b.disabled=true;tell('Adding you…','');
 try{const r=await fetch('/api/masks/early',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({wallet:box.value})}),j=await r.json();
  if(!r.ok)throw Error(j.error);early.reset();tell(j.already?'You’re already on the list.':'You’re on the list. Follow @INKliquidxyz on X for the date.','good')}
 catch(x){tell(x instanceof TypeError||!x.message?'That didn’t go through. Please try again.':x.message,'bad')}finally{b.disabled=false}
};
