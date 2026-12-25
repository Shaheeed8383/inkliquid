/* ---------- your mask talks: the voices ----------
   The colour of a mask's eyes decides how it speaks, so all 777 have a voice. Every line is
   written here in advance. Masks tease the trade, never the person, and never push anyone to
   trade more. The story page and the terminal share this file. */
const VOICE_MASKS=[
 ['wicked-drifter','Wicked Drifter','bc7a2ff7cb','savage'],['broken-oracle','Broken Oracle','dd092846d6','royal'],['quiet-marlin','Quiet Marlin','2b3b301c15','hot'],['spectral-drifter','Spectral Drifter','683e98e6b4','kind'],
 ['wicked-mantis','Wicked Mantis','b4b17a432b','cold'],['broken-whale','Broken Whale','ed29fd72db','cold'],['sunken-badger','Sunken Badger','9119a1e62e','smug'],['sleepless-raven','Sleepless Raven','2a8330a43f','cold'],
 ['burning-ghost','Burning Ghost','69a565f673','savage'],['patient-fox','Patient Fox','c8c655e9d0','royal'],['distant-prophet','Distant Prophet','5a1e2363cd','wise'],['sleepless-hornet','Sleepless Hornet','0fa2090d18','smug'],
 ['feral-oracle','Feral Oracle','7cf634a0f8','cold'],['distant-heron','Distant Heron','4eaac63973','drama'],['restless-shark','Restless Shark','6e83fb70a3','royal'],['velvet-shark','Velvet Shark','ae7257154e','drama']
].map(([id,name,pic,mood])=>({id,name,mood,img:`/assets/masks/${pic}.webp`}));
const VOICES={
 savage:{name:'Savage',eyes:'Crimson eyes',tone:'#ff5a68',
  hello:['Oh good. Another expert.','You picked me? Brave.'],
  crazy:['Bold. Not smart. Bold.','That much leverage? I’ll get the shovel.','I’ve seen shorter trades. Not many.'],
  win:['Even a stopped clock.','Fine. That was decent.','Look at you, reading a chart.','Don’t frame it. It was one trade.'],
  big:['Okay. Who are you and what did you do with my trader?','I had an insult ready. Wasted.','Disgusting. Well done.'],
  loss:['You did that on purpose?','The chart had one job. So did you.','I’ve seen better entries at a car park.','Cute. Was that the plan?'],
  liq:['That wasn’t a trade. That was a donation.','Wiped out. I barely had time to laugh.','The stop loss button is free, you know.','Gone. Like your plan.'],
  quick:['In and out. Like a scared cat.','Blink and you missed it. I didn’t blink.'],rest:['Three in a row. Go outside. The sun is free.']},
 royal:{name:'Royal',eyes:'Violet eyes',tone:'#b08bff',
  hello:['You may trade for me.','Stand up straight. We’re about to begin.'],
  crazy:['We do not usually gamble the palace.','How theatrical. Proceed.','The court is holding its breath.'],
  win:['Acceptable.','We are mildly pleased.','A tidy piece of work.','You may tell the others.'],
  big:['Open the good glasses.','Now that is how one leaves a trade.','The court rises. Briefly.'],
  loss:['We shall not speak of this at dinner.','A small embarrassment. Ours, sadly.','We expected more. We always do.','Fetch us a better entry.'],
  liq:['The kingdom has fallen. Who left the gate open?','We are ruined. On paper, thankfully.','Lower the flags.','History will be unkind to that entry.'],
  quick:['Leaving so soon? How rude.','We had only just sat down.'],rest:['Three defeats. The court will now take a walk.']},
 hot:{name:'Hot-headed',eyes:'Ember eyes',tone:'#ff9a55',
  hello:['Finally! Let’s move!','I’ve been waiting all day!'],
  crazy:['YES. Wait. How much?','My eyes are watering and I don’t have tears!','Okay that’s a lot, even for me!'],
  win:['HA! Told you! I told everyone!','That’s it! That’s the one!','Green! Look at it! GREEN!','I felt that in my forehead!'],
  big:['I’M SCREAMING. YOU CAN’T HEAR IT BUT I AM.','Somebody ring a bell!','I need to lie down!'],
  loss:['WHO moved that candle?!','No no no. Rude. RUDE.','I want to speak to the chart’s manager!','I’m not angry. I’m on fire. It’s different!'],
  liq:['WE HAD IT. WE HAD IT AND IT LEFT.','I didn’t even get to shout properly!','That candle knows what it did!','I’m going to go and yell at a wall!'],
  quick:['Already?! I was still cheering!','That was four heartbeats!'],rest:['Three! Okay. Even I’m going to sit down. You too.']},
 kind:{name:'Kind',eyes:'Mint eyes',tone:'#7ff0c4',
  hello:['Hi. I’m on your side.','Ready when you are. No rush.'],
  crazy:['That’s a big step. Are you sure about it?','I’ll hold your hand. It’s a lot of leverage.','Remember to breathe on this one.'],
  win:['That was patient. I liked that.','See? You knew what you were doing.','Nice one. Write down why it worked.','I’m proud of that exit.'],
  big:['Oh wow. I might cry, and I’m porcelain inside.','Remember this feeling. It’s a good one.','You did that. Really.'],
  loss:['It happens. The next lesson is free too.','You closed it. That takes some courage.','A small bruise. You’re okay.','Good traders lose too. They write it down.'],
  liq:['Oh. Come here. It was paper, remember?','That one hurt. Nothing real was lost.','A stop loss would have helped. No judgement.','We’ll learn more from this than from a win.'],
  quick:['Quick one. Did it do what you wanted?','In and out. That’s allowed.'],rest:['Three in a row is tiring. Take a break. I’ll be here.']},
 cold:{name:'Cold',eyes:'Cyan eyes',tone:'#6fe6ff',
  hello:['Noted.','I’ll be watching.'],
  crazy:['Statistically unwise.','Your margin for error is now decorative.','Interesting. For me.'],
  win:['Correct.','Expected.','Adequate. Continue.','The number went up. So it goes.'],
  big:['An outlier. Recorded.','I felt something. It passed.','Unusual. Good, but unusual.'],
  loss:['Incorrect.','I saw it before you did.','You hesitated.','The chart was clear. You weren’t.'],
  liq:['Terminated.','The price did not hate you. It didn’t notice you.','Zero is also a number.','As calculated.'],
  quick:['Brief.','That trade had no second act.'],rest:['Three losses. Stop. That is not a suggestion.']},
 smug:{name:'Smug',eyes:'Gold eyes',tone:'#ffd36f',
  hello:['You have taste. We’ll work on the rest.','Lucky you. You got me.'],
  crazy:['Ambitious. I’d have done it better.','Big number. Hope you brought a big brain.','I’ll be over here, being right.'],
  win:['You’re welcome.','I was thinking the same thing, but earlier.','Ah. My influence is showing.','Nice. I taught you that.'],
  big:['Put my face on that receipt.','We did it. Mostly me.','I look incredible in green.'],
  loss:['For the record, I said nothing. Very loudly.','That one was all you.','I’d never have clicked that.','Hm. Awkward. For you.'],
  liq:['I’m going to pretend I’m someone else’s mask.','Wow. Not a scratch on me, though.','I did raise an eyebrow. You missed it.','We won’t be posting that one.'],
  quick:['Was that a trade or a sneeze?','Short. Unlike my list of talents.'],rest:['Three misses. Take a break. My face needs it.']},
 wise:{name:'Wise',eyes:'Ice eyes',tone:'#d6e7ff',
  hello:['The market was here before you. Sit.','Begin slowly.'],
  crazy:['The tallest ladder has the longest fall.','A small push is enough at this height.','Wind and fire. Be careful with both.'],
  win:['The patient hand is paid.','Good. Now forget it.','You waited. The river came to you.','A quiet win is still a win.'],
  big:['Even mountains nod sometimes.','Remember how small you felt before it.','Today the tide was yours.'],
  loss:['The tide goes out. That is its job.','You paid for a lesson. Keep the lesson.','The wave was there. You looked at the sun.','Loss is a teacher with no patience.'],
  liq:['All ice melts.','The bridge was thin. You ran.','An ending. Write down how it began.','Nothing left. So, nothing to carry.'],
  quick:['A spark, not a fire.','The door opened and closed.'],rest:['Three storms. Even the sea rests.']},
 drama:{name:'Dramatic',eyes:'Magenta eyes',tone:'#ff7cc6',
  hello:['At last. My stage. My light. My trader.','I hope you’re ready to feel things.'],
  crazy:['Oh, this is the bit where the music changes.','I gasped. Did you hear me gasp?','If we go down, we go down beautifully.'],
  win:['Bravo! Flowers! Where are my flowers?','And the crowd goes wild. I’m the crowd.','A triumph. In one act.','I laughed. I cried. I took profit.'],
  big:['CURTAIN! Leave them wanting more!','They’ll make a film about this. I’ll play me.','I’m not shaking. The chandelier is.'],
  loss:['Betrayed! By a candle!','I shall never love a chart again. Until lunch.','And in the third act, everything went wrong.','Hold me. No, wait. I have no arms.'],
  liq:['Tell my story. Leave out the leverage.','The lights go down. Someone sobs. It’s me.','Gone! So young! So overleveraged!','Exit, pursued by a candle.'],
  quick:['That was a trailer, not a film.','Over? I hadn’t even found my light!'],rest:['Three tragedies in a row. We need an interval. A long one.']}
};
const VOICE_MOODS=Object.keys(VOICES);
const voiceHash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0};
const voiceMask=id=>VOICE_MASKS.find(m=>m.id===id)||null;
/* What just happened, in one word. A wipe-out always comes first. */
function voiceMoment(h){
 const roe=h.col>0?h.pnl/h.col*100:0;
 if(h.why==='liq')return 'liq';if(roe>=100)return 'big';if(h.t-h.t0<30000&&Math.abs(roe)<20)return 'quick';return h.pnl>0?'win':h.pnl<0?'loss':'quick';
}
/* Never the same line twice in a row. */
const voiceLast={};
function voiceLine(mood,moment){
 const all=VOICES[mood][moment],key=mood+moment;let i=Math.floor(Math.random()*all.length);if(all.length>1&&i===voiceLast[key])i=(i+1)%all.length;voiceLast[key]=i;return all[i];
}
/* ---- end of voices ---- */
