/* VOF Órdenes – pestaña RESUMEN: quién va más mal. Cuenta TODAS las novedades por técnico (cobros, irregularidad,
   censo, proyectado, material, video, PARE, predio...), con filtro de fechas y proceso. Sale del acumulado. */
(function(){
var X=window.VOFX;if(!X)return;var $=X.$,esc=X.esc;
var sec=document.createElement('section');sec.id='tRsm';sec.hidden=true;var ref=$('tCri');ref.parentNode.insertBefore(sec,ref);
sec.innerHTML='<div class="nvh"><b>Resumen por técnico</b><span class="mu" id="rsInfo"></span><span style="flex:1"></span>'+
 '<label>Desde <input type="date" id="rsD"></label><label>Hasta <input type="date" id="rsH"></label>'+
 '<label>Proceso <select id="rsP"><option value="">Todos</option><option>CAMPAÑA</option><option>PQR</option></select></label>'+
 '<label>Ver <select id="rsM"><option value="n">Cantidad</option><option value="p">% de sus órdenes</option></select></label>'+
 '<button class="b s" type="button" id="rsX">Exportar a Excel</button></div>'+
 '<div class="card"><div class="gw" style="max-height:72vh"><table class="nvt" id="rsT"></table></div></div>';
var st=document.createElement('style');st.textContent='#rsT th{position:sticky;top:0;background:var(--bg,#14171a);z-index:1;font-size:11px;white-space:normal;min-width:70px}#rsT td{text-align:center}#rsT td:first-child,#rsT th:first-child{text-align:left;min-width:220px}#rsT tr.tot td{font-weight:700;border-top:2px solid var(--ln)}.rsc{display:block;border-radius:4px;padding:2px 0}';document.head.appendChild(st);
function rv(r,k){var v=r[k];return v==null?'':String(v).trim()}
var FILAS=[],COLS=[];
function calc(){var A=window.rFilas?window.rFilas():[],nv=window.novNovs;if(!nv){$('rsInfo').textContent='Cargando…';return}
 var d=($('rsD').value||'').replace(/-/g,''),h=($('rsH').value||'').replace(/-/g,''),p=$('rsP').value,vis={},T={},tipos={};
 A.forEach(function(r){var o=rv(r,'Orden');if(!o||vis[o])return;vis[o]=1;if(d&&r._fk<d)return;if(h&&r._fk>h)return;if(p&&rv(r,'Proceso').toUpperCase()!==p)return;
  var t=rv(r,'Técnico')||'(sin técnico)',x=T[t]||(T[t]={tec:t,ord:0,con:0,tot:0,c:{}});x.ord++;
  var n=nv(r).map(function(k){return k[1].replace(/:.*$/,'')}).filter(function(k){return !/^(Se necesita apoyo carro canasta|Liberada|Cobro mal$)/.test(k)});
  var u={};n.forEach(function(k){u[k]=1});var ks=Object.keys(u);if(ks.length)x.con++;ks.forEach(function(k){x.c[k]=(x.c[k]||0)+1;x.tot++;tipos[k]=(tipos[k]||0)+1})});
 COLS=Object.keys(tipos).sort(function(a,b){return tipos[b]-tipos[a]});
 FILAS=Object.keys(T).map(function(k){return T[k]}).sort(function(a,b){return b.tot-a.tot||b.con-a.con});return tipos}
function color(v,max){if(!v)return'';var a=Math.min(1,v/Math.max(1,max));return'background:rgba(224,93,78,'+(0.12+a*0.55).toFixed(2)+')'}
function pintar(){var tipos=calc();if(!tipos)return;var pc=$('rsM').value==='p';
 var mx={};COLS.forEach(function(c){mx[c]=Math.max.apply(null,FILAS.map(function(f){return pc?(f.c[c]||0)/f.ord:(f.c[c]||0)}).concat([0]))});
 var mxt=Math.max.apply(null,FILAS.map(function(f){return pc?f.con/f.ord:f.tot}).concat([0]));
 var cel=function(v,o,m){var x=pc?(o?v/o:0):v;return'<td><span class="rsc" style="'+color(x,m)+'">'+(v?(pc?Math.round(100*x)+'%':v):'·')+'</span></td>'};
 var h='<tr><th>Técnico</th><th>Órdenes</th><th>Con novedad</th><th>'+(pc?'% con novedad':'Total novedades')+'</th>'+COLS.map(function(c){return'<th>'+esc(c)+'</th>'}).join('')+'</tr>';
 var to={ord:0,con:0,tot:0,c:{}};
 FILAS.forEach(function(f){to.ord+=f.ord;to.con+=f.con;to.tot+=f.tot;COLS.forEach(function(c){to.c[c]=(to.c[c]||0)+(f.c[c]||0)});
  h+='<tr><td>'+esc(f.tec)+'</td><td>'+f.ord+'</td><td>'+f.con+'</td>'+(pc?cel(f.con,f.ord,mxt):'<td><span class="rsc" style="'+color(f.tot,mxt)+'"><b>'+f.tot+'</b></span></td>')+COLS.map(function(c){return cel(f.c[c]||0,f.ord,mx[c])}).join('')+'</tr>'});
 h+='<tr class="tot"><td>Total</td><td>'+to.ord+'</td><td>'+to.con+'</td><td>'+(pc?(to.ord?Math.round(100*to.con/to.ord):0)+'%':to.tot)+'</td>'+COLS.map(function(c){return'<td>'+(pc?(to.ord?Math.round(100*(to.c[c]||0)/to.ord):0)+'%':(to.c[c]||0))+'</td>'}).join('')+'</tr>';
 $('rsT').innerHTML=h;$('rsInfo').textContent=FILAS.length+' técnicos · ordenados del que tiene más novedades al que menos'}
$('rsX').onclick=function(){if(typeof XLSX==='undefined')return;var pc=$('rsM').value==='p';var H=['Técnico','Órdenes','Con novedad','Total novedades'].concat(COLS);
 var D=FILAS.map(function(f){return[f.tec,f.ord,f.con,f.tot].concat(COLS.map(function(c){return f.c[c]||0}))});
 var ws=XLSX.utils.aoa_to_sheet([H].concat(D)),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Resumen');XLSX.writeFile(wb,'resumen_tecnicos.xlsx')};
['rsD','rsH','rsP','rsM'].forEach(function(i){$(i).onchange=pintar});
window.rsmMostrar=function(){if(window.rFilas&&!window.rFilas().length&&window.rIniciar)window.rIniciar();pintar();setTimeout(pintar,4000)};
setInterval(function(){if(!sec.hidden)pintar()},30000);
})();
