function demoResp(c){
 const t=Date.now()/1000;
 if(c==='03')return'430203000171';if(c==='07')return'NODATA';if(c==='04')return'44';
 if(c==='0902')return'490201'+[...'WVWZZZ1KZ6W000001'].map(x=>hx(x.charCodeAt(0))).join('');
 if(c==='0100')return'4100BE3FA813';if(c==='0120')return'412000020001';if(c==='0140')return'414040000010';
 if(c==='ATDPN')return'A6';
 const m=c.match(/^01([0-9A-F]{2})1$/);
 if(m){if(m[1]==='03')return'4103'+(Math.sin(t)>.6?'04':'02')+'00';
  const k=parseInt(m[1],16);return'41'+m[1]+hx(128+100*Math.sin(t/2+k))+hx(128+100*Math.cos(t/3+k))}
 return'OK'}
let cur=null,tried=false,conn=false;
function pickPaired(){
 const m=$('#msg');m.style.color='var(--t)';
 m.innerHTML='<p id="scst">Suche nach Geräten …</p><div class="row" id="devs"></div>';
 Android.scan()}
function onBtScan(on,e){const s=$('#scst');if(!s)return;
 s.textContent=on?'Suche läuft … tippe auf deinen Adapter, sobald er erscheint (oft OBDII, vLinker, Vgate).':(e||'Suche beendet. Nicht dabei? Zündung an, Adapter fest eingesteckt, dann erneut verbinden.')}
function onBtDevice(n,a,le,b){const l=$('#devs');if(!l)return;
 const x=document.createElement('button');x.className='s';
 x.textContent=(n||a)+(b?' (gekoppelt)':'')+(le?' · BLE':'');
 x.onclick=()=>{cur={a:a,le:le};tried=false;conn=false;msg('Verbinde mit '+(n||a)+' …');Android.connect(a,le)};
 l.appendChild(x)}
function onBtState(on,e){
 if(on){conn=true;msg('');init();return}
 setSt(false);
 if(!conn&&cur&&!tried){tried=true;cur.le=!cur.le;$('#msg').style.color='var(--t)';msg('Erster Versuch fehlgeschlagen, probiere anderen Modus …');Android.connect(cur.a,cur.le);return}
 $('#msg').style.color='var(--bad)';msg('Verbindung fehlgeschlagen: '+e)}
