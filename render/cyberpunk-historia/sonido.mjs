// Efectos de sonido y música de fondo con ElevenLabs (efectos: /v1/sound-generation; música: /v1/music).
// Lee tramos.json (cuándo empieza cada frase) y deja sfx/*.mp3 + sonido.json con dónde va cada sonido y a qué volumen.
// Si la API falla en algo, ese sonido simplemente no se pone: el vídeo sale igual.
import { writeFileSync, mkdirSync, readFileSync } from "fs";
const K = process.env.ELEVENLABS_API_KEY, H = { "xi-api-key": K, "content-type": "application/json" };
const { t0: T, dur } = JSON.parse(readFileSync("tramos.json", "utf8"));
mkdirSync("sfx", { recursive: true });
async function pedir(url, cuerpo, archivo) {
  for (let n = 0; n < 6; n++) {
    try {
      const r = await fetch("https://api.elevenlabs.io" + url, { method: "POST", headers: H, body: JSON.stringify(cuerpo) });
      if (r.ok) { writeFileSync(archivo, Buffer.from(await r.arrayBuffer())); console.log("ok", archivo); return true; }
      const t = await r.text(); console.log("falla", archivo, r.status, t.slice(0, 200));
      if (r.status !== 429 && r.status < 500) return false;
    } catch (e) { console.log("error", archivo, e.message); }
    await new Promise((z) => setTimeout(z, 5000 + Math.random() * 10000));
  }
  return false;
}
const EFECTOS = {
  golpe: ["Deep cinematic boom impact with sub bass hit, trailer style, short", 2],
  whoosh: ["Fast swoosh transition whoosh, clean, short", 0.8],
  fallo: ["Digital glitch stutter, electronic data corruption burst", 1],
  monedas: ["Cascade of many gold coins falling and clinking on a hard floor", 3],
  subida: ["Tension riser building up, synth swell rising, cinematic", 2.5],
  rotura: ["Glass and metal shatter impact explosion, punchy", 1.5],
  encender: ["Neon sign buzzing and flickering on with electric hum", 1.5],
};
const hechos = {};
for (const [k, [txt, d]] of Object.entries(EFECTOS)) hechos[k] = await pedir("/v1/sound-generation", { text: txt, duration_seconds: d, prompt_influence: 0.6 }, `sfx/${k}.mp3`);
const musica = await pedir("/v1/music", { prompt: "Dark cyberpunk synthwave instrumental, driving pulsing bass and punchy drums, tense then triumphant, no vocals", music_length_ms: Math.min(60000, Math.ceil(dur * 1000) + 1000), force_instrumental: true }, "sfx/musica.mp3");
// dónde va cada sonido (segundos) y su volumen
const S = [];
const pon = (k, t, v) => { if (hechos[k] && t >= 0) S.push({ f: `sfx/${k}.mp3`, t, v }); };
pon("fallo", T[0], .5); pon("golpe", T[0] + 1.5, .9); pon("fallo", T[0] + 1.45, .5);
pon("whoosh", T[1] - .15, .45); pon("fallo", T[1] + 2.55, .6); pon("golpe", T[1] + 2.6, .6);
pon("whoosh", T[2] - .15, .45); pon("monedas", T[2] + .3, .55);
pon("whoosh", T[3] - .15, .45); pon("encender", T[3] + 1.7, .6);
pon("whoosh", T[4] - .15, .45); pon("whoosh", T[4] + 2.0, .4);
pon("whoosh", T[5] - .15, .45); pon("subida", T[5], .45); pon("rotura", T[5] + 2.3, .8); pon("golpe", T[5] + 2.3, .6);
pon("subida", T[6] - 2.4, .35); pon("golpe", T[6] + .6, .9);
pon("whoosh", T[7] - .15, .4); pon("whoosh", T[8] - .15, .4);
writeFileSync("sonido.json", JSON.stringify({ musica: musica ? "sfx/musica.mp3" : null, vol: .22, efectos: S }));
console.log("efectos colocados:", S.length, "música:", musica);
