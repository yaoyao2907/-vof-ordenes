/* Encabezado de vidrio con el menú arriba + filtro de fechas GLOBAL (Desde ≤ Hasta) que aplica a todas las pestañas */
(function(){
var $=function(i){return document.getElementById(i)};
try{if(localStorage.getItem('vof_glass')!=='0')document.documentElement.classList.add('glass')}catch(e){document.documentElement.classList.add('glass')}
var tabs=$('tabs');if(!tabs)return;
var top=document.createElement('div');top.id='vofTop';
top.innerHTML='<div class="vofLogo"><i>V</i><div>VOF Órdenes<small>Grupo SYM · SIPREM</small></div></div>';
tabs.parentNode.insertBefore(top,tabs);top.appendChild(tabs);
var r=document.createElement('div');r.id='vofRango';
r.innerHTML='<div class="rq"><button type="button" class="b" data-q="hoy">Hoy</button><button type="button" class="b" data-q="7">7 días</button><button type="button" class="b" data-q="mes">Mes</button><button type="button" class="b" data-q="todo">Todo</button></div>'+
 '<span>Desde</span><input type="date" id="gDes"><span>Hasta</span><input type="date" id="gHas">'+
 '<button type="button" class="b" id="gGlass" title="Cambiar entre cristal y el tema anterior">◐</button>';
top.appendChild(r);
function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
var PARES=[['rDes','rHas'],['hDes','hHas'],['lbDes','lbHas'],['vDes','vHas'],['rsD','rsH'],['kDes','kHas'],['rvDes','rvHas']];
function aplicar(){
 var d=$('gDes').value,h=$('gHas').value;
 if(d&&h&&d>h){var t=d;d=h;h=t;$('gDes').value=d;$('gHas').value=h}      // siempre de menor a mayor
 $('gHas').min=d||'';$('gDes').max=h||'';
 try{localStorage.setItem('vof_rango',JSON.stringify({d:d,h:h}))}catch(e){}
 window.VOF_RANGO={d:d,h:h};
 PARES.forEach(function(p){var a=$(p[0]),b=$(p[1]);if(!a||!b)return;a.value=d;b.value=h||d;
  ['input','change'].forEach(function(ev){a.dispatchEvent(new Event(ev,{bubbles:true}));b.dispatchEvent(new Event(ev,{bubbles:true}))})});
 if(window.novRango)window.novRango((d||'').replace(/-/g,''),(h||'').replace(/-/g,''));
 if(window.fotRango)window.fotRango(d,h);
 document.dispatchEvent(new CustomEvent('vofrango',{detail:{d:d,h:h}}));
 r.querySelectorAll('.rq button').forEach(function(b){b.classList.remove('on')});
}
$('gDes').onchange=$('gHas').onchange=aplicar;
r.querySelector('.rq').onclick=function(e){var b=e.target.closest('button');if(!b)return;var q=b.getAttribute('data-q'),t=new Date(),d='',h='';
 if(q==='hoy'){d=h=iso(t)}else if(q==='7'){var a=new Date(t);a.setDate(a.getDate()-6);d=iso(a);h=iso(t)}
 else if(q==='mes'){d=iso(new Date(t.getFullYear(),t.getMonth(),1));h=iso(t)}
 $('gDes').value=d;$('gHas').value=h;aplicar();b.classList.add('on')};
$('gGlass').onclick=function(){var on=document.documentElement.classList.toggle('glass');try{localStorage.setItem('vof_glass',on?'1':'0')}catch(e){}};
// cuando cada pestaña termina de armar sus filtros, se le vuelve a poner el rango
var sv={};try{sv=JSON.parse(localStorage.getItem('vof_rango')||'{}')}catch(e){}
function reaplicar(){if($('gDes').value||$('gHas').value)aplicar()}
if(sv.d||sv.h){$('gDes').value=sv.d||'';$('gHas').value=sv.h||'';setTimeout(reaplicar,1500)}
tabs.addEventListener('click',function(){setTimeout(reaplicar,400)});
})();
