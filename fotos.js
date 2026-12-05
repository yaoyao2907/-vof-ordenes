/* VOF Órdenes – pestaña FOTOS: resultado del robot 2 (Tesseract + códigos de barras).
   Lee VOF CAMP/RESULTADO/fotos_verificacion.xlsx: en las órdenes con instalación de medidor,
   ¿el número del medidor instalado y el de la bolsa de custodia se ven en las fotos? */
(function(){
var X=window.VOFX;if(!X)return;var $=X.$,esc=X.esc,toast=X.toast,drMsg=X.drMsg,drBytes=X.drBytes,DR=X.DR;
var DR_FOT='18b0gbG_MGH0YKDzOBpgmHR210RjlmZDV'; /* G:\Mi unidad\VOF CAMP\VALIDACION DE FOTOS */
var sec=document.createElement('section');sec.id='tFot';sec.hidden=true;var ref=$('tCri');ref.parentNode.insertBefore(sec,ref);
sec.innerHTML='<div class="nvh"><b>Fotos: medidor y bolsa</b><span class="mu" id="fInfo">Buscando el resultado del robot de fotos…</span><span style="flex:1"></span>'+
 '<label>Ver <select id="fF"><option value="REVISAR">Para revisar</option><option value="OK">OK</option><option value="">Todas</option></select></label>'+
 '<input type="search" id="fQ" placeholder="Buscar orden o técnico" style="min-width:200px">'+
 '<button class="b s" type="button" id="fAct">⟳ Actualizar</button><button class="b s" type="button" id="fX">⬇ Exportar Excel</button></div>'+
 '<div class="nvk" id="fK"></div>'+
 '<div class="card"><div class="gw" style="max-height:70vh"><table class="nvt" id="fT"></table></div></div>';
var st=document.createElement('style');st.textContent='#fT th{position:sticky;top:0;background:var(--bg,#14171a);z-index:1}.fok{color:#1e9e55;font-weight:700}.fno{color:#d9363e;font-weight:700}.fna{color:var(--mu)}';document.head.appendChild(st);
var COLS=['Orden','Fecha acta','Técnico','Medidor acta','Medidor en foto','Bolsa acta','Bolsa en foto','Resultado','Revisado'];
var A=[],RES={},meta={id:'',mod:''},busy=false,arr=false,CF={};try{CF=JSON.parse(localStorage.getItem('vof_fotos_cache')||'{}')}catch(e){CF={}}
function rv(r,k){var v=r[k];return v==null?'':String(v).trim()}
function cel(v){return v==='SÍ'||v==='SÍ (IA)'||v==='OK'?'<span class="fok">'+esc(v)+'</span>':v==='NO SE VE'||v==='REVISAR'?'<span class="fno">'+esc(v)+'</span>':'<span class="fna">'+esc(v)+'</span>'}
var FR={d:'',h:''};window.fotRango=function(d,h){FR={d:(d||'').replace(/-/g,''),h:(h||d||'').replace(/-/g,'')};pintar()};
function fk(r){var m=/(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(rv(r,'Fecha acta'));return m?m[3]+('0'+m[2]).slice(-2)+('0'+m[1]).slice(-2):''}
function filtradas(){var k_, f=$('fF').value,q=$('fQ').value.trim().toUpperCase();
 return A.filter(function(r){k_=fk(r);if(FR.d&&k_&&(k_<FR.d||k_>FR.h))return false;return(!f||rv(r,'Resultado')===f)&&(!q||(rv(r,'Orden')+' '+rv(r,'Técnico')).toUpperCase().indexOf(q)>=0)})}
function pintar(){var T=filtradas(),ok=A.filter(function(r){return rv(r,'Resultado')==='OK'}).length,mal=A.length-ok;
 $('fK').innerHTML='<div><span>Revisadas</span><b>'+A.length+'</b></div><div><span>OK</span><b style="color:#1e9e55">'+ok+'</b></div><div><span>Para revisar</span><b style="color:#d9363e">'+mal+'</b></div>'+(RES['Actas sin instalación de medidor (no aplica)']?'<div><span>Sin instalación (no aplica)</span><b>'+esc(RES['Actas sin instalación de medidor (no aplica)'])+'</b></div>':'');
 $('fT').innerHTML='<thead><tr>'+COLS.map(function(c){return'<th>'+esc(c)+'</th>'}).join('')+'<th>PDF</th></tr></thead><tbody>'+
  T.slice(0,800).map(function(r){return'<tr>'+COLS.map(function(c){var v=rv(r,c);return'<td>'+(/en foto|Resultado/.test(c)?cel(v):c==='Orden'?'<b>'+esc(v)+'</b>':esc(v))+'</td>'}).join('')+
  '<td><button class="b s fpdf" type="button" data-o="'+esc(rv(r,'Orden'))+'">PDF</button></td></tr>'}).join('')+'</tbody>'}
async function cargar(manual){if(busy||!X.mcp())return;busy=true;
 try{var l=await X.drLista(DR_FOT),fs=l.filter(function(x){return /^fotos_verificacion\.xlsx$/i.test(x.title||'')});
  if(!fs.length){$('fInfo').textContent='Todavía no hay resultados en VOF CAMP/VALIDACION DE FOTOS (los robots de fotos los crean en su primera vuelta).';busy=false;return}
  var firma=fs.map(function(f){return f.id+String(f.modifiedTime)}).sort().join('|');
  if(manual||firma!==meta.id){
   var M={},NA=0,hechos=0,faltan=fs.filter(function(f){return !CF[f.id+'|'+f.modifiedTime]});
   $('fInfo').textContent='Cargando resultados de los robots… 0 de '+faltan.length;
   async function uno(f){var wb=XLSX.read(await drBytes(f.id,[80,75]),{type:'array'});            // solo los que cambiaron
    CF[f.id+'|'+f.modifiedTime]={f:XLSX.utils.sheet_to_json(wb.Sheets['Fotos'],{defval:'',raw:false}),
     na:wb.Sheets['No aplica']?XLSX.utils.sheet_to_json(wb.Sheets['No aplica'],{defval:''}).length:0};
    hechos++;$('fInfo').textContent='Cargando resultados de los robots… '+hechos+' de '+faltan.length}
   var cola=faltan.slice();await Promise.all([0,1,2,3,4].map(async function(){while(cola.length)await uno(cola.shift())}));   // 5 a la vez
   fs.forEach(function(f){var c=CF[f.id+'|'+f.modifiedTime];if(!c)return;NA+=c.na;
    c.f.forEach(function(r){var o=rv(r,'Orden'),v=M[o];
     function k(x){var m=/(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)/.exec(rv(x,'Revisado'));return m?m[3]+m[2].padStart(2,'0')+m[1].padStart(2,'0')+m[4].padStart(2,'0')+m[5]:''}
     if(!v||k(r)>=k(v))M[o]=r})});
   var vivos={};fs.forEach(function(f){vivos[f.id+'|'+f.modifiedTime]=1});Object.keys(CF).forEach(function(k){if(!vivos[k])delete CF[k]});
   try{localStorage.setItem('vof_fotos_cache',JSON.stringify(CF))}catch(e){}
   A=Object.keys(M).map(function(o){return M[o]}).sort(function(a,b){return rv(b,'Orden').localeCompare(rv(a,'Orden'))});
   RES={'Actas sin instalación de medidor (no aplica)':NA};
   meta={id:firma,mod:fs.map(function(f){return String(f.modifiedTime)}).sort().pop()};pintar();if(manual)toast('Fotos al día')}
  $('fInfo').textContent='Última vuelta del robot: '+new Date(meta.mod).toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'})+' · '+fs.length+' archivo(s) de robots · se revisa cada 30 min';
 }catch(e){$('fInfo').textContent='Drive: '+drMsg(e);if(manual)toast('Drive: '+drMsg(e),true)}
 busy=false}
window.fotMostrar=function(){if(!arr){arr=true;var M={};Object.keys(CF).forEach(function(k){(CF[k].f||[]).forEach(function(r){M[rv(r,'Orden')]=r})});
 if(Object.keys(M).length){A=Object.keys(M).map(function(o){return M[o]});pintar();$('fInfo').textContent='Mostrando lo último guardado… actualizando'}
 cargar(false);setInterval(function(){if(!sec.hidden&&!document.hidden)cargar(false)},120000)}else pintar()};
$('fF').onchange=$('fQ').oninput=pintar;$('fAct').onclick=function(){cargar(true)};
sec.addEventListener('click',function(e){var b=e.target.closest('.fpdf');if(b&&window.novPdf)window.novPdf(b.getAttribute('data-o'))});
$('fX').onclick=function(){var T=filtradas();if(!T.length){toast('No hay filas para exportar');return}
 var ws=XLSX.utils.aoa_to_sheet([COLS].concat(T.map(function(r){return COLS.map(function(c){return rv(r,c)})})));ws['!cols']=COLS.map(function(){return{wch:18}});
 var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Fotos');XLSX.writeFile(wb,'fotos_'+new Date().toISOString().slice(0,10)+'.xlsx')};
})();
