// Partes do corpo em Bororo: a imagem da menina (nogwaredu.webp) já traz os números 1 a 10 e as linhas.
import {parts} from './quiz.js?v=3';
const $ = s => document.querySelector(s);
const fields = $('#fields');
parts.forEach((part,i)=>{
 const n=i+1, nome=part.pt.replace(/^(minha|meu) /,'');
 const row=document.createElement('label');row.className='field';
 const title=document.createElement('span');title.textContent=n+'. '+nome;
 const input=document.createElement('input');input.type='text';input.autocomplete='off';input.spellcheck=false;input.lang='bor';input.dataset.answer=part.bororo;input.placeholder='Nome em Bororo';input.setAttribute('aria-label',n+'. '+nome+' em Bororo');
 const result=document.createElement('small');result.className='solution';result.hidden=true;result.textContent='Resposta: '+part.bororo;
 row.append(title,input,result);fields.append(row);
});
const norm=s=>s.trim().toLowerCase();
$('#show').addEventListener('click',()=>{
 const showing=$('#show').dataset.showing==='yes';
 document.querySelectorAll('.field').forEach(row=>{
  const input=row.querySelector('input'),solution=row.querySelector('.solution');
  solution.hidden=showing;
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
$('#nogwaredu').addEventListener('error',()=>{$('#figure').hidden=true;$('#image-error').hidden=false;});
