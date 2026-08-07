document.addEventListener("DOMContentLoaded", () => {
  const namesInput = document.getElementById("namesInput");
  const winnerCountInput = document.getElementById("winnerCount");
  const spinDurationInput = document.getElementById("spinDuration");
  const updateBtn = document.getElementById("updateBtn");
  const spinBtn = document.getElementById("spinBtn");
  const nameCountSpan = document.getElementById("nameCount");
  const excelUpload = document.getElementById("excelUpload");

  const canvas = document.getElementById("wheel");
  const ctx = canvas.getContext("2d");

  const winnerModal = document.getElementById("winnerModal");
  const winnersList = document.getElementById("winnersList");
  const closeModalBtn = document.getElementById("closeModalBtn");

  const historyList = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const exportExcelBtn = document.getElementById("exportExcelBtn");

  let names = [];
  let currentRotation = 0;
  let isSpinning = false;

  const drumSound = new Audio("https://www.myinstants.com/media/sounds/drum-roll.mp3");
  drumSound.loop = true;
  const winSound = new Audio("https://www.myinstants.com/media/sounds/kids_cheering.mp3");

  const colors = [
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#84cc16",
    "#10b981",
    "#06b6d4",
    "#3b82f6",
    "#6366f1",
    "#8b5cf6",
    "#d946ef",
    "#f43f5e",
  ];

  function init() {
    const savedNames = localStorage.getItem("spinWheelNames");
    if (savedNames !== null) {
      namesInput.value = savedNames;
    } else {
      namesInput.value = "Hilkia Farrel Azaria";
    }
    updateNames();
    drawWheel();
    renderHistory();
  }

  function getSavedHistory() {
    try {
      const stored = localStorage.getItem("spinWheelHistory");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  function saveToHistory(winners) {
    let current = getSavedHistory();
    
    if (current.length > 0 && typeof current[0] === "string") {
      current = [{ drawNumber: 1, winners: current }];
    }

    const nextDrawNumber = current.length > 0 ? current[0].drawNumber + 1 : 1;
    
    const newHistory = [
      { drawNumber: nextDrawNumber, winners: winners },
      ...current
    ];
    
    localStorage.setItem("spinWheelHistory", JSON.stringify(newHistory));
    renderHistory();
  }

  function renderHistory() {
    let history = getSavedHistory();
    historyList.innerHTML = "";
    
    if (history.length === 0) {
      historyList.innerHTML = `<li class="empty-msg">Belum ada pemenang</li>`;
      return;
    }

    if (history.length > 0 && typeof history[0] === "string") {
      history = [{ drawNumber: 1, winners: history }];
    }

    let delayIndex = 0;
    
    history.forEach((draw) => {
      const titleLi = document.createElement("li");
      titleLi.className = "history-group-title";
      titleLi.textContent = `Hasil Undian Ke-${draw.drawNumber}`;
      historyList.appendChild(titleLi);
      
      draw.winners.forEach((name) => {
        const li = document.createElement("li");
        li.style.animationDelay = `${delayIndex * 0.05}s`;
        li.textContent = name;
        historyList.appendChild(li);
        delayIndex++;
      });
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem("spinWheelHistory");
    renderHistory();
  });

  exportExcelBtn.addEventListener("click", () => {
    let history = getSavedHistory();
    if (history.length === 0) {
      alert("Belum ada riwayat pemenang untuk diexport.");
      return;
    }

    if (history.length > 0 && typeof history[0] === "string") {
      history = [{ drawNumber: 1, winners: history }];
    }

    const exportData = [];
    history.forEach((draw) => {
      draw.winners.forEach((winner) => {
        exportData.push({
          "Undian Ke": draw.drawNumber,
          "Nama Pemenang": winner
        });
      });
    });

    try {
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Riwayat Pemenang");
      XLSX.writeFile(workbook, "Hasil_Undian_SpinWheel.xlsx");
    } catch (error) {
      console.error("Gagal melakukan export Excel:", error);
      alert("Terjadi kesalahan saat mengekspor ke Excel. Pastikan library XLSX berhasil dimuat.");
    }
  });

  function updateNames() {
    const rawText = namesInput.value;
    localStorage.setItem("spinWheelNames", rawText);
    names = rawText
      .split("\n")
      .map((n) => n.trim())
      .filter((n) => n.length > 0);

    nameCountSpan.textContent = `${names.length} nama terdaftar`;

    const maxWinners = Math.max(1, names.length);
    winnerCountInput.max = maxWinners;
    let currentWinners = parseInt(winnerCountInput.value);
    if (isNaN(currentWinners) || currentWinners < 1) currentWinners = 1;
    if (currentWinners > maxWinners) {
      winnerCountInput.value = maxWinners;
    }
  }

  function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (names.length === 0) {
      drawEmptyWheel();
      spinBtn.disabled = true;
      return;
    }

    spinBtn.disabled = false;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    const sliceAngle = (2 * Math.PI) / names.length;

    for (let i = 0; i < names.length; i++) {
      const startAngle = currentRotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px Outfit, sans-serif";

      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 4;

      const text =
        names[i].length > 15 ? names[i].substring(0, 15) + "..." : names[i];
      ctx.fillText(text, radius - 30, 8);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.15, 0, 2 * Math.PI);
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }

  function drawEmptyWheel() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "24px Outfit";
    ctx.fillText("Tambahkan nama", centerX, centerY);
  }

  function spin() {
    if (isSpinning || names.length === 0) return;

    isSpinning = true;
    spinBtn.disabled = true;
    updateBtn.disabled = true;

    drumSound.currentTime = 0;
    drumSound.play().catch(e => console.log("Audio diblokir oleh browser:", e));

    let numWinners = parseInt(winnerCountInput.value) || 1;
    if (numWinners < 1) numWinners = 1;
    if (numWinners > names.length) numWinners = names.length;

    const pointerAngle = -Math.PI / 2;
    const sliceAngle = (2 * Math.PI) / names.length;

    const fullRotations = Math.floor(Math.random() * 5) + 5;

    const primaryWinnerIndex = Math.floor(Math.random() * names.length);

    const targetOffset =
      pointerAngle - primaryWinnerIndex * sliceAngle - sliceAngle / 2;

    const finalRotation =
      currentRotation +
      fullRotations * 2 * Math.PI +
      ((targetOffset - currentRotation) % (2 * Math.PI)) +
      2 * Math.PI;

    let durationInSecs = parseInt(spinDurationInput.value);
    if (isNaN(durationInSecs) || durationInSecs < 1) durationInSecs = 1;
    if (durationInSecs > 60) durationInSecs = 60;
    
    const duration = durationInSecs * 1000;
    const startRotation = currentRotation;
    const startTime = performance.now();

    function animateSpin(currentTime) {
      const elapsed = currentTime - startTime;

      if (elapsed < duration) {
        const t = elapsed / duration;
        const easeOutCubic = 1 - Math.pow(1 - t, 3);

        currentRotation =
          startRotation + (finalRotation - startRotation) * easeOutCubic;
        drawWheel();
        requestAnimationFrame(animateSpin);
      } else {
        currentRotation = finalRotation % (2 * Math.PI);
        drawWheel();

        finishSpin(primaryWinnerIndex, numWinners);
      }
    }

    requestAnimationFrame(animateSpin);
  }

  function finishSpin(primaryIndex, count) {
    let winners = [];

    let availableIndices = Array.from({ length: names.length }, (_, i) => i);

    winners.push(names[primaryIndex]);
    availableIndices.splice(primaryIndex, 1);

    for (let i = 1; i < count; i++) {
      const randIdx = Math.floor(Math.random() * availableIndices.length);
      const actualIndex = availableIndices[randIdx];
      winners.push(names[actualIndex]);
      availableIndices.splice(randIdx, 1);
    }

    drumSound.pause();
    winSound.currentTime = 0;
    winSound.play().catch(e => console.log("Audio diblokir oleh browser:", e));

    showWinners(winners);
    saveToHistory(winners);

    names = availableIndices.map((idx) => names[idx]);
    namesInput.value = names.join("\n");
    updateNames();

    drawWheel();

    isSpinning = false;
    spinBtn.disabled = names.length === 0;
    updateBtn.disabled = false;
  }

  function showWinners(winners) {
    winnersList.innerHTML = "";

    winners.forEach((winner, index) => {
      const li = document.createElement("li");
      li.style.animationDelay = `${index * 0.1}s`;
      li.innerHTML = `<div class="rank">${index + 1}</div> <span>${winner}</span>`;
      winnersList.appendChild(li);
    });

    winnerModal.classList.remove("hidden");

    fireConfetti();
  }

  function fireConfetti() {
    const duration = 3000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors,
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors,
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  }

  updateBtn.addEventListener("click", () => {
    if (isSpinning) return;
    updateNames();
    drawWheel();
  });

  if (excelUpload) {
    excelUpload.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        const newNames = json.map((row) => {
          const getVal = (keyArr) => {
            for (let k in row) {
              if (keyArr.includes(k.toLowerCase().trim())) {
                return row[k];
              }
            }
            return "";
          };

          const nama = getVal(["nama", "name", "n"]);
          const unit = getVal(["unit kerja", "unit", "cabang", "unit_kerja"]);

          if (nama && unit) {
            return `${nama} - ${unit}`;
          } else if (nama) {
            return nama;
          }
          return null;
        }).filter((n) => n !== null);

        if (newNames.length > 0) {
          namesInput.value = newNames.join("\n");
          updateNames();
          drawWheel();
          alert(`Berhasil memuat ${newNames.length} nama dari Excel.`);
        } else {
          let keysFound = json.length > 0 ? Object.keys(json[0]).join(", ") : "Kosong";
          alert(
            `Format Excel tidak dikenali. Pastikan ada kolom "Nama". Kolom yang terdeteksi: ${keysFound}`
          );
        }
        excelUpload.value = "";
      };
      reader.readAsArrayBuffer(file);
    });
  }

  namesInput.addEventListener("input", () => {
    if (isSpinning) return;
    updateNames();
    drawWheel();
  });

  spinBtn.addEventListener("click", spin);

  closeModalBtn.addEventListener("click", () => {
    winnerModal.classList.add("hidden");
  });

  init();
});
