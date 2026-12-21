async function readPid(p){
 const l=L(await send('01'+p[0]+'1')).find(x=>x.startsWith('41'+p[0]));if(!l)return null;
 return p[4](parseInt(l.substr(4,2),16),parseInt(l.substr(6,2),16)||0)}
async function loop(){
 if(run||!ok)return;run=true;let n=0;
 while(tab==='live'&&ok){n++;
  for(const p of sel){if(tab!=='live'||!ok)break;
   if(n%4&&!p[5])continue; // Drehzahl und Tempo jede Runde, der Rest seltener
   const v=await readPid(p),e=$('#v'+p[0]);
   if(e&&v!=null){e.textContent=typeof v==='number'?v.toFixed(p[3]):v;if(p[0]==='05')e.style.color=v>110?'var(--bad)':''}}
  await sleep(0)}
 run=false}

function parseDtc(r,h){
 const rs=[];for(let l of L(r)){l=l.replace(/^\d:/,'');if(l.length<=3||/NODATA/.test(l))continue;
  if(l.startsWith(h))rs.push(l.slice(2));else if(rs.length)rs[rs.length-1]+=l}
 const out=[];for(let s of rs){if(s.length%4==2)s=s.slice(2);
  for(let i=0;i+4<=s.length;i+=4){const x=s.substr(i,4);if(x==='0000')continue;
   out.push('PCBU'[parseInt(x[0],16)>>2]+(parseInt(x[0],16)&3)+x.slice(1))}}
 return out}
const dtcHtml=(t,a)=>`<h3>${t}</h3>`+(a.length?a.map(c=>`<div class="dtc"><b>${c}</b><br>${D[c]||'Keine Kurzbeschreibung gespeichert'} · <a target="_blank" rel="noopener" href="https://www.google.com/search?q=${c}+Bedeutung+${encodeURIComponent(($('#carName')||{}).textContent||'')}">Mehr erfahren</a></div>`).join(''):'<p style="color:var(--ok)">Keine Fehler.</p>');
async function readDtc(){
 if(!ok)return alert('Bitte zuerst verbinden.');
 $('#dtcs').innerHTML='<p>Lese Fehlerspeicher …</p>';
 const a=parseDtc(await send('03',8000),'43'),b=parseDtc(await send('07',8000),'47');
 $('#dtcs').innerHTML=dtcHtml('Gespeicherte Fehler',a)+dtcHtml('Anstehende Fehler',b)}
async function clearDtc(){
 if(!ok)return alert('Bitte zuerst verbinden.');
 if(!confirm('Alle Fehler löschen? Die Motorkontrollleuchte geht aus, kommt aber zurück, wenn die Ursache bleibt. Gespeicherte Messwerte zum Fehler gehen verloren.'))return;
 const r=await send('04',8000);
 $('#dtcs').innerHTML=L(r).some(l=>l.startsWith('44'))?'<p style="color:var(--ok)">Fehlerspeicher gelöscht. Bitte erneut auslesen.</p>':'<p style="color:var(--bad)">Das Steuergerät hat das Löschen nicht bestätigt (evtl. läuft der Motor oder die Zündung ist aus).</p>'}

async function readVehicle(){
 const box=$('#car');box.innerHTML='<p>Erkenne Fahrzeug …</p>';
 let s=L(await send('0902',10000)).map(l=>l.replace(/^\d:/,'')).filter(l=>l.length>3).join('').replace(/4902\d\d/g,''),v='';
 for(let i=0;i+2<=s.length;i+=2){const c=parseInt(s.substr(i,2),16);if(c>47&&c<91)v+=String.fromCharCode(c)}
 const vin=(v.match(/[A-HJ-NPR-Z0-9]{17}/)||[])[0],pr=(await send('ATDPN',2000)).replace(/\s/g,'');
 const rows=[['Unterstützte Messwerte',sup.size+' PIDs'],['Protokoll',pr.replace('A','Auto: ')]];
 if(!vin){box.innerHTML='<p>Dieses Fahrzeug gibt keine Fahrgestellnummer über OBD aus (häufig bei Autos vor 2005).</p>'+tbl(rows);return}
 const ys='ABCDEFGHJKLMNPRSTVWXY123456789',i=ys.indexOf(vin[9]),yr=i<0?'':i<21?2010+i:2001+i-21;
 let d={Make:WMI[vin.slice(0,3)]||'',ModelYear:yr};
 try{const j=await(await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/'+vin+'?format=json')).json(),x=j.Results[0];
  for(const k of['Make','Model','ModelYear','EngineCylinders','DisplacementL','FuelTypePrimary'])if(x[k])d[k]=x[k]}catch(e){}
 const name=[d.Make,d.Model,d.ModelYear].filter(Boolean).join(' ');
 const r2=[['Fahrzeug',`<span id="carName">${name}</span>`],['Fahrgestellnummer',vin],['Zylinder',d.EngineCylinders],['Hubraum',d.DisplacementL&&(+d.DisplacementL).toFixed(1)+' l'],['Kraftstoff',d.FuelTypePrimary]].filter(x=>x[1]);
 box.innerHTML=tbl(r2.concat(rows))}
const tbl=r=>'<table>'+r.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')+'</table>';

