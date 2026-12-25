// The Graveyard: wiped-out paper trades, shown only when their trader chose to bury them.
// A stone holds the day's codename, the trade and how long it lasted. No account id, entry price or balance.
export const GRAVES_SHOWN=60,GRAVES_KEPT=20,GRAVES_A_DAY=5;
const LINES={
 huge:['It felt reasonable at the time.','Blinked.','It was a very small move.','Never saw it coming. Nobody could.','Asked for speed. Got it.'],
 fast:['Barely got to say hello.','Gone before the coffee was ready.','Short trade. Long story.','We hardly knew it.'],
 slow:['Held on longer than most.','Went out slowly, then all at once.','Had a good run. Mostly sideways.','Stayed until the very end.'],
 long:['It was going to bounce.','Zoom out, they said.','Bought the dip. It kept dipping.','Up only, until it wasn’t.'],
 short:['It could not go higher. It went higher.','Called the top. Called it early.','Right idea. Wrong hour.','Stood in front of a green candle.'],
 any:['The stop loss was tomorrow’s plan.','Read half a thread.','Only looked away for a second.','Trusted the trend. The trend moved on.','Said ‘just one more minute’.']
};
export function epitaph(h,pick){
 const life=h.t-h.t0,sets=[LINES.any,h.s>0?LINES.long:LINES.short];
 if(h.lev>=500)sets.unshift(LINES.huge,LINES.huge);if(life<6e4)sets.unshift(LINES.fast);else if(life>36e5)sets.unshift(LINES.slow);
 const all=sets.flat();return all[pick%all.length];
}
export const stone=(id,h,name,pick)=>({id,name,m:h.m,s:h.s,lev:h.lev,lost:h.col,life:Math.max(0,h.t-h.t0),t:h.t,line:epitaph(h,pick)});
let cache=null;
export const forgetGraves=()=>{cache=null};
export async function graveyard(store,now=Date.now()){
 if(cache&&now-cache.at<15000)return cache.data;
 const all=[...(await store('graves').all()).values()].filter(g=>g?.id).sort((a,b)=>b.t-a.t);
 const quickest=all.reduce((a,g)=>!a||g.life<a.life?g:a,null);
 const data={count:all.length,quickest,stones:all.slice(0,GRAVES_SHOWN)};cache={at:now,data};return data;
}
