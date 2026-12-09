import {parts} from './quiz.js';
const $ = s => document.querySelector(s);
const fields = $('#fields'), markers = $('#markers'), lines = $('#lines');
parts.forEach((part,i)=>{
 const n=i+1;
 const line=document.createElementNS('http://www.w3.org/2000/svg','line');
 for(const [key,value] of Object.entries({x1:part.lx,y1:part.ly,x2:part.x,y2:part.y}))line.setAttribute(key,value);
 lines.append(line);
 const dot=document.createElement('span');dot.className='target-dot';dot.style.left=part.x+'%';dot.style.top=part.y+'%';
 const marker=document.createElement('span');marker.className='number';marker.textContent=n;marker.style.left=part.lx+'%';marker.style.top=part.ly+'%';
 markers.append(dot,marker);
 const row=document.createElement('label');row.className='field';
 const title=document.createElement('span');title.textContent='Parte '+n;
 const input=document.createElement('input');input.type='text';input.autocomplete='off';input.spellcheck=false;input.lang='bor';input.dataset.answer=part.bororo;input.placeholder='Nome em Bororo';input.setAttribute('aria-label','Parte '+n+' em Bororo');
 const result=document.createElement('small');result.className='solution';result.hidden=true;result.textContent='Resposta: '+part.bororo+' — '+part.pt;
 row.append(title,input,result);fields.append(row);
});
const norm=s=>s.trim().toLowerCase();
$('#show').addEventListener('click',()=>{
 const showing=$('#show').dataset.showing==='yes';
 document.querySelectorAll('.field').forEach(row=>{
  const input=row.querySelector('input'),solution=row.querySelector('.solution');
  solution.hidden=showing;
  input.classList.toggle('revealed',!showing);
  input.classList.toggle('certo',!showing&&norm(input.value)===input.dataset.answer);
 });
 $('#show').dataset.showing=showing?'no':'yes';
 $('#show').textContent=showing?'Mostrar resultado':'Ocultar resultado';
 $('#feedback').textContent=showing?'Respostas ocultadas.':'Respostas exibidas abaixo de cada campo.';
});
$('#reset').addEventListener('click',()=>{
 document.querySelectorAll('.field input').forEach(input=>input.value='');
 if($('#show').dataset.showing==='yes')$('#show').click();
 $('#feedback').textContent='Atividade reiniciada.';
});
$('#crianca').addEventListener('error',()=>{$('#figure').hidden=true;$('#image-error').hidden=false;});
