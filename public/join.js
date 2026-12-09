const $=id=>document.getElementById(id);
let participant=null,selected=null,question=null,submitted=false,timerHandle=null;
let submittedCorrect=null;
const socket=io();

async function getState(){
  const s=await (await fetch("/api/state")).json();
  $("title").textContent=s.quizTitle;
  return s;
}
function setAnswerControlsDisabled(disabled){
  document.querySelectorAll('input[name="answer"]').forEach(el=>el.disabled=disabled);
  $("submit").disabled=disabled||selected===null||submitted;
}
function paintAnswerFeedback(){
  document.querySelectorAll("#options .option").forEach((el,i)=>{
    el.classList.remove("wrong","correct");
    if(submitted&&selected===i){
      el.classList.add(submittedCorrect===false?"wrong":"correct");
    }
    if(question&&question.timerExpired&&Number.isInteger(question.correctIndex)&&i===question.correctIndex){
      el.classList.remove("wrong");
      el.classList.add("correct");
    }
  });
}
function showQuestionImage(src){
  const img=$("questionImage");
  if(src){img.src=src;img.classList.remove("hidden");}
  else{img.removeAttribute("src");img.classList.add("hidden");}
}
$("joinBtn").onclick=async()=>{
  try{
    const r=await fetch("/api/join",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:$("name").value,city:$("city").value})});
    const d=await r.json();if(!r.ok)throw Error(d.error);
    participant=d;$("joinCard").classList.add("hidden");$("quizCard").classList.remove("hidden");
    $("participantName").textContent=d.name+(d.duplicate?" (already registered)":"");
    socket.emit("identify",d.id);renderState(await getState());
  }catch(e){$("joinMsg").textContent=e.message;$("joinMsg").className="notice error";}
};
function renderState(s){
  if($("title"))$("title").textContent=s.quizTitle;
  if(!participant)return;
  if(s.status==="finished"){
    $("question").textContent="Quiz finished! Check the main display for winners.";
    $("options").innerHTML="";showQuestionImage(null);$("submit").disabled=true;clearInterval(timerHandle);return;
  }
  if(s.status==="registration"){
    $("question").textContent="You have joined! Waiting for the admin to start the quiz…";
    $("options").innerHTML="";showQuestionImage(null);$("submit").disabled=true;return;
  }
  if(!s.question){
    $("question").textContent="Quiz started. Waiting for the first question…";
    $("options").innerHTML="";showQuestionImage(null);$("submit").disabled=true;return;
  }

  const isNewQuestion=question?.id!==s.question.id;
  if(isNewQuestion){
    question=s.question;selected=null;submitted=false;submittedCorrect=null;
    $("answerMsg").className="notice hidden";
    $("question").textContent=question.text;
    $("options").innerHTML=question.options.map((o,i)=>
      `<div class="option" data-i="${i}"><label><input style="width:auto;margin:0 8px 0 0" type="radio" name="answer" value="${i}">${String.fromCharCode(65+i)}. ${esc(o)}</label></div>`
    ).join("");
    document.querySelectorAll('input[name="answer"]').forEach(el=>el.onchange=()=>{
      if(submitted)return;
      selected=Number(el.value);
      $("submit").disabled=selected===null||question.timerExpired;
    });
  }else{
    // Keep the user's selection/submission, but accept updated timerExpired/correctIndex.
    question=s.question;
  }

  showQuestionImage(question.image||null);
  if(question.timerExpired){
    clearInterval(timerHandle);
    setAnswerControlsDisabled(true);
    $("timer").textContent="Time is up";
  }else if(!submitted){
    startTimer();
  }
  paintAnswerFeedback();
}
function startTimer(){
  clearInterval(timerHandle);
  const tick=()=>{
    const left=Math.max(0,Math.ceil((question.startedAt+question.duration*1000-Date.now())/1000));
    $("timer").textContent=left>0?`Time: ${left}s`:"Time is up";
    if(left===0)setAnswerControlsDisabled(true);
  };
  tick();timerHandle=setInterval(tick,250);
}
function esc(s){
  return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
$("submit").onclick=async()=>{
  if(selected===null||submitted)return;
  submitted=true;setAnswerControlsDisabled(true);
  try{
    const r=await fetch("/api/answer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({participantId:participant.id,choice:selected})});
    const d=await r.json();if(!r.ok)throw Error(d.error);
    submittedCorrect=!!d.correct;
    $("answerMsg").textContent=`Answer submitted. ${d.correct?"Correct!":"That answer is incorrect."} ${d.points} points earned.`;
    $("answerMsg").className="notice "+(d.correct?"success":"error");
    paintAnswerFeedback();
  }catch(e){
    submitted=false;setAnswerControlsDisabled(false);
    $("answerMsg").textContent=e.message;$("answerMsg").className="notice error";
  }
};
socket.on("state",renderState);
getState().then(renderState).catch(()=>{});
