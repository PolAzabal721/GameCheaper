// Biblioteca de efectos y músicas para el lote 2 (ElevenLabs). Se generan una vez y se reutilizan en todos los vídeos.
// Escribe render/_comun/sfx2/*.mp3. Si una ya existe, no la vuelve a pedir.
import { writeFileSync, mkdirSync, existsSync } from "fs";
const K = process.env.ELEVENLABS_API_KEY, H = { "xi-api-key": K, "content-type": "application/json" };
const D = "render/_comun/sfx2"; mkdirSync(D, { recursive: true });
async function pedir(url, cuerpo, archivo) {
  if (existsSync(archivo)) { console.log("ya está", archivo); return; }
  for (let n = 0; n < 6; n++) {
    try {
      const r = await fetch("https://api.elevenlabs.io" + url, { method: "POST", headers: H, body: JSON.stringify(cuerpo) });
      if (r.ok) { writeFileSync(archivo, Buffer.from(await r.arrayBuffer())); console.log("ok", archivo); return; }
      const t = await r.text(); console.log("falla", archivo, r.status, t.slice(0, 200)); if (r.status !== 429 && r.status < 500) return;
    } catch (e) { console.log("error", archivo, e.message); }
    await new Promise((z) => setTimeout(z, 5000 + Math.random() * 10000));
  }
}
const SFX = {
  golpe: ["Deep cinematic boom impact with sub bass hit, short", 2], whoosh: ["Fast clean swoosh transition", 0.8], whoosh2: ["Airy quick whoosh pass by", 0.8],
  fallo: ["Digital glitch stutter burst, electronic", 1], monedas: ["Cascade of gold coins falling and clinking on a hard floor", 3],
  subida: ["Short tension riser synth swell, cinematic", 2.5], rotura: ["Glass and metal shatter impact, punchy", 1.5], encender: ["Neon sign buzzing and flickering on", 1.5],
  cartas: ["Playing cards shuffling and fanning out quickly", 1.5], sobre: ["Foil booster pack being torn open", 1.2], brillo: ["Magical sparkle shimmer chime", 1.5],
  piezas: ["Plastic toy bricks clicking together several times", 1.5], cohete: ["Rocket launch rumble and roar", 4], motor: ["Sports car engine revving and passing by fast", 3],
  encendido: ["Retro handheld console power on chime, 8-bit", 1.2], aplausos: ["Crowd cheering and applause, short", 3], reloj: ["Fast clock ticking speeding up", 2],
  latido: ["Single deep heartbeat thump", 1], ding: ["Cash register ding, bright", 1], tecla: ["Typewriter key and bell", 1],
};
for (const [k, [t, d]] of Object.entries(SFX)) await pedir("/v1/sound-generation", { text: t, duration_seconds: d, prompt_influence: 0.6 }, `${D}/${k}.mp3`);
const MUSICA = {
  "m-synth": "Dark synthwave instrumental with driving pulsing bass and punchy drums, tense then triumphant, no vocals",
  "m-epica": "Epic cinematic orchestral hybrid instrumental, adventurous and building, punchy percussion, no vocals",
  "m-juguete": "Playful upbeat instrumental with pizzicato, marimba and light drums, curious and fun, no vocals",
  "m-retro": "Upbeat chiptune 8-bit instrumental with energetic beat, nostalgic, no vocals",
  "m-misterio": "Mysterious suspense instrumental with ticking percussion and deep pulses, building tension, no vocals",
  "m-motor": "High-energy electronic rock instrumental with racing feel, driving drums and guitars, no vocals",
  "m-fantasia": "Magical fantasy instrumental with sparkling bells, strings and adventurous rhythm, no vocals",
};
for (const [k, p] of Object.entries(MUSICA)) await pedir("/v1/music", { prompt: p, music_length_ms: 48000, force_instrumental: true }, `${D}/${k}.mp3`);
