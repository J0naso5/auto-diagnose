const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let tx,rx,buf='',wait=null,q=Promise.resolve(),ok=false,demo=false,tab='home',run=false,sup=new Set(),sel=[];
// id, Name, Einheit, Nachkommastellen, Berechnung (a,b = Datenbytes)
const P=[
['0C','Drehzahl','U/min',0,(a,b)=>(a*256+b)/4,1],['0D','Tempo','km/h',0,a=>a,1],
['05','Kühlmittel','°C',0,a=>a-40],['04','Motorlast','%',0,a=>a*100/255],
['11','Drosselklappe','%',0,a=>a*100/255],['0F','Ansaugluft','°C',0,a=>a-40],
['10','Luftmasse','g/s',1,(a,b)=>(a*256+b)/100],['0B','Ansaugdruck','kPa',0,a=>a],
['06','Gemisch kurz','%',1,a=>(a-128)*100/128],['07','Gemisch lang','%',1,a=>(a-128)*100/128],
['5C','Öltemperatur','°C',0,a=>a-40],['2F','Tankinhalt','%',0,a=>a*100/255],
['42','Bordspannung','V',1,(a,b)=>(a*256+b)/1000],
['03','Regelung','',0,a=>a&4?'Schubabschaltung / Last':a&2?'Geregelt':a&8?'Störung':a&1?'Warmlauf':'–']];
const D={P0300:'Zufällige Fehlzündungen',P0301:'Fehlzündung Zylinder 1',P0302:'Fehlzündung Zylinder 2',P0303:'Fehlzündung Zylinder 3',P0304:'Fehlzündung Zylinder 4',P0171:'Gemisch zu mager (Bank 1)',P0172:'Gemisch zu fett (Bank 1)',P0420:'Katalysator-Wirkungsgrad zu niedrig',P0401:'AGR-Durchfluss zu gering',P0101:'Luftmassenmesser: Wert unplausibel',P0113:'Ansauglufttemperatur: Signal zu hoch',P0128:'Kühlmitteltemperatur unter Soll (Thermostat)',P0335:'Kurbelwellensensor: Fehler',P0442:'Kleines Leck im Tankentlüftungssystem',P0455:'Großes Leck im Tankentlüftungssystem',P0562:'Systemspannung zu niedrig'};
const WMI={WVW:'Volkswagen',WAU:'Audi',WBA:'BMW',WDB:'Mercedes-Benz',WDD:'Mercedes-Benz',WF0:'Ford',VF1:'Renault',VF3:'Peugeot',VF7:'Citroën',ZFA:'Fiat',TMB:'Škoda',VSS:'Seat',W0L:'Opel',YV1:'Volvo',SAL:'Land Rover',JTD:'Toyota',KMH:'Hyundai',KNA:'Kia',WP0:'Porsche',VWV:'Volkswagen'};

function go(t,b){tab=t;document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id==='t-'+t));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));if(t==='live')loop()}
function setSt(on,t){ok=on;$('#dot').classList.toggle('on',on);$('#st').textContent=t||(on?'Verbunden':'Nicht verbunden')}
const msg=t=>$('#msg').textContent=t;
const L=r=>r.replace(/SEARCHING\.\.\.|BUS INIT:|\.\.\.|OK/g,'').split(/[\r\n]+/).map(s=>s.replace(/\s/g,'')).filter(Boolean);
const hx=n=>(n&255).toString(16).padStart(2,'0').toUpperCase();

function raw(c,to){
 if(demo)return new Promise(r=>setTimeout(()=>r(demoResp(c)),30));
 if(window.Android)return new Promise(res=>{buf='';const t=setTimeout(()=>{wait=null;res(buf)},to);wait=r=>{clearTimeout(t);res(r)};Android.write(c+'\r')});
 return new Promise(res=>{buf='';const t=setTimeout(()=>{wait=null;res(buf)},to);wait=r=>{clearTimeout(t);res(r)};
  const d=new TextEncoder().encode(c+'\r');
  (tx.properties.writeWithoutResponse?tx.writeValueWithoutResponse(d):tx.writeValue(d)).catch(()=>{})})}
function send(c,to=4000){const p=q.then(()=>raw(c,to));q=p.catch(()=>{});return p}
function feed(t){buf+=t;if(buf.includes('>')&&wait){const w=wait;wait=null;w(buf.replace('>',''))}}
function onData(e){feed(new TextDecoder().decode(e.target.value))}

async function connect(){
 if(window.Android)return pickPaired();
 if(!navigator.bluetooth)return msg('Dieser Browser kann kein Web Bluetooth. Bitte Chrome auf Android verwenden.');
 msg('');rx=tx=null;
 try{
  const dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[0xfff0,0xffe0,0x18f0,'6e400001-b5a3-f393-e0a9-e50e24dcca9e','e7810a71-73ae-499d-8c15-faa9aef0c3f2','bef8d6c9-9c21-4c9e-b632-bd58c1009f9f']});
  setSt(false,'Verbinde …');
  const srv=await dev.gatt.connect();
  for(const s of await srv.getPrimaryServices())for(const c of await s.getCharacteristics()){
   const p=c.properties;if(!rx&&(p.notify||p.indicate))rx=c;if(!tx&&(p.write||p.writeWithoutResponse))tx=c}
  if(!rx||!tx)throw Error('Kein passender Datenkanal gefunden. Der Adapter nutzt vermutlich klassisches Bluetooth.');
  await rx.startNotifications();rx.addEventListener('characteristicvaluechanged',onData);
  dev.addEventListener('gattserverdisconnected',()=>setSt(false));
  await init();
 }catch(e){setSt(false);msg('Verbindung fehlgeschlagen: '+e.message)}
}
