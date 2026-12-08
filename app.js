'use strict';
const $=id=>document.getElementById(id);
const titles=['Could we teach this camera to recognise someone in this room?','What does it see?','Inside one picture','Who gave it the names?','How would you group these?','Same object, new view','Where is the face?','One more person','Which is the fairer test?','Before the reveal','Who’s in the frame?'];
const video=$('source'), stage=$('stage'), actions=$('actions');
let saved=JSON.parse(localStorage.getItem('frame-workshop')||'[]'), guests=[];
let scene=0,version=0,preparing=false,kind='object',stream,photo='',frozen=false,live=false;
let labels=0,group='mixed',question=-1,previous='',showGuess=true,stable='',streak=0,guestName='';
const fallback='assets/object0.jpg';
const objects=()=>saved.filter(s=>s.kind==='object');
const practice=()=>objects()[0]?.pic||fallback;
const examples=()=>objects().filter(s=>s.name===objects()[0]?.name).slice(0,3);
function node(tag,text){let n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function button(text,fn,parent=actions){let b=node('button',text);b.onclick=async()=>{try{await fn()}catch(e){message(e.message)}};parent.append(b);return b}
function message(text){let m=$('notice');if(!m){m=node('span');m.id='notice';m.setAttribute('role','status');actions.append(m)}m.textContent=text}
function persist(){localStorage.setItem('frame-workshop',JSON.stringify(saved))}
function frame(){let c=node('canvas');c.width=480;c.height=Math.round(480*video.videoHeight/video.videoWidth);c.getContext('2d').drawImage(video,0,0,c.width,c.height);return c}
async function camera(){if(!stream){stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});video.srcObject=stream;await video.play()}return stream}
async function extract(c,type){let blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));let res=await fetch('/'+type,{method:'POST',body:blob});if(!res.ok)throw Error('Camera processing unavailable. Check the local launcher.');return res.json()}
function rank(v,type){
 const scores=new Map();
 for(const s of [...saved,...guests].filter(s=>s.kind===type)){let dot=s.v.reduce((sum,a,i)=>sum+a*v[i],0);scores.set(s.name,Math.max(scores.get(s.name)??-1,dot))}
 const best=[...scores].sort((a,b)=>b[1]-a[1]);
 if(!best.length||best[0][1]<(type==='face'?.45:.72)||best[0][1]-(best[1]?.[1]??-1)<(type==='face'?.08:.015))return {name:'Unsure',top:best[0]?.[1]??0};
 return {name:best[0][0],top:best[0][1]}
}
function resetMatch(){stable='';streak=0}
function draw(c,input,result,label){
 c.width=input.width;c.height=input.height;let ctx=c.getContext('2d');ctx.drawImage(input,0,0);
 if(!result?.box)return;
 let [x,y,w,h]=result.box.map((v,i)=>v*(i%2?c.height:c.width));
 ctx.strokeStyle='#ffc34d';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
 if(label){ctx.font='bold 19px Arial';let ty=Math.max(24,y);ctx.fillStyle='#fff1cc';ctx.fillRect(x,ty-24,ctx.measureText(label).width+14,24);ctx.fillStyle='#141414';ctx.fillText(label,x+6,ty-6)}
}
let busy=false;
async function tick(){
 const canvas=$('feed');if(busy||!stream||!canvas||!video.videoWidth||(!preparing&&((scene===1&&frozen)||(scene===10&&!live))))return;
 const rev=version;busy=true;
 try{const c=frame();const type=preparing?kind:scene===10?'face':[6,7].includes(scene)?'detect':[1,5].includes(scene)?'object':null;
 const result=type?await extract(c,type):{};if(rev!==version)return;
 let label='';if(result.vector&&!preparing){let match=rank(result.vector,type);
 if(type==='face'){if(match.name===stable)streak++;else{stable=match.name;streak=1}
 let pct=match.top>0?' ('+Math.round(match.top*100)+'%)':'';
 label=streak>=3?match.name+pct:'Unsure'+pct}else label=match.name}
 else resetMatch();
 draw(canvas,c,result,scene===10?label:'');if($('guess'))$('guess').textContent=result.count>1?'One person at a time':(scene===10?'':showGuess?label:'…');
 }catch(e){if(rev===version)message(e.message)}finally{busy=false}
}
setInterval(tick,220);
function feed(){return '<canvas id="feed" class="feed" width="480" height="360" aria-label="Live camera"></canvas>'}
function finishInput(event){if(event.key==='Enter'){event.preventDefault();event.target.blur()}}
document.addEventListener('keydown',e=>{if(e.target.matches('input[type=text],input:not([type])'))finishInput(e)});
function photoFig(src,caption=''){let f=node('figure'),im=node('img');im.src=src;im.alt=caption||'Practice photograph';f.append(im);if(caption)f.append(node('figcaption',caption));return f}
function controls(){button('Start camera',camera)}
function clearView(){version++;resetMatch();stage.innerHTML='';actions.innerHTML='';stage.style.animation='none';void stage.offsetWidth;stage.style.animation='';}
function goto(i){scene=Math.max(0,Math.min(10,i));preparing=false;live=false;showGuess=true;if(scene!==1)frozen=false;render();document.activeElement?.blur()}
function render(){
 clearView();$('heading').textContent=titles[scene];$('jump').value=scene;$('folio').textContent=String(scene+1).padStart(2,'0')+' / 11';document.querySelector('progress').value=scene+1;$('back').disabled=scene===0;$('next').disabled=scene===10;
 if(scene===0){let f=photoFig(practice(),'Adhithi Gatty & Chaitrika');f.className='hero';stage.append(f)}
 if(scene===1||scene===5){stage.innerHTML='<div class="pair">'+feed()+'<div class="copy" id="aside"><strong id="guess">…</strong><p id="prior"></p></div></div>';controls();
 if(scene===1){button('Freeze frame',async()=>{await camera();let c=frame();photo=c.toDataURL('image/jpeg');frozen=true;version++;draw($('feed'),c);message('Where did those names come from?')});button('Resume',()=>{frozen=false})}
 else{let im=node('img');im.src=practice();im.alt='Practice photograph';im.style.width='100%';$('aside').prepend(im);$('prior').textContent=previous;button('Hide / reveal guess',()=>{showGuess=!showGuess;tick()});button('Keep this guess',()=>{previous='Previous guess · '+$('guess').textContent;$('prior').textContent=previous})}}
 if(scene===2){stage.innerHTML='<div class="pair"><div class="center"><img class="inspect" id="original" alt="Inspect a photograph"></div><div class="copy"><canvas id="lens" width="12" height="12"></canvas><p id="rgb"></p><input type="range" id="zoom" min="4" max="36" value="12" aria-label="Inspection patch size"></div></div>';let im=$('original'),sx=.5,sy=.5;
 function inspect(){if(!im.naturalWidth)return;let c=$('lens'),n=+$('zoom').value;c.width=c.height=n;let ctx=c.getContext('2d');ctx.drawImage(im,Math.max(0,Math.min(im.naturalWidth-n,sx*im.naturalWidth-n/2)),Math.max(0,Math.min(im.naturalHeight-n,sy*im.naturalHeight-n/2)),n,n,0,0,n,n);let p=ctx.getImageData(Math.floor(n/2),Math.floor(n/2),1,1).data;$('rgb').textContent='Red '+p[0]+' · Green '+p[1]+' · Blue '+p[2]}
 im.onload=inspect;im.src=photo||practice();im.onpointermove=im.onpointerdown=e=>{let r=im.getBoundingClientRect();sx=(e.clientX-r.left)/r.width;sy=(e.clientY-r.top)/r.height;inspect()};$('zoom').oninput=inspect}
 if(scene===3){let strip=node('div');strip.className='trio';stage.append(strip);let ex=examples();for(let i=0;i<3;i++){let f=photoFig(ex[i]?.pic||photo||practice());let tag=node('figcaption',labels===2&&i===1?'Notebook':ex[0]?.name||'Cup');tag.hidden=!labels;f.append(tag);strip.append(f)}button(['Attach labels','Mix one label','Repair label'][labels],()=>{labels=labels===2?1:labels+1;render()});button('Start again',()=>{labels=0;render()})}
 if(scene===4){let board=node('div');board.className='board';stage.append(board);for(let i=0;i<6;i++){let f=photoFig('assets/group'+Math.floor(i/2)+(i%2)+'.jpg');f.className='tile';board.append(f)}
 function arrange(mode){group=mode;[...board.children].forEach((f,i)=>{let index=mode==='colour'?i%2*3+Math.floor(i/2):mode==='object'?Math.floor(i/2)+(i%2)*3:[2,3,0,4,5,1][i];if(mode==='colour')index=i%2*3+[2,0,1][Math.floor(i/2)];f.style.left=(index%3*33.5)+'%';f.style.top=(Math.floor(index/3)*50)+'%'})}arrange(group);for(let [t,k] of [['By colour','colour'],['By object','object'],['Shuffle','mixed']])button(t,()=>arrange(k))}
 if(scene===6||scene===10){stage.innerHTML=feed()+'<output id="guess" class="overlaymsg"></output>';controls();if(scene===10){button('Start live test',async()=>{await camera();resetMatch();live=true});button('End session',endSession)}}
 if(scene===7){captureView(false)}
 if(scene===8){stage.innerHTML='<div class="pair"><div id="old"></div>'+feed()+'</div>';let f=photoFig(guests.at(-1)?.pic||practice(),'Earlier example');f.style.height='100%';$('old').append(f);controls()}
 if(scene===9){let q=['What happens with a new person?','How could we check a confident answer?','Whose permission would we need?'];let box=node('div',question<0?'What would you like to try?':q[question]);box.className='panel';stage.append(box);button('Next question',()=>{question=(question+1)%3;render()});button('Go to the camera',()=>goto(10))}
}
function endSession(){guests=[];guestName='';photo='';previous='';stream?.getTracks().forEach(t=>t.stop());video.srcObject=null;stream=null;goto(0)}
function captureView(permanent){
 stage.innerHTML='<div class="pair">'+feed()+'<div class="copy"><label for="name">Example name</label><input id="name" maxlength="36" style="width:100%"><p id="count"></p><div id="thumbs"></div></div></div>';
 const input=$('name');input.value=permanent?'':guestName;
 function refresh(){let list=(permanent?saved:guests).filter(s=>s.kind===(permanent?kind:'face')&&s.name===input.value.trim());$('count').textContent=list.length+' examples';$('thumbs').innerHTML='';for(let s of list.slice(-4)){if(!s.pic)continue;let im=node('img');im.className='thumb';im.src=s.pic;$('thumbs').append(im)}}
 input.oninput=()=>{if(!permanent)guestName=input.value;refresh()};refresh();controls();
 button('Capture example',async()=>{const name=input.value.trim(),type=permanent?kind:'face',rev=version;if(!name)return message('Enter a name first.');if(!permanent&&saved.some(s=>s.kind==='face'&&s.name===name))return message('Choose a distinct first name or nickname.');
 await camera();let c=frame(),r=await extract(c,type);if(rev!==version)return;if(!r.vector)return message('Place one face in view.');let pic='';if(type==='object'||!permanent){let thumb=node('canvas');thumb.width=320;thumb.height=320*c.height/c.width;thumb.getContext('2d').drawImage(c,0,0,thumb.width,thumb.height);pic=thumb.toDataURL('image/jpeg',.64)}
 const list=permanent?saved:guests;list.push({name,kind:type,v:r.vector,pic});if(permanent){try{persist()}catch(e){list.pop();throw Error('Storage full. Undo an example and retry.')}}refresh();message('Captured')});
 button('Undo last',()=>{let list=permanent?saved:guests;let i=list.findLastIndex(s=>s.name===input.value.trim()&&s.kind===(permanent?kind:'face'));if(i>=0)list.splice(i,1);if(permanent)persist();refresh()});
 if(!permanent)button('Remove this person',()=>{guests=guests.filter(s=>s.name!==input.value.trim());guestName=input.value='';refresh()});
 if(!permanent)button('Clear volunteers',()=>{guests=[];guestName=input.value='';refresh()})
}
function prepare(){preparing=true;clearView();$('heading').textContent='Prepare the camera';captureView(true);button(kind==='object'?'Switch to faces':'Switch to objects',()=>{kind=kind==='object'?'face':'object';prepare()});button('Save backup',()=>{let a=node('a');let url=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'}));a.href=url;a.download='private-presenter-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});button('Restore backup',()=>{let f=node('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{let arr=JSON.parse(await f.files[0].text());if(!Array.isArray(arr)||!arr.every(s=>typeof s.name==='string'&&['object','face'].includes(s.kind)&&Array.isArray(s.v)&&s.v.every(Number.isFinite)&&(s.kind==='face'?s.v.length===128:s.v.length===304)&&(!s.pic||s.pic.startsWith('data:image/jpeg;base64,'))))throw Error();localStorage.setItem('frame-workshop',JSON.stringify(arr));saved=arr;prepare()}catch{message('Invalid backup')}};f.click()});button('Clear data',()=>{if(!saved.length)return message('No saved examples to clear');if(!confirm('Clear all saved prepared examples?'))return;saved=[];localStorage.removeItem('frame-workshop');prepare();message('Cleared saved examples')});button('Begin workshop',()=>goto(0));message(saved.length+' saved examples')}
titles.forEach((t,i)=>{let o=node('option',String(i+1).padStart(2,'0')+'  '+t);o.value=i;$('jump').append(o)});
$('prep').onclick=prepare;$('back').onclick=()=>goto(scene-1);$('next').onclick=()=>goto(scene+1);$('jump').onchange=e=>goto(+e.target.value);$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.onkeydown=e=>{if(e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;if(['ArrowLeft','PageUp','ArrowRight','PageDown'].includes(e.key)){e.preventDefault();goto(scene+(['ArrowLeft','PageUp'].includes(e.key)?-1:1))}};
render();
