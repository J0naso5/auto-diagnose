function pickPaired(){
 const l=JSON.parse(Android.devices());
 $('#msg').style.color='var(--t)';
 $('#msg').innerHTML=l.length?'Gekoppelte Geräte, bitte Adapter wählen:<div class="row">'+l.map(d=>`<button class="s" onclick="Android.connect('${d.a}');msg('Verbinde …')">${d.n}</button>`).join('')+'</div>':'Kein gekoppeltes Gerät. Bitte den Adapter zuerst in den Android-Bluetooth-Einstellungen koppeln (PIN meist 1234 oder 0000) und dann zurückkehren.'}
function onBtState(on,e){if(on){msg('');init()}else{setSt(false);$('#msg').style.color='var(--bad)';msg('Verbindung fehlgeschlagen: '+e)}}
function onBtData(t){feed(t)}
function startDemo(){demo=true;msg('');init()}

async function init(){
 setSt(false,'Initialisiere …');
 for(const c of['ATZ','ATE0','ATL0','ATS0','ATH0','ATAT1','ATST19','ATSP0'])await send(c,c==='ATZ'?5000:2500);
 const r=await send('0100',12000);
 if(!L(r).some(l=>l.startsWith('4100'))){setSt(false);return msg('Das Steuergerät antwortet nicht. Ist die Zündung an?')}
 await scan();setSt(true,demo?'Demo':'Verbunden');
 try{navigator.wakeLock&&navigator.wakeLock.request('screen')}catch(e){}
 readVehicle();go('live',document.querySelectorAll('nav button')[1]);
}
async function scan(){
 sup=new Set();
 for(const base of['00','20','40']){
  const l=L(await send('01'+base,6000)).find(x=>x.startsWith('41'+base));if(!l)break;
  const v=parseInt(l.substr(4,8),16);
  for(let i=0;i<32;i++)if(Math.floor(v/2**(31-i))%2)sup.add(hx(parseInt(base,16)+i+1));
  if(!(v%2))break}
 sel=P.filter(p=>sup.has(p[0]));
 $('#grid').innerHTML=sel.length?sel.map(p=>`<div class="c${p[5]?' w':''}"><small>${p[1]}</small><b id="v${p[0]}">–</b><i>${p[2]}</i></div>`).join(''):'<p>Keine Messwerte verfügbar.</p>';
}
['c.js','d.js'].forEach(f=>{const s=document.createElement('script');s.src=f;document.head.appendChild(s)});
