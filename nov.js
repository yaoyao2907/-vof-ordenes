/* VOF Órdenes – pestaña NOVEDADES: órdenes con PDF y todo lo que se encontró, sin las auditadas */
(function(){
var X=window.VOFX;if(!X)return;var $=X.$,esc=X.esc;
var sec=document.createElement('section');sec.id='tNov';sec.hidden=true;var ref=$('tCri');ref.parentNode.insertBefore(sec,ref);
sec.innerHTML='<div class="nvh"><b>Novedades</b><span class="mu" id="nvInfo"></span><span style="flex:1"></span><span class="nvfw"><button type="button" class="b s" id="nvF">📅 Fecha</button><div class="nvcal" id="nvCal" hidden></div></span><label>Proceso <select id="nvP"><option value="">Todos</option><option>CAMPAÑA</option><option>PQR</option></select></label><label>Tipo <select id="nvT"><option value="">Todas</option><option value="sol">Se solicita</option><option value="irr">Irregularidad</option><option value="cob">Cobro</option><option value="otr">Otras</option></select></label><input type="search" id="nvQ" placeholder="Buscar orden, NIC o técnico"></div>'+
'<div class="nvk" id="nvK"></div><div class="card"><div class="gw" style="max-height:70vh"><table class="nvt"><thead><tr><th title="Marcar como verificada">✓</th><th>Fecha</th><th>Hora</th><th>Orden</th><th>NIC</th><th>Técnico</th><th>Proceso</th><th>Tipo OS</th><th style="width:20%">Novedades</th><th style="width:20%">Novedades de irregularidad</th><th style="width:22%">Qué está mal cobrado</th><th class="nvpd">PDF</th></tr></thead><tbody id="nvB"></tbody></table></div></div>';
var st=document.createElement('style');st.textContent='.nvh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.nvh label{font-size:12px;color:var(--mu)}.nvk{display:flex;gap:10px;margin:0 0 10px;flex-wrap:wrap}.nvk div{border:1px solid var(--ln);border-radius:8px;padding:8px 14px;min-width:130px;font-size:12px}.nvk b{display:block;font-size:20px}.nvt{table-layout:auto}.nvt th,.nvt td{padding:4px 6px;vertical-align:top}.nvt .nw{white-space:nowrap}.nvtec{max-width:150px;font-size:12px}.nvk div{padding:4px 10px!important;min-width:0!important}.nvk b{font-size:16px!important}.nvt tr.lib td{background:rgba(90,160,230,.16)}.nvpd{text-align:center}.nvpdf{background:#c0392b;color:#fff;border:0;border-radius:4px;font:700 10px Arial;padding:7px 5px 5px;cursor:pointer;position:relative;clip-path:polygon(0 0,72% 0,100% 22%,100% 100%,0 100%)}.nvpdf:hover{background:#e04a3a}.nvpdf:disabled{opacity:.6}.nvfw{position:relative}.nvcal{position:absolute;z-index:50;top:110%;left:0;background:var(--bg,#1d1f1d);border:1px solid var(--ln);border-radius:10px;padding:10px;width:270px;box-shadow:0 8px 24px rgba(0,0,0,.35)}.nvch{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.nvch button,.nvcg button{background:transparent;border:0;color:inherit;cursor:pointer;border-radius:6px;padding:5px 0}.nvcg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}.nvcw{font-size:11px;opacity:.6}.nvcg button:hover{background:rgba(127,127,127,.2)}.nvcg button.on{background:#1d7a46;color:#fff}.nvcg button.en{background:rgba(29,122,70,.3)}.nvcs{font-size:12px;margin:8px 0}.nvcf{display:flex;gap:6px}.nvx{width:18px;height:18px;cursor:pointer}.nvc{border:1px solid var(--ln);border-radius:6px;padding:4px 8px;margin:0 0 4px;font-size:12px}.nvi b{color:#b7791f!important}.nvc b{display:block;font-size:11px;color:#c0392b}.nvc span{display:block}.nv{display:block;margin:1px 0;font-size:12px}.nv:before{content:"●";margin-right:5px}.nv.sol:before{color:#2878c0}.nv.irr:before{color:#b7791f}.nv.cob:before{color:#c0392b}.nv.otr:before{color:#8a9a90}';document.head.appendChild(st);
function rv(r,k){var v=r[k];return v==null?'':String(v).trim()}
function si(v){return /^S[IÍ]/i.test(v)}
function vacio(v){return !v||/^(NO|N\/A|NA|-|0|OK|CUMPLE|SIN NOVEDAD)$/i.test(v)}
function novs(r){var n=[];
 if(si(rv(r,'APLICA PARE')))n.push(['sol','Se necesita PARE']);
 if(si(rv(r,'SE NECESITA VIDEO')))n.push(['sol',si(rv(r,'LO SUBIÓ AL APLICATIVO'))?'Se necesita video (ya lo subió)':'Se solicita video: no lo subió']);
 if(si(rv(r,'APOYO CARRO CANASTA')))n.push(['sol','Se necesita apoyo carro canasta']);
 var ni=rv(r,'NOVEDAD IRREGULARIDAD');if(!vacio(ni))n.push(['irr',/FALT|SIN IRREG|NO (SE )?(REGISTR|SELECC|DIGIT|REPORT)|NO TIENE|NO PUSO|NO HAY/i.test(ni)?'Irregularidad faltante':'Irregularidad mal seleccionada']);
 if(si(rv(r,'Cobro mal')))n.push(['cob','Cobro mal']);
 var mo=rv(r,'Mano de obra cobrada mal');if(!vacio(mo))n.push(['cob','Mano de obra mal cobrada']);
 var ma=rv(r,'Materiales cobrados mal');if(!vacio(ma))n.push(['cob','Materiales mal cobrados']);
 (r._tags||[]).forEach(function(t){var s=t[1];if(s==='CANASTA'||/COBR|IRRE/i.test(s)||n.some(function(x){return x[1].toUpperCase().indexOf(s)>=0}))return;n.push([/COBR/i.test(s)?'cob':/IRRE/i.test(s)?'irr':'otr',s])});
 return n}
function lista(v){return v.split(/\s*[|;\n]\s*|,\s+(?=[A-Z0-9])/).filter(Boolean)}
function irreg(r){var ni=rv(r,'NOVEDAD IRREGULARIDAD');if(vacio(ni))return'<span class="mu">—</span>';return'<div class="nvc nvi"><b>Irregularidad</b>'+lista(ni).map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>'}
function cobros(r){var mo=rv(r,'Mano de obra cobrada mal'),ma=rv(r,'Materiales cobrados mal'),h='';if(!vacio(mo))h+='<div class="nvc"><b>Mano de obra</b>'+lista(mo).map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>';if(!vacio(ma))h+='<div class="nvc"><b>Materiales</b>'+lista(ma).map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>';return h||'<span class="mu">—</span>'}
var PUB={};try{PUB=JSON.parse(localStorage.getItem('vof_pdf_pub')||'{}')}catch(e){}
var PUBQ=false;
function guardarPub(){try{localStorage.setItem('vof_pdf_pub',JSON.stringify(PUB))}catch(e){}}
async function publicar(os){if(PUBQ||!window.vofPuente)return;var ids=os.map(function(o){return idDe(o)}).filter(function(id){return id&&!PUB[id]});if(!ids.length)return;
 PUBQ=true;try{for(var i=0;i<ids.length;i+=100){var j=await window.vofPuente('pdfs_publicar',{ids:ids.slice(i,i+100)});(j.ids||[]).forEach(function(id){PUB[id]=1});guardarPub()}}catch(e){}PUBQ=false}
async function abrirPdf(o,b){var id=idDe(o);if(!id){X.toast('No encontré el acta de la orden '+o,true);return}
 var url='https://drive.google.com/file/d/'+id+'/preview';
 if(PUB[id]){window.open(url,'_blank');return}
 var w=window.open('','_blank');if(w)w.document.write('<p style="font:16px sans-serif;padding:20px">Abriendo el acta '+o+'…</p>');
 try{await window.vofPuente('pdf_publico',{id:id});PUB[id]=1;guardarPub();if(w)w.location.href=url;else window.open(url,'_blank')}
 catch(e){if(w)w.close();X.toast('No se pudo abrir el PDF de la orden '+o+': '+(e.message||''),true)}}
window.novPdf=function(o){abrirPdf(o,document.createElement('button'))};
function hm(h){var m=String(h||'').match(/(\d{1,2}):(\d{2})/);return m?('0'+m[1]).slice(-2)+':'+m[2]:String(h||'')}
function hoyKey(){var d=new Date();return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
var CK=['Orden','Hora','NIC','Técnico','Proceso','Tipo Orden','APLICA PARE','SE NECESITA VIDEO','LO SUBIÓ AL APLICATIVO','APOYO CARRO CANASTA','NOVEDAD IRREGULARIDAD','Cobro mal','Mano de obra cobrada mal','Materiales cobrados mal','Detalle','_fk','_tags','Resultado'];
var CACHE=null;try{CACHE=JSON.parse(localStorage.getItem('vof_nov_cache')||'null')}catch(e){}
var GUARDADO='';
function guardarCache(A,P){var ids={},rows=[];A.forEach(function(r){var o=rv(r,'Orden');if(!P[o])return;var m={};CK.forEach(function(k){if(r[k]!=null&&r[k]!=='')m[k]=r[k]});rows.push(m);var i=window.rPdfId&&window.rPdfId(o);if(i)ids[o]=i});
 var sig=rows.length+'|'+Object.keys(ids).length;if(sig===GUARDADO)return;GUARDADO=sig;CACHE={rows:rows,ids:ids};try{localStorage.setItem('vof_nov_cache',JSON.stringify(CACHE))}catch(e){}}
function idDe(o){return(window.rPdfId&&window.rPdfId(o))||(CACHE&&CACHE.ids[o])}
function pintar(){var A=window.rFilas?window.rFilas():[],P=window.rPdfs?window.rPdfs():{},E=window.rEstDe||function(){return''};
 if(A.length&&Object.keys(P).length)guardarCache(A,P);else if(CACHE&&CACHE.rows.length){A=CACHE.rows;P={};A.forEach(function(r){P[r.Orden]=1})}
 var f=null,p=$('nvP').value,t=$('nvT').value,q=$('nvQ').value.trim().toUpperCase();
 if(AUTO&&A.length){var mx='';A.forEach(function(r){if(r._fk>mx)mx=r._fk});RG.a=mx;RG.b='';AUTO=false;etiqueta()}
 var vis={},base=[],C={tot:{},pdf:{},aud:{},sin:{}};A.forEach(function(r){var o=rv(r,'Orden');if(o)C.tot[o]=1;if(!o||vis[o]||!P[o])return;C.pdf[o]=1;var e=E(r);if(e==='AUDITADA'){C.aud[o]=1;return}if(!novs(r).length){C.sin[o]=1}if(RG.a&&(r._fk<RG.a||r._fk>(RG.b||RG.a)))return;var n=novs(r);if(!n.length)return;vis[o]=1;base.push({r:r,o:o,n:n,e:e})});
 var c={sol:0,irr:0,cob:0,otr:0};base.forEach(function(x){var s={};x.n.forEach(function(k){s[k[0]]=1});for(var k in s)c[k]++});
 $('nvK').innerHTML='<div>Con novedad<b>'+base.length+'</b></div><div>Se solicita (video/PARE…)<b style="color:#2878c0">'+c.sol+'</b></div><div>Irregularidad mal<b style="color:#b7791f">'+c.irr+'</b></div><div>Cobro mal / sin cobro<b style="color:#c0392b">'+c.cob+'</b></div><div>Otras<b>'+c.otr+'</b></div>';
 var fl=base.filter(function(x){var r=x.r;if(p&&rv(r,'Proceso').toUpperCase()!==p)return false;if(t&&!x.n.some(function(k){return k[0]===t}))return false;if(q&&(x.o+' '+rv(r,'NIC')+' '+rv(r,'Técnico')).toUpperCase().indexOf(q)<0)return false;return true});
 fl.sort(function(a,b){var x=(a.r._fk||'')+hm(rv(a.r,'Hora')),y=(b.r._fk||'')+hm(rv(b.r,'Hora'));return x<y?-1:x>y?1:0});
 var nk=function(x){return Object.keys(x).length};$('nvInfo').textContent=A.length?(nk(C.tot)+' órdenes · '+nk(C.pdf)+' con PDF · '+nk(C.aud)+' ya verificadas · '+nk(C.sin)+' sin novedad · '+base.length+' con novedad · '+fl.length+' en pantalla'+(RG.a?' (con la fecha escogida)':'')):'Cargando el resultado…';
 $('nvB').innerHTML=fl.map(function(x){var r=x.r,lib=/^LIBERADA/.test(x.e)||(window.kFueLib&&window.kFueLib(x.o));return'<tr'+(lib?' class="lib"':'')+'><td><input type="checkbox" class="nvx" data-v="'+esc(x.o)+'" title="Marcar como verificada"></td><td class="nw">'+esc(fTxt(r._fk||''))+'</td><td class="nw">'+esc(hm(rv(r,'Hora')))+'</td><td class="nw"><b>'+esc(x.o)+'</b></td><td class="nw">'+esc(rv(r,'NIC'))+'</td><td class="nvtec">'+esc(rv(r,'Técnico'))+'</td><td class="nw">'+esc(rv(r,'Proceso'))+'</td><td class="nw">'+esc(rv(r,'Tipo Orden'))+'</td><td>'+x.n.map(function(k){return'<span class="nv '+k[0]+'">'+esc(k[1])+'</span>'}).join('')+'</td><td>'+irreg(r)+'</td><td>'+cobros(r)+'</td><td class="nvpd"><button class="nvpdf" type="button" data-o="'+esc(x.o)+'" title="Abrir el acta de la orden '+esc(x.o)+'">PDF</button></td></tr>'}).join('')||'<tr><td colspan="12" class="mu">No hay novedades pendientes con estos filtros.</td></tr>';setTimeout(function(){publicar(base.map(function(x){return x.o}))},300)}
$('nvB').addEventListener('change',function(e){var c=e.target.closest('input.nvx');if(!c||!c.checked)return;var o=c.getAttribute('data-v');if(window.kVerificar&&window.kVerificar(o)){X.toast('Orden '+o+' verificada');setTimeout(pintar,300)}else c.checked=false});
$('nvB').addEventListener('click',function(e){var b=e.target.closest('button[data-o]');if(!b)return;abrirPdf(b.getAttribute('data-o'),b)});
['nvP','nvT'].forEach(function(i){$(i).onchange=pintar});$('nvQ').oninput=pintar;
var RG={a:'',b:''},TMP={a:'',b:''},MES=new Date();MES.setDate(1);
var MN=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function fk(d){return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
function fTxt(k){return k?k.slice(6)+'/'+k.slice(4,6)+'/'+k.slice(0,4):''}
function etiqueta(){$('nvF').textContent='📅 '+(!RG.a?'Todas las fechas':RG.b&&RG.b!==RG.a?fTxt(RG.a)+' → '+fTxt(RG.b):fTxt(RG.a))}
function cal(){var y=MES.getFullYear(),m=MES.getMonth(),ini=(new Date(y,m,1).getDay()+6)%7,dias=new Date(y,m+1,0).getDate(),h='';
 h+='<div class="nvch"><button type="button" data-n="-1">◀</button><b>'+MN[m]+' '+y+'</b><button type="button" data-n="1">▶</button></div><div class="nvcg">';
 'LMMJVSD'.split('').forEach(function(x){h+='<span class="nvcw">'+x+'</span>'});
 for(var i=0;i<ini;i++)h+='<span></span>';
 for(var d=1;d<=dias;d++){var k=fk(new Date(y,m,d)),b=TMP.b||TMP.a,c=(k===TMP.a||k===TMP.b)?'on':(TMP.a&&b&&k>TMP.a&&k<b)?'en':'';h+='<button type="button" data-k="'+k+'" class="'+c+'">'+d+'</button>'}
 h+='</div><div class="nvcs">'+(TMP.a?'Desde <b>'+fTxt(TMP.a)+'</b>'+(TMP.b?' hasta <b>'+fTxt(TMP.b)+'</b>':' (solo ese día)'):'Toca un día, y otro si quieres un rango')+'</div><div class="nvcf"><button type="button" class="b s" data-x="limpiar">Todas</button><button type="button" class="b s" data-x="hoy">Hoy</button><span style="flex:1"></span><button type="button" class="b s" data-x="ok" style="background:#1d7a46;color:#fff">Aplicar</button></div>';
 $('nvCal').innerHTML=h}
$('nvF').onclick=function(e){e.stopPropagation();var c=$('nvCal');if(c.hidden){TMP={a:RG.a,b:RG.b};if(RG.a){MES=new Date(+RG.a.slice(0,4),+RG.a.slice(4,6)-1,1)}cal();c.hidden=false}else c.hidden=true};
$('nvCal').onclick=function(e){e.stopPropagation();var b=e.target.closest('button');if(!b)return;
 if(b.dataset.n){MES.setMonth(MES.getMonth()+(+b.dataset.n));cal();return}
 if(b.dataset.k){var k=b.dataset.k;if(!TMP.a||TMP.b){TMP={a:k,b:''}}else if(k===TMP.a){TMP.b=''}else{TMP.b=k;if(TMP.b<TMP.a){var t=TMP.a;TMP.a=TMP.b;TMP.b=t}}cal();return}
 var x=b.dataset.x;if(x==='limpiar'){TMP={a:'',b:''};cal();return}if(x==='hoy'){var h=hoyKey();TMP={a:h,b:''};MES=new Date();MES.setDate(1);cal();return}
 if(x==='ok'){AUTO=false;RG={a:TMP.a,b:TMP.b};etiqueta();$('nvCal').hidden=true;pintar()}};
document.addEventListener('click',function(){$('nvCal').hidden=true});
var AUTO=true;etiqueta();
window.novContar=function(){var A=window.rFilas?window.rFilas():[],P=window.rPdfs?window.rPdfs():{},E=window.rEstDe||function(){return''},v={},n=0;A.forEach(function(r){var o=rv(r,'Orden');if(!o||v[o]||!P[o]||E(r)==='AUDITADA'||!novs(r).length)return;v[o]=1;n++});return n};
window.novMostrar=function(){if(window.kSync)Promise.resolve(window.kSync()).then(pintar,function(){});if(window.rFilas&&!window.rFilas().length&&window.rIniciar)window.rIniciar();pintar();setTimeout(pintar,4000)};
setInterval(function(){if(sec.hidden||document.hidden)return;if(window.kSync)Promise.resolve(window.kSync()).then(pintar,pintar);else pintar()},20000);
})();
