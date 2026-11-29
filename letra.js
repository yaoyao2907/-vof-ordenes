/* VOF Órdenes – selector de tipo de letra (en el panel de Estilos). Se guarda en este navegador. */
(function(){
var F=[['','Original de la página'],['Inter','Inter'],['Roboto','Roboto'],['Open Sans','Open Sans'],['Lato','Lato'],['Nunito','Nunito'],['Source Sans 3','Source Sans 3'],['IBM Plex Sans','IBM Plex Sans'],['Work Sans','Work Sans'],['Manrope','Manrope'],['DM Sans','DM Sans'],['Poppins','Poppins'],['Montserrat','Montserrat'],['Noto Sans','Noto Sans'],['Fira Sans','Fira Sans'],['Rubik','Rubik'],['Outfit','Outfit'],['Figtree','Figtree'],['Plus Jakarta Sans','Plus Jakarta Sans'],['Public Sans','Public Sans'],['Atkinson Hyperlegible','Atkinson Hyperlegible']];
var KEY='vof_letra',KT='vof_letra_tam',st=document.createElement('style');st.id='letraCss';document.head.appendChild(st);
function cargar(f){if(!f||document.querySelector('link[data-letra="'+f+'"]'))return;var l=document.createElement('link');l.rel='stylesheet';l.dataset.letra=f;
 l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':wght@400;600;700&display=swap';document.head.appendChild(l)}
function aplicar(f,t){cargar(f);t=+t||100;
 st.textContent=(f?'body,body *:not(i):not(.material-icons){font-family:"'+f+'",system-ui,sans-serif!important;letter-spacing:normal!important}':'')+(t!==100?'body{zoom:'+(t/100)+'}':'');
 try{localStorage.setItem(KEY,f);localStorage.setItem(KT,String(t))}catch(e){}}
var f0='',t0=100;try{f0=localStorage.getItem(KEY)||'';t0=+localStorage.getItem(KT)||100}catch(e){}
aplicar(f0,t0);
function montar(){var pan=document.getElementById('estPan');if(!pan){setTimeout(montar,400);return}if(document.getElementById('letraBox'))return;
 var d=document.createElement('div');d.id='letraBox';d.style.cssText='padding:10px 12px;border-top:1px solid var(--ln,#333);display:grid;gap:8px';
 d.innerHTML='<b>Tipo de letra</b><select id="letraSel" style="padding:6px">'+F.map(function(x){return'<option value="'+x[0]+'"'+(x[0]===f0?' selected':'')+' style="font-family:\''+x[0]+'\'">'+x[1]+'</option>'}).join('')+'</select>'+
 '<label style="font-size:12px">Tamaño <select id="letraTam" style="padding:4px">'+[90,100,110,120].map(function(t){return'<option value="'+t+'"'+(t===t0?' selected':'')+'>'+t+'%</option>'}).join('')+'</select></label>'+
 '<div id="letraMue" style="font-size:13px;opacity:.85">Aa Bb Cc · Il1 O0 · 0123456789 · CAMPAÑA</div>';
 var ref=document.getElementById('estList');(ref&&ref.parentNode===pan)?pan.insertBefore(d,pan.children[1]||ref):pan.appendChild(d);
 function cambio(){f0=document.getElementById('letraSel').value;t0=+document.getElementById('letraTam').value;aplicar(f0,t0)}
 document.getElementById('letraSel').onchange=cambio;document.getElementById('letraTam').onchange=cambio;
 // los botones de la lista: probar letra con flechas también
 document.getElementById('letraSel').onkeyup=cambio;
 F.forEach(function(x){cargar(x[0])})}
montar();
})();
