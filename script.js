const pages = [...document.querySelectorAll(".page")];
const progressBar = document.getElementById("progressBar");
const musicButton = document.getElementById("musicButton");
const toast = document.getElementById("toast");
const eventDate = new Date("2026-12-26T00:00:00");

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.next)?.scrollIntoView({ behavior: "smooth" });
  });
});

function updateProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
  progressBar.style.width = `${Math.min(progress, 100)}%`;
}

window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();

function updateCountdown() {
  let distance = Math.max(0, eventDate.getTime() - Date.now());
  const days = Math.floor(distance / 86400000);
  distance %= 86400000;
  const hours = Math.floor(distance / 3600000);
  distance %= 3600000;
  const minutes = Math.floor(distance / 60000);
  const seconds = Math.floor((distance % 60000) / 1000);
  document.getElementById("days").textContent = String(days).padStart(3, "0");
  document.getElementById("hours").textContent = String(hours).padStart(2, "0");
  document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
  document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

let audioContext;
let musicTimer;
let musicPlaying = false;
let masterGain;
let musicUnavailable = false;

const melody = [
  [392, .48], [440, .48], [523.25, .78], [493.88, .45], [440, .68],
  [392, .48], [349.23, .48], [392, .8], [440, .48], [523.25, .72],
  [587.33, .48], [523.25, .48], [440, .78], [392, .48], [349.23, .95],
  [392, .48], [440, .48], [493.88, .78], [440, .48], [392, .9]
];

function playMelody() {
  if (!audioContext || !musicPlaying) return;
  const start = audioContext.currentTime + .08;
  let offset = 0;

  melody.forEach(([frequency, length]) => {
    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    noteGain.gain.setValueAtTime(.0001, start + offset);
    noteGain.gain.exponentialRampToValueAtTime(.045, start + offset + .07);
    noteGain.gain.exponentialRampToValueAtTime(.0001, start + offset + length);
    oscillator.connect(noteGain);
    noteGain.connect(masterGain);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + length + .04);

    const harmony = audioContext.createOscillator();
    const harmonyGain = audioContext.createGain();
    harmony.type = "sine";
    harmony.frequency.value = frequency / 2;
    harmonyGain.gain.setValueAtTime(.0001, start + offset);
    harmonyGain.gain.exponentialRampToValueAtTime(.012, start + offset + .12);
    harmonyGain.gain.exponentialRampToValueAtTime(.0001, start + offset + length);
    harmony.connect(harmonyGain);
    harmonyGain.connect(masterGain);
    harmony.start(start + offset);
    harmony.stop(start + offset + length + .04);

    offset += length + .12;
  });

  musicTimer = window.setTimeout(playMelody, (offset + .3) * 1000);
}

function updateMusicButton() {
  musicButton.classList.toggle("playing", musicPlaying);
  musicButton.setAttribute("aria-pressed", String(musicPlaying));
  musicButton.setAttribute("aria-label", musicPlaying ? "Pausar música" : "Escuchar melodía de cuna");
  musicButton.querySelector(".music-label").textContent = musicPlaying ? "Pausar melodía" : "Toca para escuchar";
}

async function startMusic() {
  if (musicPlaying || musicUnavailable) return;
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      musicUnavailable = true;
      musicButton.querySelector(".music-label").textContent = "Música no disponible";
      return;
    }
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.gain.value = .0001;
    masterGain.connect(audioContext.destination);
  }

  try {
    await audioContext.resume();
  } catch {
    updateMusicButton();
    return;
  }

  if (audioContext.state !== "running") {
    updateMusicButton();
    return;
  }
  musicPlaying = true;
  masterGain.gain.setTargetAtTime(.3, audioContext.currentTime, .18);
  updateMusicButton();
  playMelody();
}

function stopMusic() {
  if (!musicPlaying || !audioContext) return;
  musicPlaying = false;
  window.clearTimeout(musicTimer);
  masterGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .08);
  updateMusicButton();
}

musicButton.addEventListener("click", () => {
  if (musicPlaying) stopMusic();
  else startMusic();
});

window.addEventListener("load", () => {
  if (navigator.userActivation?.isActive) startMusic();
}, { once: true });

function startMusicOnFirstGesture(event) {
  if (event.target?.closest?.("#musicButton")) return;
  startMusic();
  document.removeEventListener("pointerdown", startMusicOnFirstGesture);
  document.removeEventListener("keydown", startMusicOnFirstGesture);
}

document.addEventListener("pointerdown", startMusicOnFirstGesture);
document.addEventListener("keydown", startMusicOnFirstGesture);

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
}

document.getElementById("rsvpButton").addEventListener("click", () => {
  const message = "¡Hola, Idania! Con mucha alegría confirmo mi asistencia al Baby Shower de tu pequeño tesorito, el sábado 26 de diciembre. ¡Gracias de corazón por invitarme!";
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
});

let photoObjectUrl;
document.getElementById("photoUpload").addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Elige un archivo de imagen.");
    return;
  }
  const image = document.getElementById("photoPreview");
  const prompt = document.getElementById("photoPrompt");
  if (photoObjectUrl) URL.revokeObjectURL(photoObjectUrl);
  photoObjectUrl = URL.createObjectURL(file);
  image.src = photoObjectUrl;
  image.hidden = false;
  prompt.hidden = true;
});

document.getElementById("shareButton").addEventListener("click", async () => {
  const shareData = {
    title: "Una dulce bienvenida para el tesorito de Idania",
    text: "¡Acompáñanos a celebrar la llegada del pequeño príncipe de Idania Ruiz Zamora! Sábado 26 de diciembre de 2026, con mucho amor.",
    url: window.location.href
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      showToast("Invitación copiada. ¡Ya puedes compartirla!");
    } else {
      showToast("Copia el enlace de esta página para compartir la invitación.");
    }
  } catch (error) {
    if (error.name !== "AbortError") showToast("No se pudo compartir. Copia el enlace de esta página.");
  }
});
