// Message vocal : bouton micro (appui pour commencer, appui pour arrêter), réécoute avant envoi, lecteur dans la conversation.
import { fail, h, toast } from "/js/dom.js";
import { brand } from "/js/core/brand.js";

const MAX_SECONDS = 120;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
const length = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** `read()` → `{ dataUrl, duration }` ou null. Absent (`el` null) si le navigateur ne sait pas enregistrer. */
export function voiceRecorder() {
  const supported = typeof MediaRecorder !== "undefined" && navigator.mediaDevices?.getUserMedia;
  if (!supported) return { el: null, read: async () => null, clear() {} };
  let recorder = null, timer = null, result = null, started = 0, starting = false, done = null;
  const label = h("span", { class: "attach-name", "aria-live": "polite" });
  const cancel = h("button", { type: "button", class: "attach-btn", "aria-label": "Effacer le message vocal", hidden: true }, "✕");
  const button = h("button", { type: "button", class: "attach-btn", "aria-label": "Enregistrer un message vocal", "aria-pressed": "false" }, "🎤");
  const clear = () => { result = null; label.textContent = ""; cancel.hidden = true; };
  const stop = () => { clearInterval(timer); if (recorder?.state === "recording") recorder.stop(); button.setAttribute("aria-pressed", "false"); button.textContent = "🎤"; };

  async function start() {
    if (starting) return;
    starting = true;
    clear();
    let release = () => {};
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      release = () => stream.getTracks().forEach((t) => t.stop());
      if (!button.isConnected) return release();
      const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32_000 });
      const chunks = [];
      let finished;
      done = new Promise((resolve) => { finished = resolve; });
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        release();
        const duration = Math.min(MAX_SECONDS, (Date.now() - started) / 1000);
        const mime = (recorder.mimeType || type || "audio/webm").split(";")[0];
        const reader = new FileReader();
        reader.onload = () => {
          if (duration < 1) { label.textContent = "Trop court."; finished(); return; }
          result = { dataUrl: reader.result, duration: Math.round(duration) };
          label.textContent = `Vocal prêt · ${length(duration)}`;
          cancel.hidden = false;
          finished();
        };
        reader.readAsDataURL(new Blob(chunks, { type: mime }));
      };
      recorder.start(1000);
      started = Date.now();
      button.setAttribute("aria-pressed", "true");
      button.textContent = "⏹";
      label.textContent = "Enregistrement 0:00";
      timer = setInterval(() => {
        const s = (Date.now() - started) / 1000;
        label.textContent = `Enregistrement ${length(s)}`;
        // On quitte la conversation ou on atteint 2 minutes : le micro est coupé.
        if (s >= MAX_SECONDS || !button.isConnected) stop();
      }, 500);
    } catch (error) {
      release();
      if (error?.name === "NotAllowedError") toast(`Micro non autorisé. Réglages du téléphone › Applications › ${brand()} (ou votre navigateur) › Autorisations › Micro. Pas de ligne « Micro » ? Mettez l’application à jour.`, true);
      else if (error?.name === "NotFoundError") toast("Aucun micro trouvé sur cet appareil.", true);
      else if (error?.name === "NotReadableError" || error?.name === "AbortError" || error?.name === "NotSupportedError") toast("Le micro n’a pas démarré. Terminez l’appel ou fermez l’application qui l’utilise, puis réessayez. Sinon, mettez l’application à jour.", true);
      else fail(error);
    } finally { starting = false; }
  }
  button.addEventListener("click", () => (recorder?.state === "recording" ? stop() : start()));
  cancel.addEventListener("click", clear);
  return {
    el: h("span", { class: "attach", "data-module": "voice" }, button, cancel, label),
    /** Arrête un enregistrement en cours avant de lire : « Envoyer » envoie ce qui vient d'être dit. */
    read: async () => { if (recorder?.state === "recording") stop(); await done; return result; },
    clear,
  };
}

export function voiceView(v) {
  if (!v) return null;
  return h("span", { class: "voice-msg" },
    h("audio", { controls: true, preload: "none", src: v.url, "aria-label": `Message vocal de ${length(v.duration)}` }),
    h("small", null, length(v.duration)));
}
