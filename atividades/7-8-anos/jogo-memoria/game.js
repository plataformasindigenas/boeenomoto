/* Jogo da memória — Atividades Bororo (Boe Eno Moto). Pares: foto do animal (Fauna) e palavra Bororo.
 * Os dados estão em memoria-dados.js (gerado por scripts/atividades/gerar_8_anos.py). */
const vocab=window.MEMORIA.map(a=>[a.palavra,a.img,a.pt,a.credito]);
function credito(){return '<p style="font-size:12px;color:#6B6F5A;margin:10px 0 0">Fotos: '+window.MEMORIA.map(a=>a.pt+': '+a.credito).join(' · ')+'.</p>';}
// A tradução em português só aparece quando todos os pares foram encontrados.
function mostraTraducao(){const box=document.createElement("section");box.id="traducao";box.style.cssText="margin:24px 0;padding:16px 20px;background:#fff;border:1px solid #deded6;border-radius:8px";box.innerHTML="<h2 style=\"margin:0 0 8px;color:#C81F2D\">Palavras e tradução</h2><ul style=\"columns:2;margin:0;padding-left:20px\">"+[...document.querySelectorAll('.card[data-type="image"] img')].map(im=>{const c=im.closest(".card");const w=document.querySelector('.card[data-type="word"][data-id="'+c.dataset.id+'"] .word');return "<li><b lang=\"bor\">"+w.textContent+"</b> — "+im.alt+"</li>"}).join("")+"</ul>"+credito();$("board").after(box);}
let first=null,second=null,lock=false,current=0,scores=[0,0],moves=0,found=0,start,timer,pendingFlip;
const $=id=>document.getElementById(id), shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function names(){return [$("p1name").value||"Jogador 1",$("p2name").value||"Jogador 2"]}
function update(){
 const n=names(),two=$("mode").value==="2";
 $("p1").textContent=n[0]+": "+scores[0]; $("p2").textContent=n[1]+": "+scores[1];
 $("p2").style.display=two?"":"none"; $("p2name").style.display=two?"":"none";
 $("p1").classList.toggle("active",current===0); $("p2").classList.toggle("active",two&&current===1);
 $("moves").textContent=moves; $("pairs").textContent=found+" / "+$("level").value; $("message").textContent=two?"Vez de "+n[current]:"Encontre todos os pares!";
}
function makeCard(item,type,id){
 const c=document.createElement("button");c.type="button";c.className="card";c.dataset.id=id;c.dataset.type=type;c.dataset.description=type==="word"?item[0]:item[2];c.setAttribute("aria-label","Carta fechada");
 c.innerHTML='<div class="inner" aria-hidden="true"><div class="face back"></div><div class="face front">'+(type==="word"?'<span class="word" lang="bor">'+item[0]+'</span>':'<img class="card-art" src="'+item[1]+'" alt="'+item[2]+'">')+'</div></div>';
 c.onclick=()=>flip(c);return c;
}
function flip(c){
 if(lock||c===first||c.classList.contains("matched"))return;c.classList.add("flip");c.setAttribute("aria-label",c.dataset.description);
 if(!first){first=c;return}second=c;lock=true;moves++;
 if(first.dataset.id===second.dataset.id){
  first.classList.add("matched");second.classList.add("matched");first.setAttribute("aria-disabled","true");second.setAttribute("aria-disabled","true");scores[current]++;found++;reset();
  if(found===+$("level").value){clearInterval(timer);mostraTraducao();$("message").textContent=$("mode").value==="2"?(scores[0]===scores[1]?"Empate!":names()[scores[0]>scores[1]?0:1]+" venceu! 🎉"):"Parabéns! Você encontrou todos os pares.";return}
 }else pendingFlip=setTimeout(()=>{first.classList.remove("flip");second.classList.remove("flip");first.setAttribute("aria-label","Carta fechada");second.setAttribute("aria-label","Carta fechada");if($("mode").value==="2")current=1-current;reset()},900);
 update();
}
function reset(){first=second=null;lock=false;update()}
function newGame(){
 clearInterval(timer);clearTimeout(pendingFlip);const tr=document.getElementById("traducao");if(tr)tr.remove();first=second=null;lock=false;current=0;scores=[0,0];moves=found=0;$("board").innerHTML="";
 const count=+$("level").value, selected=shuffle([...vocab]).slice(0,count),cards=[];
 selected.forEach((x,i)=>{cards.push([x,"word",i],[x,"image",i])});shuffle(cards).forEach(x=>$("board").appendChild(makeCard(...x)));
 start=Date.now();$("time").textContent="00:00";timer=setInterval(()=>{let s=Math.floor((Date.now()-start)/1000);$("time").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")},1000);update();
}
$("newGame").onclick=newGame;$("level").onchange=newGame;$("mode").onchange=newGame;$("p1name").oninput=update;$("p2name").oninput=update;newGame();

