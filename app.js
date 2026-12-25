'use strict';
const $ = id => document.getElementById(id);
const KEY = 'navalha-bookings-v1';
const TIMES = Array.from({length:24},(_,i)=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const fromKey = s => new Date(s+'T12:00:00');
const shift = (d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const cap = str => str.charAt(0).toUpperCase()+str.slice(1);
const endTime = t => { const [h,m]=t.split(':').map(Number); const n=h*60+m+30;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'); };
const today = ()=>dateKey(new Date());
let selected = today(), filterBooked = false, editingId = null, storageAvailable = true;
let bookings = [];
try { const stored=JSON.parse(localStorage.getItem(KEY)||'[]'); if(Array.isArray(stored)) bookings=stored.filter(x=>x && typeof x.id==='string' && typeof x.name==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && TIMES.includes(x.time)); } catch { storageAvailable=false; }
function save(){
  try { localStorage.setItem(KEY,JSON.stringify(bookings)); } catch { storageAvailable=false; }
  if(!storageAvailable) { document.querySelector('footer').textContent='Atenção: armazenamento indisponível. Os dados ficam apenas nesta sessão.'; document.querySelector('footer').classList.add('storage-warning');}
}
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function findBooking(date,time,exclude=null){return bookings.find(b=>b.date===date&&b.time===time&&b.id!==exclude);}
function render(){
  const d=fromKey(selected), items=bookings.filter(b=>b.date===selected);
  $('bookedCount').textContent=items.length;
  $('freeCount').textContent=TIMES.length-items.length;
  $('progressBar').style.width=(items.length/TIMES.length*100)+'%';
  $('monthLabel').textContent=cap(d.toLocaleDateString('pt-BR',{month:'long'}));
  $('yearLabel').textContent=d.getFullYear();
  $('datePicker').value=selected;
  $('dayTitle').textContent=selected===today()?'Hoje, '+d.getDate()+' de '+d.toLocaleDateString('pt-BR',{month:'long'}):d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  $('daySubtitle').textContent=items.length===0?'Nenhum agendamento ainda':items.length+(items.length===1?' agendamento':' agendamentos')+' • '+(TIMES.length-items.length)+' horários livres';
  const monday=shift(d,-((d.getDay()+6)%7));
  $('week').replaceChildren();
  for(let i=0;i<7;i++){
    const x=shift(monday,i), key=dateKey(x);
    const b=element('button','day-button'+(key===selected?' selected':'')+(key===today()?' today':'')+(bookings.some(z=>z.date===key)?' has-booking':''));
    b.type='button';b.setAttribute('aria-label',x.toLocaleDateString('pt-BR',{dateStyle:'full'}));b.setAttribute('aria-pressed',String(key===selected));
    b.append(element('small','',x.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')),element('strong','',x.getDate()),element('span',''));
    b.addEventListener('click',()=>{selected=key;render();});$('week').append(b);
  }
  $('slots').replaceChildren();
  let prevPeriod='';
  for(const t of TIMES){
    const booking=findBooking(selected,t);
    if(filterBooked&&!booking)continue;
    const hour=Number(t.slice(0,2)),period=hour<12?'Manhã':hour<18?'Tarde':'Noite';
    if(period!==prevPeriod){$('slots').append(element('h3','period-label',period));prevPeriod=period;}
    const row=element('button','slot'+(booking?' booked':''));row.type='button';
    row.setAttribute('aria-label',booking?'Editar '+booking.name+' às '+t:'Agendar horário às '+t);
    const time=element('span','slot-time',t);time.append(element('small','',endTime(t)));
    const info=element('span','slot-info');info.append(element('strong','',booking?booking.name:'Horário livre'),element('small','',booking?'Agendado':'30 minutos disponíveis'));
    const action=element('span','slot-action',booking?'›':'+');action.setAttribute('aria-hidden','true');
    row.append(time,info,action);row.addEventListener('click',()=>openForm(t,booking));$('slots').append(row);
  }
  if(!$('slots').children.length){const empty=element('div','empty');empty.append(element('strong','','Dia sem agendamentos'),element('span','','Toque em Novo agendamento para reservar um horário.'));$('slots').append(empty);}
  $('filterButton').setAttribute('aria-pressed',String(filterBooked));
  $('filterButton').textContent=filterBooked?'Ver todos':'Ver agendados';
  if(!storageAvailable){document.querySelector('footer').textContent='Atenção: armazenamento indisponível. Dados mantidos apenas nesta sessão.';}
}
function refreshTimes(preferred){
  const date=$('bookingDate').value;const select=$('bookingTime');select.replaceChildren();
  for(const time of TIMES){if(!findBooking(date,time,editingId))select.append(new Option(time,time));}
  if(preferred&&Array.from(select.options).some(o=>o.value===preferred))select.value=preferred;
  const full=select.options.length===0;$('saveButton').disabled=full;
  $('formError').hidden=!full;$('formError').textContent=full?'Não há horários disponíveis nesta data.':'';
}
function openForm(time,booking){
  editingId=booking?.id??null;$('dialogTitle').textContent=booking?'Editar agendamento':'Novo agendamento';
  $('clientName').value=booking?.name??'';$('bookingDate').value=booking?.date??selected;
  $('saveButton').textContent=booking?'Salvar alterações':'Confirmar agendamento';
  $('deleteButton').hidden=!booking;refreshTimes(booking?.time??time);
  $('bookingDialog').showModal();
}
function showToast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$('toast').hidden=true,2600);}
$('bookingDate').addEventListener('change',()=>refreshTimes($('bookingTime').value));
$('bookingForm').addEventListener('submit',e=>{
  e.preventDefault();const name=$('clientName').value.trim(),date=$('bookingDate').value,time=$('bookingTime').value;
  if(!name || !date || !TIMES.includes(time)){ $('formError').textContent='Preencha o nome, a data e o horário.';$('formError').hidden=false;return; }
  if(findBooking(date,time,editingId)){ $('formError').textContent='Este horário já está reservado.';$('formError').hidden=false;return; }
  const id=editingId|| (crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random());
  bookings=bookings.filter(b=>b.id!==id);bookings.push({id,name,date,time});save();
  selected=date;$('bookingDialog').close();render();showToast(editingId?'Agendamento atualizado!':'Agendamento confirmado!');
});
$('deleteButton').addEventListener('click',()=>{
  const booking=bookings.find(b=>b.id===editingId);
  if(!booking||!confirm('Cancelar o agendamento de '+booking.name+'?'))return;
  bookings=bookings.filter(b=>b.id!==editingId);save();$('bookingDialog').close();render();showToast('Agendamento cancelado.');
});
$('closeDialog').addEventListener('click',()=>$('bookingDialog').close());
$('bookingDialog').addEventListener('click',e=>{if(e.target===$('bookingDialog'))$('bookingDialog').close();});
$('newButton').addEventListener('click',()=>openForm());
$('filterButton').addEventListener('click',()=>{filterBooked=!filterBooked;render();});
$('todayButton').addEventListener('click',()=>{selected=today();render();});
$('prevWeek').addEventListener('click',()=>{selected=dateKey(shift(fromKey(selected),-7));render();});
$('nextWeek').addEventListener('click',()=>{selected=dateKey(shift(fromKey(selected),7));render();});
$('datePicker').addEventListener('change',e=>{if(e.target.value){selected=e.target.value;render();}});
window.addEventListener('storage',e=>{if(e.key===KEY){try {const incoming=JSON.parse(e.newValue||'[]');if(Array.isArray(incoming)){bookings=incoming;render();}}catch{}}});
render();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
