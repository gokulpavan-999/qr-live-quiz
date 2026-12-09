const $=id=>document.getElementById(id);let currentState=null,editingId=null;
async function api(url,method="GET",body){const r=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error(d.error||"Request failed");return d}
function msg(t,bad=false){$("msg").textContent=t;$("msg").className="notice "+(bad?"error":"success");}
async function loadQR(){const d=await (await fetch("/api/qr")).json();$("qr").src=d.dataUrl;$("joinUrl").textContent=d.url}
function render(s){currentState=s;$("participants").textContent=`${s.participants}/${s.maxParticipants}`;$("questionCount").textContent=s.questionCount;$("status").textContent=s.status==="registration"?"Registration open":s.status==="live"?(s.currentQuestion<0?"Quiz started – waiting for first question":`Live – question ${s.currentQuestion+1}`):"Quiz finished";
$("title").value=s.quizTitle;$("questions").innerHTML=s.questionCount?s.questions.map((q,i)=>`<div class="option">${q.image?`<img class="question-bank-thumb" src="${q.image}" alt="Question image">`:""}<strong>Q${i+1}. ${esc(q.text)}</strong><div class="muted">${q.options.map((o,j)=>`${String.fromCharCode(65+j)}. ${esc(o)}${j===q.correctIndex?" ✓":""}`).join(" · ")}</div><div class="row" style="margin-top:8px"><button class="button button-outline" data-edit="${q.id}" ${s.status!=="registration"?"disabled":""}>Edit</button><button class="button button-danger" data-delete="${q.id}" ${s.status!=="registration"?"disabled":""}>Delete</button></div></div>`).join(""): "No questions yet.";
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>beginEdit(b.dataset.edit));
 document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm("Delete this question?"))return;try{await api("/api/admin/questions/"+b.dataset.delete,"DELETE");msg("Question deleted.")}catch(e){msg(e.message,true)}});
$("start").disabled=s.status!=="registration"||!s.questionCount;$("next").disabled=s.status!=="live";
$("leaderboard").innerHTML=s.leaderboard.length?`<table><tr><th>#</th><th>User Name</th><th>City</th><th>Score</th><th>Correct</th></tr>${s.leaderboard.map((p,i)=>`<tr><td class="rank">${i+1}</td><td>${esc(p.name)}</td><td>${esc(p.city||"—")}</td><td>${p.score}</td><td>${p.correct}</td></tr>`).join("")}</table>`:"No participants yet.";
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function init(){try{$("app").classList.remove("hidden");await loadQR();const s=await api("/api/state");s.questions=await api("/api/admin/questions");render(s);}catch(e){msg(e.message,true)}}
init();
$("saveSettings").onclick=async()=>{try{await api("/api/admin/settings","POST",{title:$("title").value,duration:Number($("duration").value)});msg("Settings saved.");}catch(e){msg(e.message,true)}};
let questionImageData=null;
let removeExistingQuestionImage=false;
function showQuestionImage(src){
  const wrap=$("questionImagePreviewWrap");
  if(src){$("questionImagePreview").src=src;wrap.classList.remove("hidden");}
  else{$("questionImagePreview").removeAttribute("src");wrap.classList.add("hidden");}
}
$("questionImageInput").onchange=()=>{
  const file=$("questionImageInput").files[0];
  if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)){msg("Choose a PNG, JPG or WEBP image.",true);$("questionImageInput").value="";return;}
  if(file.size>1.5*1024*1024){msg("Image must be smaller than 1.5 MB.",true);$("questionImageInput").value="";return;}
  const reader=new FileReader();
  reader.onload=()=>{questionImageData=reader.result;removeExistingQuestionImage=false;showQuestionImage(questionImageData);};
  reader.onerror=()=>msg("Could not read the selected image.",true);
  reader.readAsDataURL(file);
};
$("removeQuestionImage").onclick=()=>{
  questionImageData=null;
  removeExistingQuestionImage=true;
  $("questionImageInput").value="";
  showQuestionImage(null);
};
function clearQuestionForm(){
  editingId=null;questionImageData=null;removeExistingQuestionImage=false;
  ["qText","o0","o1","o2","o3","questionImageInput"].forEach(id=>$(id).value="");
  $("correct").value="0";showQuestionImage(null);
  $("addQuestion").textContent="Add question";$("cancelEdit").classList.add("hidden");$("editHint").textContent="";
}
function beginEdit(id){
  const q=currentState.questions.find(x=>x.id===id);if(!q)return;
  editingId=id;questionImageData=null;removeExistingQuestionImage=false;
  $("questionImageInput").value="";
  $("qText").value=q.text;q.options.forEach((o,i)=>$("o"+i).value=o);
  $("correct").value=String(q.correctIndex);showQuestionImage(q.image||null);
  $("addQuestion").textContent="Save changes";$("cancelEdit").classList.remove("hidden");
  $("editHint").textContent="Editing selected question. Existing image is kept unless you replace or remove it.";
  window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});
}
$("cancelEdit").onclick=clearQuestionForm;
$("addQuestion").onclick=async()=>{
  const wasEditing=!!editingId;const editId=editingId;
  const body={text:$("qText").value,options:[0,1,2,3].map(i=>$("o"+i).value),correctIndex:Number($("correct").value)};
  if(questionImageData)body.image=questionImageData;
  else if(wasEditing&&removeExistingQuestionImage)body.image=null;
  try{
    if(wasEditing)await api("/api/admin/questions/"+editId,"PUT",body);
    else await api("/api/admin/questions","POST",body);
    clearQuestionForm();msg(wasEditing?"Question updated.":"Question added.");
  }catch(e){msg(e.message,true)}
};
$("start").onclick=async()=>{if(!confirm("Start quiz and close registration?"))return;try{await api("/api/admin/start","POST",{});msg("Quiz started. Question 1 is now live.");}catch(e){msg(e.message,true)}};
$("next").onclick=async()=>{if(!confirm("Publish the next question (or finish if all questions are done)?"))return;try{await api("/api/admin/next","POST",{});msg("Quiz updated.");}catch(e){msg(e.message,true)}};
$("reset").onclick=async()=>{if(!confirm("Reset the entire quiz and clear all participants and questions?"))return;try{await api("/api/admin/reset","POST",{});msg("Quiz reset.");}catch(e){msg(e.message,true)}};
$("copyUrl").onclick=()=>navigator.clipboard.writeText($("joinUrl").textContent).then(()=>msg("Join link copied."));
const socket=io();socket.on("state",async s=>{if(!$("app").classList.contains("hidden")){try{s.questions=await api("/api/admin/questions");render(s);}catch(e){msg(e.message,true)}}});
const logoutButton=document.getElementById("logout");
if(logoutButton)logoutButton.onclick=async()=>{try{await api("/api/admin/logout","POST",{});location.href="/";}catch(e){msg(e.message,true)}};
