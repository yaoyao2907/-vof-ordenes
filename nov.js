/* VOF Órdenes – pestaña NOVEDADES: órdenes con PDF y todo lo que se encontró, sin las auditadas */
(function(){
var X=window.VOFX;if(!X)return;var $=X.$,esc=X.esc;
var sec=document.createElement('section');sec.id='tNov';sec.hidden=true;var ref=$('tCri');ref.parentNode.insertBefore(sec,ref);
sec.innerHTML='<div class="nvh"><b>Novedades</b><span class="mu" id="nvInfo"></span><span style="flex:1"></span><label>Fecha <input type="date" id="nvF"></label><label>Proceso <select id="nvP"><option value="">Todos</option><option>CAMPAÑA</option><option>PQR</option></select></label><label>Tipo <select id="nvT"><option value="">Todas</option><option value="sol">Se solicita</option><option value="irr">Irregularidad</option><option value="cob">Cobro</option><option value="otr">Otras</option></select></label><input type="search" id="nvQ" placeholder="Buscar orden, NIC o técnico"></div>'+
'<div class="nvk" id="nvK"></div><div class="card"><div class="gw" style="max-height:70vh"><table class="nvt"><thead><tr><th title="Marcar como verificada">✓</th><th>Hora</th><th>Orden</th><th>NIC</th><th>Técnico</th><th>Proceso</th><th>Tipo OS</th><th style="width:30%">Novedades</th><th style="width:26%">Qué está mal cobrado</th><th></th></tr></thead><tbody id="nvB"></tbody></table></div></div>';
var st=document.createElement('style');st.textContent='.nvh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.nvh label{font-size:12px;color:var(--mu)}.nvk{display:flex;gap:10px;margin:0 0 10px;flex-wrap:wrap}.nvk div{border:1px solid var(--ln);border-radius:8px;padding:8px 14px;min-width:130px;font-size:12px}.nvk b{display:block;font-size:20px}.nvt{table-layout:auto}.nvt th,.nvt td{padding:4px 6px;vertical-align:top}.nvt .nw{white-space:nowrap}.nvtec{max-width:150px;font-size:12px}.nvk div{padding:4px 10px!important;min-width:0!important}.nvk b{font-size:16px!important}.nvt tr.lib td{background:rgba(90,160,230,.16)}.nvx{width:18px;height:18px;cursor:pointer}.nvc{border:1px solid var(--ln);border-radius:6px;padding:4px 8px;margin:0 0 4px;font-size:12px}.nvc b{display:block;font-size:11px;color:#c0392b}.nvc span{display:block}.nv{display:block;margin:1px 0;font-size:12px}.nv:before{content:"●";margin-right:5px}.nv.sol:before{color:#2878c0}.nv.irr:before{color:#b7791f}.nv.cob:before{color:#c0392b}.nv.otr:before{color:#8a9a90}';document.head.appendChild(st);
function rv(r,k){var v=r[k];return v==null?'':String(v).trim()}
function si(v){return /^S[IÍ]/i.test(v)}
function vacio(v){return !v||/^(NO|N\/A|NA|-|0|OK|CUMPLE|SIN NOVEDAD)$/i.test(v)}
function novs(r){var n=[];
 if(si(rv(r,'APLICA PARE')))n.push(['sol','Se necesita PARE']);
 if(si(rv(r,'SE NECESITA VIDEO')))n.push(['sol',si(rv(r,'LO SUBIÓ AL APLICATIVO'))?'Se necesita video (ya lo subió)':'Se solicita video: no lo subió']);
 if(si(rv(r,'APOYO CARRO CANASTA')))n.push(['sol','Se necesita apoyo carro canasta']);
 var ni=rv(r,'NOVEDAD IRREGULARIDAD');if(!vacio(ni))n.push(['irr','Irregularidad: '+ni]);
 if(si(rv(r,'Cobro mal')))n.push(['cob','Cobro mal']);
 var mo=rv(r,'Mano de obra cobrada mal');if(!vacio(mo))n.push(['cob','Mano de obra mal cobrada']);
 var ma=rv(r,'Materiales cobrados mal');if(!vacio(ma))n.push(['cob','Materiales mal cobrados']);
 var de=rv(r,'Detalle');if(!vacio(de))n.push(['otr',de]);
 (r._tags||[]).forEach(function(t){var s=t[1];if(s==='CANASTA'||n.some(function(x){return x[1].toUpperCase().indexOf(s)>=0}))return;n.push([/COBR/i.test(s)?'cob':/IRRE/i.test(s)?'irr':'otr',s])});
 return n}
function lista(v){return v.split(/\s*[|;\n]\s*|,\s+(?=[A-Z0-9])/).filter(Boolean)}
function cobros(r){var mo=rv(r,'Mano de obra cobrada mal'),ma=rv(r,'Materiales cobrados mal'),h='';if(!vacio(mo))h+='<div class="nvc"><b>Mano de obra</b>'+lista(mo).map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>';if(!vacio(ma))h+='<div class="nvc"><b>Materiales</b>'+lista(ma).map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>';return h||'<span class="mu">—</span>'}
function hoyKey(){var d=new Date();return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
function pintar(){var A=window.rFilas?window.rFilas():[],P=window.rPdfs?window.rPdfs():{},E=window.rEstDe||function(){return''};
 var f=($('nvF').value||'').replace(/-/g,''),p=$('nvP').value,t=$('nvT').value,q=$('nvQ').value.trim().toUpperCase();
 var vis={},base=[];A.forEach(function(r){var o=rv(r,'Orden');if(!o||vis[o]||!P[o])return;var e=E(r);if(e==='AUDITADA')return;if(f&&r._fk!==f)return;var n=novs(r);if(!n.length)return;vis[o]=1;base.push({r:r,o:o,n:n,e:e})});
 var c={sol:0,irr:0,cob:0,otr:0};base.forEach(function(x){var s={};x.n.forEach(function(k){s[k[0]]=1});for(var k in s)c[k]++});
 $('nvK').innerHTML='<div>Con novedad<b>'+base.length+'</b></div><div>Se solicita (video/PARE…)<b style="color:#2878c0">'+c.sol+'</b></div><div>Irregularidad mal<b style="color:#b7791f">'+c.irr+'</b></div><div>Cobro mal / sin cobro<b style="color:#c0392b">'+c.cob+'</b></div><div>Otras<b>'+c.otr+'</b></div>';
 var fl=base.filter(function(x){var r=x.r;if(p&&rv(r,'Proceso').toUpperCase()!==p)return false;if(t&&!x.n.some(function(k){return k[0]===t}))return false;if(q&&(x.o+' '+rv(r,'NIC')+' '+rv(r,'Técnico')).toUpperCase().indexOf(q)<0)return false;return true});
 fl.sort(function(a,b){return rv(a.r,'Hora')<rv(b.r,'Hora')?-1:1});
 $('nvInfo').textContent=A.length?'Solo órdenes con PDF y sin auditar · '+fl.length+' en pantalla':'Cargando el resultado…';
 $('nvB').innerHTML=fl.map(function(x){var r=x.r,lib=/^LIBERADA/.test(x.e)||(window.kFueLib&&window.kFueLib(x.o));return'<tr'+(lib?' class="lib"':'')+'><td><input type="checkbox" class="nvx" data-v="'+esc(x.o)+'" title="Marcar como verificada"></td><td class="nw">'+esc(rv(r,'Hora'))+'</td><td class="nw"><b>'+esc(x.o)+'</b></td><td class="nw">'+esc(rv(r,'NIC'))+'</td><td class="nvtec">'+esc(rv(r,'Técnico'))+'</td><td class="nw">'+esc(rv(r,'Proceso'))+'</td><td class="nw">'+esc(rv(r,'Tipo Orden'))+'</td><td>'+x.n.map(function(k){return'<span class="nv '+k[0]+'">'+esc(k[1])+'</span>'}).join('')+'</td><td>'+cobros(r)+'</td><td><button class="b s" type="button" data-o="'+esc(x.o)+'">Abrir orden</button></td></tr>'}).join('')||'<tr><td colspan="10" class="mu">No hay novedades pendientes con estos filtros.</td></tr>'}
$('nvB').addEventListener('change',function(e){var c=e.target.closest('input.nvx');if(!c||!c.checked)return;var o=c.getAttribute('data-v');if(window.kVerificar&&window.kVerificar(o)){X.toast('Orden '+o+' verificada');setTimeout(pintar,300)}else c.checked=false});
$('nvB').addEventListener('click',function(e){var b=e.target.closest('button[data-o]');if(!b)return;X.ir('chk');if(window.kAbrir)window.kAbrir(b.getAttribute('data-o'))});
['nvF','nvP','nvT'].forEach(function(i){$(i).onchange=pintar});$('nvQ').oninput=pintar;
var d=hoyKey();$('nvF').value=d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);
window.novContar=function(){var A=window.rFilas?window.rFilas():[],P=window.rPdfs?window.rPdfs():{},E=window.rEstDe||function(){return''},v={},n=0;A.forEach(function(r){var o=rv(r,'Orden');if(!o||v[o]||!P[o]||E(r)==='AUDITADA'||!novs(r).length)return;v[o]=1;n++});return n};
window.novMostrar=function(){if(window.kSync)Promise.resolve(window.kSync()).then(pintar,function(){});if(window.rFilas&&!window.rFilas().length&&window.rIniciar)window.rIniciar();pintar();setTimeout(pintar,4000)};
setInterval(function(){if(sec.hidden||document.hidden)return;if(window.kSync)Promise.resolve(window.kSync()).then(pintar,pintar);else pintar()},20000);
})();
