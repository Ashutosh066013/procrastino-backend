const { ipcRenderer } = require("electron");
let tasks = [];
let maxHours = Number(localStorage.getItem("maxHours")) || 8;

// ⏱ Convert HH:MM → minutes
function toMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

//Helper Function
function showError(msg) {
  const errorBox = document.getElementById("errorBox");
  errorBox.innerText = msg;

  setTimeout(() => {
    errorBox.innerText = "";
  }, 3000);
}

// Overlapping Tasks
function isOverlapping(newStart, newEnd) {
  return tasks.some(task => {
    const existingStart = toMinutes(task.startTime);
    const existingEnd = toMinutes(task.endTime);

    return newStart < existingEnd && newEnd > existingStart;
  });
}

// 📊 Calculate total duration
function getTotalMinutes() {
  return tasks.reduce((sum, t) => {
    return sum + (toMinutes(t.endTime) - toMinutes(t.startTime));
  }, 0);
}

// ⚙️ Set max hours
function setMaxHours() {
  maxHours = Number(document.getElementById("maxHours").value);
  localStorage.setItem("maxHours", maxHours);
  alert("Max working hours set!");
}

// Overload Detect

//Missed Task
function updateMissedTasks() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  tasks.forEach(task => {
    const end = toMinutes(task.endTime);

    if (!task.completed && currentMinutes > end) {
      task.missed = true;
    }
  });

  
}

// ➕ Add Task
function addTask() {
  const taskInput = document.getElementById("taskInput");
  const startInput = document.getElementById("startTime");
  const endInput = document.getElementById("endTime");

  const text = taskInput.value;
  const startTime = startInput.value;
  const endTime = endInput.value;

  if (!text || !startTime || !endTime) {
    showError("Fill all fields");
    taskInput.focus();
    return;
  }

  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);
  const duration = endMin - startMin;

  if (duration <= 0) {
    showError("End time must be after start time");
    endInput.focus();
    return;
  }

  // 🚫 Overlap check
  if (isOverlapping(startMin, endMin)) {
    showError("❌ Task overlaps with another task");
    taskInput.focus();
    return;
  }

  const totalMinutes = getTotalMinutes() + duration;

  if (totalMinutes > 1440) {
    showError("❌ Total exceeds 24 hours");
    return;
  }

  if (totalMinutes > maxHours * 60) {
    showError("❌ Exceeds max working hours");
    return;
  }

  const newTask = {
  userId: localStorage.getItem("userId"), // temporary
  text,
  startTime,
  endTime,
  date: new Date().toISOString().split("T")[0],
  completed: false,
  missed: false,
  notified: false,
  isRecurring: true
};

fetch("http://localhost:5000/tasks", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify(newTask)
})
.then(res => res.json())
.then(data => {
  tasks.push(data);
  renderTasks();
  renderReport(currentReportType);
});

  

  taskInput.value = "";
  startInput.value = "";
  endInput.value = "";

  taskInput.focus();
}

// 🎨 Render
function renderTasks() {

  const list = document.getElementById("taskList");

  list.innerHTML = "";

  // newest dates first
  const groupedTasks = {};

  const sortedTasks = [...tasks].sort((a, b) =>
    new Date(b.date) - new Date(a.date)
  );

  sortedTasks.forEach(task => {

    if (!groupedTasks[task.date]) {
      groupedTasks[task.date] = [];
    }

    groupedTasks[task.date].push(task);
  });

  Object.keys(groupedTasks).forEach(date => {

    // 📅 Date heading
    const heading = document.createElement("h2");

    heading.innerText = `📅 ${date}`;

    heading.style.marginTop = "25px";
    heading.style.color = "#00fff5";

    list.appendChild(heading);

    groupedTasks[date].forEach((task, index) => {

      const div = document.createElement("div");

      div.className = "task fade-in";

      if (task.completed) {
        div.classList.add("completed");
      }

      // title
      const title = document.createElement("b");
      title.innerText = task.text;

      // time
      const time = document.createElement("div");
      time.innerText =
        `⏰ ${task.startTime} - ${task.endTime}`;

      // status
      const status = document.createElement("div");

      if (task.completed) {
        status.innerText = "✅ Completed";
      }
      else if (task.missed) {
        status.innerText = "❌ Missed";
      }
      else {
        status.innerText = "🕒 Pending";
      }

      // done button
      const doneBtn = document.createElement("button");

      doneBtn.innerText = "Done";

      doneBtn.onclick = async () => {

        task.completed = true;
        task.missed = false;

        await fetch(`http://localhost:5000/tasks/${task._id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(task)
        });

        renderTasks();
        renderReport(currentReportType);
      };

      // delete button
      const deleteBtn = document.createElement("button");

      deleteBtn.innerText = "Delete";

      deleteBtn.onclick = async () => {

        await fetch(`http://localhost:5000/tasks/${task._id}`, {
          method: "DELETE"
        });

        tasks = tasks.filter(t => t._id !== task._id);

        renderTasks();
        renderReport(currentReportType);
      };

      div.appendChild(title);
      div.appendChild(document.createElement("br"));
      div.appendChild(time);
      div.appendChild(status);
      div.appendChild(doneBtn);
      div.appendChild(deleteBtn);

      list.appendChild(div);
    });
  });

  updateProgress();
}

function calculateStreak() {

  const completedDates = [
    ...new Set(
      tasks
        .filter(t => t.completed)
        .map(t => t.date)
    )
  ];

  completedDates.sort((a, b) =>
    new Date(b) - new Date(a)
  );

  let streak = 0;

  let currentDate = new Date();

  while (true) {

    const dateString =
      currentDate.toISOString().split("T")[0];

    if (completedDates.includes(dateString)) {

      streak++;

      currentDate.setDate(
        currentDate.getDate() - 1
      );

    } else {
      break;
    }
  }

  document.getElementById("streakDisplay").innerText =
    `🔥 ${streak} Day Streak`;
}

function generateAIInsight(filteredTasks) {

  let insight = "";

  const missedEvening = filteredTasks.filter(task => {

    const startHour =
      Number(task.startTime.split(":")[0]);

    return task.missed && startHour >= 18;
  }).length;

  const completedMorning = filteredTasks.filter(task => {

    const startHour =
      Number(task.startTime.split(":")[0]);

    return task.completed && startHour < 12;
  }).length;

  if (missedEvening >= 3) {

    insight =
      "🤖 You tend to miss evening tasks frequently.";

  }
  else if (completedMorning >= 3) {

    insight =
      "🤖 Your morning productivity is very strong.";

  }
  else if (
    filteredTasks.filter(t => t.missed).length >
    filteredTasks.filter(t => t.completed).length
  ) {

    insight =
      "🤖 Your workload may currently be too high.";

  }
  else {

    insight =
      "🤖 Productivity patterns look balanced.";
  }

  document.getElementById("aiInsight").innerText =
    insight;
}

//Render Report
let chart;

let currentReportType = "daily";

function renderReport(type = "daily") {

  console.log(
    "REPORT RUNNING"
  );

  currentReportType = type;

  const today = new Date();

  let filteredTasks = [];

  if (type === "daily") {

    const currentDate = today.toISOString().split("T")[0];

    filteredTasks = tasks.filter(t => t.date === currentDate);

  } else if (type === "weekly") {

    filteredTasks = tasks.filter(task => {

      const taskDate = new Date(task.date);

      const diffTime = today - taskDate;
      const diffDays = diffTime / (1000 * 60 * 60 * 24);

      return diffDays <= 7;
    });

  } else if (type === "monthly") {

    filteredTasks = tasks.filter(task => {

      const taskDate = new Date(task.date);

      return (
        taskDate.getMonth() === today.getMonth() &&
        taskDate.getFullYear() === today.getFullYear()
      );
    });
  }

  const completed = filteredTasks.filter(t => t.completed).length;

  const missed = filteredTasks.filter(t =>
    !t.completed && t.missed
  ).length;

  const pending = filteredTasks.filter(t =>
    !t.completed && !t.missed
  ).length;

  document.getElementById("completedCount").innerText = completed;
  document.getElementById("missedCount").innerText = missed;
  document.getElementById("pendingCount").innerText = pending;

  const total = filteredTasks.length || 1;

  const productivity = Math.round((completed / total) * 100);

  document.getElementById("productivityScore").innerText =
    `🎯 Productivity Score: ${productivity}%`;

  calculateStreak();

  // Additional analytics
  const totalHours = filteredTasks.reduce((sum, task) => {

    const start = toMinutes(task.startTime);
    const end = toMinutes(task.endTime);

    return sum + ((end - start) / 60);

  }, 0);

  document.getElementById("totalHours").innerText =
    `⏳ Total Planned Hours: ${totalHours.toFixed(1)} hrs`;

  let suggestion = "";

  if (productivity >= 80) {
    suggestion = "🔥 Excellent productivity this period";
  }
  else if (productivity >= 50) {
    suggestion = "✅ Decent progress, keep improving";
  }
  else {
    suggestion = "⚠ Try reducing distractions and workload";
  }

  document.getElementById("reportSuggestion").innerText = suggestion;

  generateAIInsight(filteredTasks);

    const canvas =
      document.getElementById(
        "reportChart"
      );

    if (!canvas) return;

    const ctx =
      canvas.getContext("2d");

    if (!ctx) return;

      if (chart) chart.destroy();

      chart = new Chart(ctx, {
        type: "doughnut",

    data: {
      labels: ["Completed", "Missed", "Pending"],

      datasets: [{
        data: [completed, missed, pending],

        backgroundColor: [
          "#00c896",
          "#ff4d6d",
          "#ffb703"
        ],

        borderWidth: 2
      }]
    },

    options: {
      responsive: true,
      cutout: "65%",

      plugins: {
        legend: {
          labels: {
            color: "white",
            font: {
              size: 14
            }
          }
        }
      }
    }
  });
}

// 📊 Progress
function updateProgress() {
  const completed = tasks.filter(t => t.completed).length;
  const total = tasks.length || 1;

  const percent = Math.round((completed / total) * 100);
  document.getElementById("progress").innerText =
    "Progress: " + percent + "%";
}

// 🔔 Reminder (based on start time)
setInterval(() => {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  tasks.forEach(task => {
    const start = toMinutes(task.startTime);
    const end = toMinutes(task.endTime);

    // 🔔 START NOTIFICATION
    if (
    currentMinutes >= start &&
    currentMinutes < start + 1 &&
    !task.notified &&
    !task.completed
    )

    {
      ipcRenderer.send("notify", task.text);        // system notification
      ipcRenderer.send("notify-window", task.text); // popup window

      task.notified = true;
     
      fetch(`http://localhost:5000/tasks/${task._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(task)
      });
    }

    // ❗ MISSED TASK (PUT IT HERE 👇)
    // ❗ MISSED TASK + CLOUD SYNC
if (!task.completed && !task.missed && currentMinutes > end) {

  task.missed = true;

  // sync to MongoDB
  fetch(`http://localhost:5000/tasks/${task._id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  });

}

  });

  
  renderReport(currentReportType);

}, 60000); //check every 10 sec

//Show Page Logic
function showPage(pageId, btn) {
  // hide all pages
  document.querySelectorAll(".page").forEach(p => {
    p.style.display = "none";
  });

  // show selected page
  const page = document.getElementById(pageId);
  if (page) page.style.display = "block";

  // active button highlight
  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.remove("active");
  });

  if (btn) btn.classList.add("active");

  // 🔥 IMPORTANT: render report when opened
  if (pageId === "report") {
    renderReport(currentReportType);
  }
}

function toggleSidebar() {
  const sidebar = document.querySelector(".sidebar");

  sidebar.classList.toggle("collapsed");
}

//theme function or logic
function toggleTheme() {
  document.body.classList.toggle("light");

  const isLight = document.body.classList.contains("light");
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

updateMissedTasks();
renderTasks();
renderReport(currentReportType);

window.addTask = addTask;
const savedTheme = localStorage.getItem("theme");

if (savedTheme === "light") {
  document.body.classList.add("light");
}

async function register() {

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const res = await fetch("http://localhost:5000/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  alert(data.success ? "Registered!" : data.error);
}

async function login() {

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const res = await fetch("http://localhost:5000/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (data.success) {

    localStorage.setItem("userId", data.userId);

    document.getElementById("authPage").style.display = "none";
    document.getElementById("mainApp").style.display = "flex";

    loadTasks();

  } else {
    alert(data.error);
  }
}

async function deleteAccount() {

  const confirmDelete = confirm(
    "Are you sure you want to delete account?"
  );

  if (!confirmDelete) return;

  const userId = localStorage.getItem("userId");

  await fetch(`http://localhost:5000/delete-account/${userId}`, {
    method: "DELETE"
  });

  // logout
  localStorage.clear();

  alert("Account deleted");

  location.reload();
}

function checkLogin() {

  const userId = localStorage.getItem("userId");

  if (userId) {

    // hide login
    document.getElementById("authPage").style.display = "none";

    // show app
    document.getElementById("mainApp").style.display = "flex";

    // load tasks
    loadTasks();

  } else {

    document.getElementById("authPage").style.display = "block";

    document.getElementById("mainApp").style.display = "none";
  }
}

function logout() {

  localStorage.removeItem("userId");

  location.reload();
}
async function syncTasks() {

  const userId = localStorage.getItem("userId");

  if (!userId) return;

  const res = await fetch(
    `http://localhost:5000/tasks/${userId}`
  );

  const data = await res.json();

  // update local tasks
  const oldTasks =
    JSON.stringify(tasks);

  const newTasks =
    JSON.stringify(data);

  if (oldTasks !== newTasks) {

    tasks = data;

    renderTasks();

    renderReport(
      currentReportType
    );
  }

}
setInterval(() => {

  // sync only if logged in
  if (localStorage.getItem("userId")) {
    syncTasks();
  }

}, 5000);

async function loadTasks() {
  const userId = localStorage.getItem("userId");

  const res = await fetch(`http://localhost:5000/tasks/${userId}`);
    
  const data = await res.json();

    tasks = data;
    renderTasks();
    renderReport(currentReportType);
}

async function createRecurringTasks() {

  const today = new Date().toISOString().split("T")[0];

  for (const task of tasks) {

    if (!task.isRecurring) continue;

    // already exists today?
    const exists = tasks.some(t =>
      t.text === task.text &&
      t.date === today
    );

    if (!exists) {

      const newTask = {
        userId: task.userId,

        text: task.text,
        startTime: task.startTime,
        endTime: task.endTime,

        date: today,

        completed: false,
        missed: false,
        notified: false,

        isRecurring: true
      };

      await fetch("http://localhost:5000/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newTask)
      });
    }
  }

  syncTasks();
}

checkLogin();
createRecurringTasks();

setInterval(() => {

  const now =
    new Date();

  const hours =
    now.getHours();

  const minutes =
    now.getMinutes();

  // run at 12:00 AM
  if (
    hours === 0 &&
    minutes === 0
  ) {

    createRecurringTasks();
  }

}, 60000);