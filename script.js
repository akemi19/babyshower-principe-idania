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

const melody = [
  [392, .45], [440, .45], [523.25, .75], [440, .45], [392, .65],
  [349.23, .45], [392, .45], [440, .75], [392, .45], [329.63, .85],
  [349.23, .45], [392, .45], [440, .65], [523.25, .65], [440, .9]
];

function playMelody() {
  if (!audioContext || !musicPlaying) return;
  const start = audioContext.currentTime + .08;
  let offset = 0;

  melody.forEach(([frequency, length]) => {
    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    noteGain.gain.setValueAtTime(.0001, start + offset);
    noteGain.gain.exponentialRampToValueAtTime(.07, start + offset + .045);
    noteGain.gain.exponentialRampToValueAtTime(.0001, start + offset + length);
    oscillator.connect(noteGain);
    noteGain.connect(masterGain);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + length + .04);
    offset += length + .12;
  });

  musicTimer = window.setTimeout(playMelody, (offset + .3) * 1000);
}

musicButton.addEventListener("click", async () => {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("Tu navegador no admite música de fondo.");
      return;
    }
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.gain.value = .3;
    masterGain.connect(audioContext.destination);
  }

  musicPlaying = !musicPlaying;
  musicButton.classList.toggle("playing", musicPlaying);
  musicButton.setAttribute("aria-pressed", String(musicPlaying));
  musicButton.setAttribute("aria-label", musicPlaying ? "Pausar música" : "Activar música");
  musicButton.querySelector(".music-label").textContent = musicPlaying ? "Pausar" : "Música";

  if (musicPlaying) {
    masterGain.gain.setTargetAtTime(.3, audioContext.currentTime, .08);
    await audioContext.resume();
    playMelody();
  } else {
    window.clearTimeout(musicTimer);
    masterGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .05);
  }
});

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
}

document.getElementById("rsvpButton").addEventListener("click", () => {
  const message = "¡Hola, Idania! Confirmo mi asistencia al Baby Shower de tu pequeño príncipe el sábado 26 de diciembre. ¡Gracias por invitarme!";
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
    title: "Baby Shower del pequeño príncipe",
    text: "¡Te invito al Baby Shower del pequeño príncipe de Idania Ruiz Zamora! Sábado 26 de diciembre de 2026.",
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
