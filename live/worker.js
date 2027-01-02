// Claim the Gap, online games. One Room (a Durable Object) holds one match between two phones.
// The room deals, checks every move and keeps score, and sends each player only their own letters.
// The rules in this first part are copied from play/index.html. If a rule changes there, change it here too.
import { DurableObject } from 'cloudflare:workers';

const BAG='aaaaaaaaaaabbbcccddddeeeeeeeeeeeeeeeffggghhhiiiiiiiiijkklllllmmmnnnnnoooooooopppqrrrrrrsssssssttttttuuuuuvwwxyyz';
const GRADES=[
 'ad ae al as at ba bd be bg bl bn br bs bt cd cn cp cr cs ct dc dd de dm dn dr ds ed el en er es et fe fn fr ft gl gn gr gs gt hd hl hm hn hr hs ht ie is la ld le lg lm ln lp lr ls lt md ml mn mr ms mt ns nt od oe ol or os ot pc pd pe pl pn pp pr ps pt ra rb rd re rg rm rn rp rs rt sa sd se sl sn sr ss st sy td te tl tm tn tp tr ts ue us vl vn vs wd wn wr ws',
 'aa ag ah ai ak am an ao ap ar ay bo by ca cb ce ci cl cm co cu cy da db dg dl dp dt dw dy ee ek em ep fa fd fl fs ga gd ge go gy ha he hp id ik il in ir it kd kn kr ks lb lc li lo lv lw ly mc mg na nd ne nl nn no np nr nw ny of ok om on op pa pi po py rc ri rl ro rv rw ry sb sc sg si sm so sp su ta tb tc tg ti to tt ty ud uk ul ut vd vr vt we wl wt wy yn zn',
 'ab ac af au av bc bi bu cc cf cv df di do du dv ea eb ec ef eg eh ei eo eu ev ey fc fi fo fu gi gu hb hc hi ho hu ia ib ic if ig ih ii im io ip iu iv iy ka ke ko kt lf lu lz ma me mi mo mu nb nc nf ng nh ni nm nu oa ob oc og oh oi oo ou ov oy pu qa qe qi rf rh rr ru rz sf sh sv tf th tu tv ua ub uc uf ug uh ui um un uo up ur uu vc wa wi wo xe ya ye yi yl yo yr zd'].map(s=>s.split(' '));
const MIX={6:[[4,2,0],[2,3,1],[1,3,2]],10:[[6,3,1],[4,4,2],[2,4,4]],12:[[7,4,1],[5,5,2],[3,5,4]]};
const shuf=a=>{for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const isV=l=>'aeiou'.includes(l),QUOTA={refill:[3,4],fixed:[6,9]};
const LINES=[0,0,0,5,10,15,20],COUNT=['','','','three','four','five','six'],STEAL=2,SWAPS=3,points=n=>n+(n>4?(n-4)*(n-3)/2:0);
const RARE='jqxz',BONUS=3,isRare=l=>RARE.includes(l),rareIn=(w,at,gap)=>[...w].filter((l,k)=>isRare(l)&&k!==at&&k!==at+gap+1).length,value=(w,at,gap)=>points(w.length)+BONUS*rareIn(w,at,gap);
const onBoard=(x,i,k)=>x.word?k>=i-x.at&&k<i-x.at+x.word.length:k===i||k===i+x.gap+1;
const legal=(x,w,i,p)=>!x.word||(x.by!==p&&w.length>=x.word.length+STEAL&&i>=x.at&&w.startsWith(x.word,i-x.at));
function tally(rows){const words=[0,0],line=[0,0],run={};rows.forEach(x=>{if(x.word)words[x.by]+=x.pts});
 for(const c of[0,1])for(let i=c;i<rows.length;i+=2){const by=rows[i].word&&rows[i].by,t=[];if(!rows[i].word)continue;while(rows[i]?.word&&rows[i].by===by){t.push(i);i+=2}i-=2;if(t.length>2){line[by]+=LINES[t.length];t.forEach(j=>run[j]=t.length)}}
 return{words,line,run,total:[words[0]+line[0],words[1]+line[1]]}};
function deal(n,level){for(;;){const out=[],seen={};MIX[n][level].forEach((want,g)=>{for(const p of shuf([...GRADES[g]])){if(!want)break;const c={...seen};for(const l of p)c[l]=(c[l]||0)+1;if([...p].some(l=>c[l]>(l==='u'?1:2)))continue;Object.assign(seen,c);out.push(p);want--}});if(out.length===n)return shuf(out)}}

const title=k=>k[0].toUpperCase()+k.slice(1),inLine=n=>COUNT[n]+' in a line';
const WEEK=7*864e5,reply=(o,status=200,h={})=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json',...h}});
const allowed=o=>/^https:\/\/((www\.)?claimthegap\.com|([a-z0-9-]+\.)?claimthegap\.pages\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o||'');
const random=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const clean=n=>typeof n==='string'?[...n.replace(/[\p{C}]/gu,'').trim()].slice(0,12).join(''):'';
const oneOf=(v,list)=>list.includes(v)?v:list[0];

// POST /new starts a match, GET /room/CODE describes it, POST /room/CODE/join takes the second seat, and GET /room/CODE/play opens the live connection.
export default{async fetch(req,env){
 const origin=req.headers.get('origin'),ok=allowed(origin),cors=ok?{'access-control-allow-origin':origin,vary:'origin'}:{};
 if(!ok)return reply({error:'Not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{headers:{...cors,'access-control-allow-methods':'GET,POST','access-control-allow-headers':'content-type','access-control-max-age':'86400'}});
 const path=new URL(req.url).pathname,room=c=>env.ROOMS.get(env.ROOMS.idFromName(c)),m=path.match(/^\/room\/([a-z2-9]{8})(?:\/(join|play))?$/);
 try{
  if(m?.[2]==='play')return req.headers.get('upgrade')==='websocket'?room(m[1]).fetch(req):reply({error:'Not found'},404,cors);
  let body={};if(req.method==='POST'){const t=await req.text();if(t.length>1000)return reply({error:'Too long'},413,cors);body=JSON.parse(t)||{}}
  if(path==='/new'&&req.method==='POST'){const code=random(8);return reply({code,...await room(code).open(body)},200,cors)}
  if(m&&m[2]==='join'&&req.method==='POST'){const r=await room(m[1]).join(body.name);return reply(r,r.error?409:200,cors)}
  if(m&&!m[2]&&req.method==='GET'){const r=await room(m[1]).about();return reply(r,r.error?404:200,cors)}
 }catch(e){if(e instanceof SyntaxError)return reply({error:'Bad request'},400,cors);console.error(e);return reply({error:'Something went wrong'},500,cors)}
 return reply({error:'Not found'},404,cors)}};

let list=null;
// The word list stays one string: searching it is quicker than building a table each time the service wakes up.
async function known(w,url){if(!list){const r=await fetch(url);if(!r.ok)throw Error('No word list');list='\n'+(await r.text()).replaceAll('\r','')+'\n'}return list.includes(`\n${w}\n`)||list.includes(`\n${w}*\n`)}

export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);ctx.blockConcurrencyWhile(async()=>{this.g=await ctx.storage.get('g')||null})}
 // Saves the match, then sets one alarm: the end of this turn, or a week without a move, after which the room is deleted.
 async keep(){const g=this.g;await this.ctx.storage.put('g',g);await this.ctx.storage.setAlarm(g.deadline||Date.now()+WEEK)}
 async open(b){if(this.g)throw Error('Room in use');const token=random(24);
  this.g={set:{mode:oneOf(b.mode,['refill','fixed']),n:oneOf(b.n,[10,6,12]),level:oneOf(b.level,[1,0,2]),time:oneOf(b.time,[0,1,2,3]),games:oneOf(b.games,[1,3,5,7])},names:[clean(b.name)||'Player 1'],tokens:[token],played:[],seq:0,ready:[false,false]};await this.keep();return{token}}
 about(){const g=this.g;return g&&!g.gone?{host:g.names[0],full:g.tokens.length>1,games:g.set.games}:{error:'gone'}}
 async join(name){const g=this.g;if(!g||g.gone)return{error:'gone'};if(g.tokens.length>1)return{error:'full'};
  const token=random(24);let n=clean(name)||'Player 2';if(n.toLowerCase()===g.names[0].toLowerCase())n+=' 2';g.names.push(n);g.tokens.push(token);this.start();await this.keep();this.tell();return{token}}
 start(){const g=this.g,{mode,n,level}=g.set,q=QUOTA[mode],bags=[shuf([...BAG].filter(isV)),shuf([...BAG].filter(l=>!isV(l)))],hand=()=>[...bags[0].splice(0,q[0]),...bags[1].splice(0,q[1])],turn=g.played.length%2;
  Object.assign(g,{bags,left:[0,1].map(()=>({switch:1,expand:1,collapse:1})),rows:deal(n,level).map(p=>({a:p[0],b:p[1],gap:1})),racks:[hand(),hand()],turn,last:false,idle:0,over:false,ready:[false,false],ev:null,msg:`${g.names[turn]} goes first.`});this.clock();g.seq++}
 clock(){const g=this.g;g.deadline=g.set.time&&!g.over?Date.now()+g.set.time*6e4:0}
 // What one player may see: everything on the board, their own letters, and only the count of the rest.
 see(p){const g=this.g;if(!g.rows)return{t:'wait',names:g.names,set:g.set};const{rows,left,turn,last,idle,over,msg,ev,seq,names,set,played,ready}=g;
  return{t:'state',me:p,rows,left,turn,last,idle,over,msg,ev,seq,names,set,played,ready,rack:g.racks[p],other:g.racks[1-p].length,bags:g.bags.map(b=>b.length),clock:g.deadline?Math.max(0,g.deadline-Date.now()):0,on:this.here()}}
 here(not){const on=[false,false];for(const w of this.ctx.getWebSockets()){const a=w.deserializeAttachment();if(a&&w!==not&&w.readyState===1)on[a.p]=true}return on}
 send(w,o){try{w.send(JSON.stringify(o))}catch{}}
 tell(){for(const w of this.ctx.getWebSockets()){const a=w.deserializeAttachment();if(a)this.send(w,this.see(a.p))}}
 presence(not){const on=this.here(not);for(const w of this.ctx.getWebSockets())if(w!==not&&w.deserializeAttachment())this.send(w,{t:'on',on})}
 fetch(){if(this.ctx.getWebSockets().length>12)return reply({error:'Too many connections'},429);const[a,b]=Object.values(new WebSocketPair);this.ctx.acceptWebSocket(b);return new Response(null,{status:101,webSocket:a})}
 webSocketClose(w){try{w.close()}catch{}this.presence(w)}
 webSocketError(w){this.presence(w)}
 async webSocketMessage(w,raw){let m;if(typeof raw!=='string'||raw.length>500)return;if(raw==='ping')return w.send('pong');try{m=JSON.parse(raw)}catch{return}
  const g=this.g;if(!g||g.gone)return this.send(w,{t:'gone',by:g?.gone||''});
  if(m?.t==='hi'){const p=typeof m.token==='string'?g.tokens.indexOf(m.token):-1;if(p<0)return this.send(w,{t:'gone',by:''});w.serializeAttachment({p});this.send(w,this.see(p));return this.presence()}
  const p=w.deserializeAttachment()?.p;if(p===undefined)return;
  if(m.t==='leave'){g.gone=g.names[p];g.deadline=0;for(const q of this.ctx.getWebSockets())if(q!==w)this.send(q,{t:'gone',by:g.gone});return this.keep()}
  if(!g.rows)return;
  if(m.t==='ready'){if(!g.over||g.ready[p])return;g.ready[p]=true;if(g.ready[1-p]){if(g.played.length>=g.set.games)g.played=[];this.start()}await this.keep();return this.tell()}
  // A move made for an earlier turn (a slow phone, a double tap) gets the current board instead.
  if(g.over||g.turn!==p||m.seq!==g.seq)return this.send(w,this.see(p));
  let no=null;
  if(m.t==='play'){const bad=this.fits(m,p);if(bad)no=bad;else{let ok;try{ok=await known(m.word,this.env.WORDS)}catch{ok=null}
    if(g.over||g.turn!==p||m.seq!==g.seq)return this.send(w,this.see(p));
    if(ok===null)no='The word list could not be checked. Try again in a moment.';else if(!ok)no=m.word.toUpperCase()+" isn't in the word list. Try another, no penalty.";else this.claim(m,p)}}
  else if(m.t==='swap')no=this.swap(m.letters,p);
  else if(m.t==='pass'){if(!g.last&&g.bags.some(b=>b.length))no='Swap letters or play a word.';else{g.idle++;g.ev=null;this.next(`${g.names[p]} passed.`)}}
  else return;
  if(no)return this.send(w,{t:'no',msg:no});
  await this.keep();this.tell()}
 // The row as this move sees it, with a special move applied.
 row(m){const x={...this.g.rows[m.row]};if(m.power==='switch')[x.a,x.b]=[x.b,x.a];if(m.power==='expand')x.gap=2;if(m.power==='collapse')x.gap=0;return x}
 fits(m,p){const g=this.g,w=m.word,at=m.at,bad='That move does not fit the board.';if(!Number.isInteger(m.row)||!g.rows[m.row]||typeof w!=='string'||!/^[a-z]{3,30}$/.test(w)||!Number.isInteger(at)||at<0)return bad;
  if(m.power&&(!['switch','expand','collapse'].includes(m.power)||!g.left[p][m.power]||g.rows[m.row].word||g.last))return bad;
  const x=this.row(m);if(x.word?!legal(x,w,at,p):w[at]!==x.a||w[at+x.gap+1]!==x.b)return bad;
  const r=[...g.racks[p]];for(let k=0;k<w.length;k++)if(!onBoard(x,at,k)){const i=r.indexOf(w[k]);if(i<0)return bad;r.splice(i,1)}return null}
 claim(m,p){const g=this.g,{row:ri,word:w,at}=m,x=this.row(m),r=g.racks[p],old=x.word,v=value(w,at,x.gap),a=tally(g.rows);[...w].forEach((l,k)=>{if(!onBoard(x,at,k))r.splice(r.indexOf(l),1)});
  g.rows[ri]={...x,word:w,at,by:p,pts:v};const b=tally(g.rows),line=b.line[p]-a.line[p],run=b.run[ri];g.idle=0;g.ev={ri,p,n:v+line};if(m.power)g.left[p][m.power]=0;
  if(g.set.mode==='refill'){QUOTA.refill.forEach((q,i)=>{while(r.filter(l=>isV(l)===!i).length<q&&g.bags[i].length)r.push(g.bags[i].pop())});r.sort((c,d)=>isV(d)-isV(c))}
  const W=w.toUpperCase(),pl=line?`, plus ${line}${line<LINES[run]?' more':''} for ${inLine(run)}`:'';
  this.next(`${g.names[p]} ${m.power?`used ${title(m.power)} and `:''}${old?`stole ${old.toUpperCase()} with ${W}`:`played ${W}`} for ${v}${pl}.`)}
 swap(ls,p){const g=this.g,r=g.racks[p];if(g.last||!Array.isArray(ls)||!ls.length||ls.length>SWAPS)return'Choose up to 3 letters.';const c=[...r],ks=[];for(const l of ls){const i=c.indexOf(l);if(i<0)return'Choose letters from your hand.';c[i]=null;ks.push(i)}
  for(const v of[0,1])if(ks.filter(k=>isV(r[k])===!v).length>g.bags[v].length)return'There are not enough letters left in the bag.';
  const old=ks.map(k=>r[k]);ks.forEach(k=>r[k]=g.bags[isV(r[k])?0:1].pop());old.forEach(o=>g.bags[isV(o)?0:1].unshift(o));g.idle++;g.ev=null;this.next(`${g.names[p]} swapped ${ks.length} letter${ks.length>1?'s':''}.`);return null}
 next(msg){const g=this.g;g.seq++;g.msg=msg;if(g.last||g.idle>=4||g.racks.every(r=>!r.length))return this.finish(msg);
  g.turn^=1;if(g.rows.every(r=>r.word)){g.last=true;g.msg=msg+=' All rows are claimed.'}
  if(!g.racks[g.turn].length){g.idle++;return this.next(msg)}this.clock()}
 finish(msg){const g=this.g,[a,b]=tally(g.rows).total;g.over=true;g.deadline=0;g.ready=[false,false];g.played.push([a,b]);g.msg=msg+' Game over: '+(a===b?"it's a tie.":`${g.names[a>b?0:1]} wins ${Math.max(a,b)} to ${Math.min(a,b)}.`)}
 async alarm(){const g=this.g;if(!g)return;if(g.deadline){if(Date.now()<g.deadline-50)return this.keep();g.idle++;g.ev=null;this.next(`${g.names[g.turn]} ran out of time.`);await this.keep();return this.tell()}
  for(const w of this.ctx.getWebSockets())try{this.send(w,{t:'gone',by:''});w.close()}catch{}this.g=null;await this.ctx.storage.deleteAll()}
}
