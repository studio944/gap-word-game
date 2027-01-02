// Animated "Learn to play" cards. Each card is a list of frames; tiles that share an id glide between frames.
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// A tile is "id:letter:style". Styles: r = the row's letter, v = vowel, red/blue = claimed by a player, gap = empty space.
const tile=t=>{if(t==='|')return'<span class="sp"></span>';if(t==='-')return'<span class="t gone"></span>';const[id,l,c='']=t.split(':');return`<span class="t ${c}" data-id="${id}">${l}</span>`};
const word=(s,c='',pts='')=>({s:s.split(' '),c,pts});
const CARDS=[
{t:'Fill the gap',p:'The board has rows with two letters and a gap. Use your own letters to turn a row into a word.',f:[
 {w:[word('r:R:r g::gap l:L:r')],k:'u:U:v e:E:v | t:T',n:'A row: two letters and a gap'},
 {w:[word('r:R:r u:U:v l:L:r')],k:'- e:E:v | t:T',n:'Fill the gap with one of your letters'},
 {w:[word('r:R:r u:U:v l:L:r e:E:v')],k:'- - | t:T',n:'Add more letters to finish a word'},
 {w:[word('r:R:r u:U:red l:L:r e:E:red')],k:'- - | t:T',n:'RULE! You claim the row and score 4'}]},
{t:'Build at either end',p:"The row's two letters can start your word, end it, or sit in the middle. They just stay one space apart.",f:[
 {w:[word('r:R:r g::gap l:L:r')],n:'One row, lots of words'},
 {w:[word('r:R:r u:U:v l:L:r e:E:v')],n:'At the start: RULE'},
 {w:[word('d:D r:R:r i:I:v l:L:r m:L')],n:'In the middle: DRILL'},
 {w:[word('n:M o:O:v r:R:r a:A:v l:L:r')],n:'At the end: MORAL'}]},
{t:'Your seven letters',p:'You always hold 3 vowels and 4 consonants. Letters you use are replaced with the same kind.',f:[
 {w:[word('r:R:r g::gap l:L:r')],k:'a:A:v e:E:v o:O:v | m:L t:T n:N s:S',n:'Vowels are yellow, consonants are blue'},
 {w:[word('r:R:r o:O:v l:L:r m:L')],k:'a:A:v e:E:v - | - t:T n:N s:S',n:'Use a vowel and a consonant'},
 {w:[word('r:R:r o:O:red l:L:r m:L:red')],k:'a:A:v e:E:v i:I:v | d:D t:T n:N s:S',n:'You get a new one of each'},
 {w:[],k:'a:A:v e:E:v oo:O:v | d:D t:T hh:H rr:R',n:'Stuck? Swap up to 3 letters. That uses your turn'}]},
{t:'Longer words score more',p:'Every letter is worth 1 point, and words of 5 or more letters earn a growing bonus.',f:[
 {w:[word('r:R:r u:U:red l:L:r e:E:red','','4')],n:'4 letters: 4 points'},
 {w:[word('d:D:red r:R:r i:I:red l:L:r m:L:red','','6')],n:'5 letters: 5 points + 1 bonus'},
 {w:[word('s:S:red c:C:red r:R:r o:O:red l:L:r m:L:red','long','9')],n:'6 letters: 6 points + 3 bonus'},
 {w:[word('j:J:rare u:U:r t:T:red e:E:r','','7')],n:'J, Q, X and Z from your hand add 3 each'}]},
{t:'Steal a row',p:"Add 2 or more letters to the other player's word to take the row and its points. Their word has to stay whole.",f:[
 {w:[word('m:M:r o:O:red u:U:r t:T:red h:H:red','long')],k:'i:I:v | n:N g:G',n:'Red holds MOUTH for 6 points'},
 {w:[word('m:M:r o:O:red u:U:r t:T:red h:H:red i:I:v n:N g:G','long')],k:'- | - -',n:'Teal adds I, N and G'},
 {w:[word('m:M:r o:O:blue u:U:r t:T:blue h:H:blue i:I:blue n:N:blue g:G:blue','long')],n:'MOUTHING! Teal takes the row and scores 18'},
 {w:[word('a:H:r b:O:red c:S:r d:E:red x:S:no','long')],n:"Just adding S isn't enough. You need 2 letters"}]},
{t:'Make a line',p:'Three rows in a line down a column earn 5 extra points. Four earn 10 and five earn 15. A steal can break your line.',f:[
 {w:[word('a:N:r b:I:red c:G:r d:H:red e:T:red','small'),word('f:B:r g1::gap h:L:r','small'),word('i:T:r g2::gap j:R:r','small')],n:'One row down'},
 {w:[word('a:N:r b:I:red c:G:r d:H:red e:T:red','small'),word('f:B:r k:U:red h:L:r l:G:red m:E:red','small'),word('i:T:r g2::gap j:R:r','small')],n:'Two rows'},
 {line:1,w:[word('a:N:r b:I:red c:G:r d:H:red e:T:red','small'),word('f:B:r k:U:red h:L:r l:G:red m:E:red','small'),word('i:T:r n:O:red j:R:r o:N:red','small')],n:'Three in a line: 5 extra points!'}]},
{t:'Three special moves',p:'Use each one once per game to change an open row. Only one at a time, and it doesn’t use your turn.',f:[
 {w:[word('r:R:r g::gap l:L:r')],n:'Start with R _ L'},
 {w:[word('l:L:r g::gap r:R:r')],n:'Switch: the letters trade places'},
 {w:[word('l:L:r u:U:v r:R:r e:E:v')],n:'Now you can play LURE'},
 {w:[word('r:R:r g::gap h::gap l:L:r')],n:'Expand: two spaces to fill'},
 {w:[word('r:R:r e:E:v a:A:v l:L:r')],n:'Now you can play REAL'},
 {w:[word('r:R:r l:L:r')],n:'Collapse: no space at all'},
 {w:[word('g3:G i:I:v r:R:r l:L:r')],n:'Now you can play GIRL'}]},
{t:'Finish and win',p:'When the last open row is claimed, the other player gets a final choice. Then the highest score wins.',f:[
 {w:[word('a:M:r b:E:blue c:E:r d:K:blue','small'),word('i:T:r g2::gap j:R:r','small')],n:'One row left'},
 {w:[word('a:M:r b:E:blue c:E:r d:K:blue','small'),word('i:T:r n:O:red j:R:r o:N:red','small')],n:'Red claims the last row with TORN'},
 {w:[word('a:M:r b:E:blue c:E:r d:K:blue','small'),word('i:T:r n:O:red j:R:r o:N:red','small')],n:'Teal can attempt a steal, or pass and finish'},
 {score:[37,29],w:[],n:'Red wins!'}]}];

const dlg=document.createElement('dialog');dlg.id='learn';dlg.tabIndex=-1;dlg.style.outline='none';dlg.setAttribute('aria-label','Learn to play');
dlg.innerHTML=`<div id="learn-top"><button id="learn-x" aria-label="Close">×</button></div><div id="learn-track">${CARDS.map((c,i)=>`<section class="card" aria-label="Card ${i+1} of ${CARDS.length}"><h2>${c.t}</h2><p>${c.p}</p><div class="stage${c.f.some(f=>f.k)?'':' norack'}" aria-hidden="true"></div></section>`).join('')}</div>
<button id="learn-pause">Pause animation</button><div id="learn-bar"><button id="learn-back">Back</button><div id="learn-dots" aria-hidden="true">${CARDS.map(()=>'<i></i>').join('')}</div><button id="learn-next">Next</button></div>`;
document.body.append(dlg);
const SEEN='claimthegap-learned',track=$('learn-track'),stages=[...dlg.querySelectorAll('.stage')];
let at=0,frame=0,timer=0,paused=false;

function render(ci,fi,move){const el=stages[ci],f=CARDS[ci].f[fi],old={};
 if(move)el.querySelectorAll('[data-id]').forEach(e=>old[e.dataset.id]=e.getBoundingClientRect());
 el.innerHTML=`<div class="words">${f.score?`<div class="final"><span class="t red" style="width:auto;height:auto"><small>Red</small>${f.score[0]}</span><span class="t blue" style="width:auto;height:auto"><small>Teal</small>${f.score[1]}</span></div>`:(f.line?'<section class="words line3">':'')+f.w.map(w=>`<div class="${w.c}">${w.s.map(tile).join('')}${w.pts?`<span class="pts">${w.pts}</span>`:''}</div>`).join('')+(f.line?'</section>':'')}</div><div class="rack">${f.k?f.k.split(' ').map(tile).join(''):''}</div><div class="note">${f.n}</div>`;
 if(!move||calm)return;
 el.querySelectorAll('[data-id]').forEach(e=>{const o=old[e.dataset.id],n=e.getBoundingClientRect();
  if(!o)e.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:350,easing:'cubic-bezier(.3,1.5,.6,1)'});
  else if(Math.abs(o.x-n.x)+Math.abs(o.y-n.y)>1)e.animate([{transform:`translate(${o.x-n.x}px,${o.y-n.y}px)`},{transform:'none'}],{duration:600,easing:'cubic-bezier(.3,.9,.3,1)'})});
 el.querySelectorAll('.pts,.line3,.final').forEach(e=>e.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:400,easing:'cubic-bezier(.3,1.5,.6,1)'}))}
function tick(){clearTimeout(timer);if(paused||!dlg.open)return;const last=frame===CARDS[at].f.length-1;
 timer=setTimeout(()=>{frame=last?0:frame+1;render(at,frame,true);tick()},last?3200:2100)}
function show(i){at=i;frame=0;render(at,0,false);tick();
 $('learn-dots').querySelectorAll('i').forEach((d,k)=>d.className=k===at?'on':'');$('learn-back').style.visibility=at?'':'hidden';$('learn-next').textContent=at===CARDS.length-1?'Start playing':'Next'}
const go=i=>{if(i>=CARDS.length)return dlg.close();if(i<0)return;track.scrollTo({left:i*track.clientWidth,behavior:calm?'auto':'smooth'});if(i!==at)show(i);target=i};
let target=0;
track.onscroll=()=>{const i=Math.round(track.scrollLeft/track.clientWidth);if(i===target)target=-1;if(target<0&&i!==at)show(i)};
// A swipe takes over from a button-driven scroll.
track.onpointerdown=track.onwheel=()=>{target=-1};
function open(){stages.forEach((s,i)=>render(i,0,false));dlg.showModal();target=0;track.scrollLeft=0;show(0);dlg.focus()}
$('learn-next').onclick=()=>go(at+1);$('learn-back').onclick=()=>go(at-1);$('learn-x').onclick=()=>dlg.close();
$('learn-pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Play animation':'Pause animation';tick()};
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
dlg.onclose=()=>{clearTimeout(timer);try{localStorage.setItem(SEEN,'1')}catch{}dispatchEvent(new Event('learned'))};
// Keep keys away from the game underneath.
dlg.onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowRight'&&at<CARDS.length-1){e.preventDefault();go(at+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(at-1)}};
addEventListener('resize',()=>{if(dlg.open)track.scrollTo({left:at*track.clientWidth})});
$('learn-open').onclick=open;
// Show the cards on the first visit only. After that they are behind the ? button and the New game screen's link.
let seen=null;try{seen=localStorage.getItem(SEEN)}catch{}
if(seen)dispatchEvent(new Event('learned'));else open();
}
