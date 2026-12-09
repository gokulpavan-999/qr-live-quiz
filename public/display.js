const $ = id => document.getElementById(id);
const socket = io();
let timerHandle = null;
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
}
function render(state) {
  $("title").textContent = state.quizTitle || "Live Sai Quiz";
  const q = state.question;
  clearInterval(timerHandle);
  if (state.status === "finished") {
    $("questionStatus").textContent = "Quiz finished";
    $("currentQuestion").textContent = "Quiz completed!";
    $("displayQuestionImage").removeAttribute("src"); $("displayQuestionImage").classList.add("hidden");
    $("currentOptions").innerHTML = ""; $("correctAnswer").classList.add("hidden"); $("questionTimer").textContent = "";
  } else if (!q) {
    $("questionStatus").textContent = state.status === "registration" ? "Registration open" : "Waiting";
    $("currentQuestion").textContent = "Waiting for the admin to publish the first question…";
    $("displayQuestionImage").removeAttribute("src"); $("displayQuestionImage").classList.add("hidden");
    $("currentOptions").innerHTML = ""; $("correctAnswer").classList.add("hidden"); $("questionTimer").textContent = "";
  } else {
    $("questionStatus").textContent = `Question ${state.currentQuestion + 1}`;
    $("currentQuestion").textContent = q.text;
    if(q.image){$("displayQuestionImage").src=q.image;$("displayQuestionImage").classList.remove("hidden");}
    else{$("displayQuestionImage").removeAttribute("src");$("displayQuestionImage").classList.add("hidden");}
    $("currentOptions").innerHTML = q.options.map((option, i) => `<div class="option ${q.timerExpired && i === q.correctIndex ? "correct" : ""}">${String.fromCharCode(65+i)}. ${esc(option)}</div>`).join("");
    if (q.timerExpired && Number.isInteger(q.correctIndex)) {
      $("correctAnswer").textContent = `Correct answer: ${String.fromCharCode(65+q.correctIndex)}. ${q.options[q.correctIndex]}`;
      $("correctAnswer").classList.remove("hidden"); $("questionTimer").textContent = "Time is up";
    } else {
      $("correctAnswer").classList.add("hidden");
      const tick = () => { const left = Math.max(0, Math.ceil((q.startedAt + q.duration*1000 - Date.now())/1000)); $("questionTimer").textContent = `Time remaining: ${left}s`; if (left === 0) $("questionTimer").textContent = "Time is up — revealing answer…"; };
      tick(); timerHandle = setInterval(tick, 250);
    }
  }
  const rows = state.leaderboard || [];
  $("leaderboard").innerHTML = rows.length ? `<table><thead><tr><th>Rank</th><th>User Name</th><th>City</th><th>Points</th></tr></thead><tbody>${rows.slice(0,20).map((person,index)=>`<tr><td class="rank">${["🥇","🥈","🥉"][index] || index+1}</td><td>${esc(person.name)}</td><td>${esc(person.city || "—")}</td><td><strong>${Number(person.score)||0}</strong></td></tr>`).join("")}</tbody></table>` : "Participants will appear here after joining.";
  if (state.status === "finished") {
    $("winner").classList.remove("hidden");
    $("winnerList").innerHTML = rows.length ? rows.slice(0,3).map((person,index)=>`<div class="winner-item"><h2>${["🥇 1st Place","🥈 2nd Place","🥉 3rd Place"][index]}</h2><p><strong>${esc(person.name)}</strong> — ${esc(person.city || "—")}</p><p>${Number(person.score)||0} points</p></div>`).join("") : "<p>No participants joined this quiz.</p>";
  } else { $("winner").classList.add("hidden"); $("winnerList").innerHTML = ""; }
}
socket.on("state", render);
fetch("/api/state").then(response=>response.json()).then(render).catch(()=>{$("leaderboard").textContent="Unable to connect to the quiz server.";});
