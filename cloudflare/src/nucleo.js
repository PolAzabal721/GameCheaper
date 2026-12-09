// GENERADO por cloudflare/extraer.mjs a partir de index.html: NO EDITAR A MANO.
// Crea el núcleo de la portada con su estado propio (filtros f, tiendas, datos, región y país) para usarlo en el Worker.
export function crearNucleo(entorno) {
  var f = entorno.f, tiendaPorId = entorno.tiendaPorId, datos = entorno.datos, REGION = entorno.REGION, PAIS = entorno.PAIS;
  var HOY = entorno.HOY, HACE_30 = entorno.HACE_30, FIRMA_VER = 0, TJ_SUB = entorno.TJ_SUB || "", SW_SUB = entorno.SW_SUB || "";
  var TIPOS = { oficial: "Oficial", revendedor: "Revendedor", marketplace: "Marketplace", tienda: "Tienda", segundamano: "2ª mano", particulares: "Particulares" };
  var AFILIADAS = { nuuvem: 1, instantgaming: 1, yuplay: 1, g2a: 1, ggpick: 1, cjs: 1, todoconsolas: 1, toysrus: 1, gamivo: 1, kinguin: 1, gamersgate: 1, loaded: 1, mediamarkt: 1, xtralife: 1, pcbox: 1, voidu: 1, "itad-playsum": 1, driffle: 1, aussui: 1, ubisoft: 1, gamebillet: 1, dreamgame: 1 };
  var CALIDADES = ["Como nuevo", "Muy bueno", "Bueno", "Aceptable", "Usado"];
  var STEAM_IMG = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
  var ROMANOS = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10", xi: "11", xii: "12", xiii: "13", xiv: "14", xv: "15", xvi: "16" };
  var APODOS = [
      [/\bea sports fc\b/, "fifa fc"], [/\bfc (2[4-9]|3\d)\b/, "fifa"], [/\bgrand theft auto\b/, "gta"], [/\bcall of duty\b/, "cod"],
      [/\bblack ops\b/, "bo"], [/\bmodern warfare\b/, "mw"], [/\bthe legend of zelda\b/, "zelda"], [/\bred dead redemption\b/, "rdr"],
      [/\bfinal fantasy\b/, "ff"], [/\bassassin ?s creed\b/, "ac"], [/\bresident evil\b/, "re"], [/\bthe last of us\b/, "tlou"],
      [/\bgod of war\b/, "gow"], [/\bspider man\b/, "spiderman"], [/\bcounter strike\b/, "cs"], [/\bworld of warcraft\b/, "wow"],
      [/\bleague of legends\b/, "lol"], [/\bnba 2k(\d+)\b/, "nba2k$1 2k$1"], [/\bpokemon\b/, "pokemon"], [/\bsuper smash bros\b/, "smash ssbu"],
      [/\bmario kart\b/, "mk mariokart"], [/\bplayerunknown ?s battlegrounds\b/, "pubg"], [/\bdragon ball\b/, "dragonball db"],
      [/\bgran turismo\b/, "gt"], [/\bmetal gear solid\b/, "mgs"], [/\bmonster hunter\b/, "mh"], [/\bhorizon zero dawn\b/, "hzd"],
      [/\bbaldur ?s gate\b/, "bg"], [/\bthe elder scrolls\b/, "tes"], [/\bdeath stranding\b/, "ds"], [/\bstreet fighter\b/, "sf"],
    ];
  var SOR_TEMAS = [
      [/diamond/, "Diamante", ["#0b3b4a", "#11a3b8"], "#bff6ff", '<path d="M30 22h60l16 18-46 54-46-54z" fill="#e8fdff" opacity=".95"/><path d="M30 22l14 18h32l14-18M14 40h92M44 40l16 54 16-54" fill="none" stroke="#0b6f80" stroke-width="2.4"/>'],
      [/deluxe/, "Deluxe", ["#3a0d4f", "#c03c9a"], "#ffd6f3", '<path d="M38 28h44l14 16-36 44-36-44z" fill="#ffb6e8"/><path d="M38 28l10 16h24l10-16M24 44h72M48 44l12 44 12-44" fill="none" stroke="#7a1d63" stroke-width="2.2"/><circle cx="92" cy="22" r="3" fill="#fff"/><circle cx="26" cy="74" r="2" fill="#fff"/>'],
      [/premium/, "Premium", ["#1d1a3a", "#b8860b"], "#ffe08a", '<path d="M22 78l8-40 18 18 12-26 12 26 18-18 8 40z" fill="#ffd34d" stroke="#8a6400" stroke-width="2.4" stroke-linejoin="round"/><rect x="22" y="80" width="76" height="10" rx="3" fill="#ffd34d" stroke="#8a6400" stroke-width="2.4"/>'],
      [/horror/, "Terror", ["#0d0d0d", "#7a0e0e"], "#ffb3b3", '<path d="M60 18c-22 0-36 14-36 34 0 12 6 20 14 25v13h44V77c8-5 14-13 14-25 0-20-14-34-36-34z" fill="#f2efe9"/><circle cx="46" cy="52" r="8" fill="#1a0505"/><circle cx="74" cy="52" r="8" fill="#1a0505"/><path d="M56 68l4-7 4 7z" fill="#1a0505"/><path d="M48 90v-8M56 90v-8M64 90v-8M72 90v-8" stroke="#1a0505" stroke-width="3"/>'],
      [/\bvr\b/, "VR", ["#06283d", "#1f8ad6"], "#bfe6ff", '<rect x="16" y="38" width="88" height="40" rx="14" fill="#e6f4ff"/><circle cx="42" cy="58" r="11" fill="#0d3d66"/><circle cx="78" cy="58" r="11" fill="#0d3d66"/><path d="M54 78c2-6 10-6 12 0" fill="#e6f4ff" stroke="#0d3d66" stroke-width="2"/>'],
      [/black box/, "Caja negra", ["#000", "#2d2d2d"], "#d9d9d9", '<path d="M60 20l38 18v40L60 96 22 78V38z" fill="#1b1b1b" stroke="#777" stroke-width="2.4"/><path d="M22 38l38 18 38-18M60 56v40" fill="none" stroke="#777" stroke-width="2.4"/><text x="60" y="46" font-size="20" font-weight="800" text-anchor="middle" fill="#aaa">?</text>'],
      [/grand theft box/, "Caja de acción", ["#0d1f12", "#3d8b37"], "#d4ffc9", '<path d="M60 20l38 18v40L60 96 22 78V38z" fill="#2f6b2a" stroke="#d4ffc9" stroke-width="2.4"/><path d="M22 38l38 18 38-18M60 56v40" fill="none" stroke="#d4ffc9" stroke-width="2.4"/><text x="60" y="46" font-size="20" font-weight="800" text-anchor="middle" fill="#d4ffc9">$</text>'],
      [/hall of fame/, "Hall of Fame", ["#2a1a00", "#c48a12"], "#ffe7a8", '<path d="M40 22h40v14c0 14-8 24-20 26-12-2-20-12-20-26z" fill="#ffd34d" stroke="#8a6400" stroke-width="2.4"/><path d="M40 28H28c0 12 6 18 14 18M80 28h12c0 12-6 18-14 18" fill="none" stroke="#8a6400" stroke-width="2.4"/><rect x="52" y="62" width="16" height="14" fill="#ffd34d" stroke="#8a6400" stroke-width="2.4"/><rect x="40" y="76" width="40" height="10" rx="2" fill="#ffd34d" stroke="#8a6400" stroke-width="2.4"/>'],
      [/fortnite|skin/, "Skin", ["#1b0b3a", "#5a2ad6"], "#e2d6ff", '<path d="M38 26l12-6h20l12 6 16 14-10 12-8-6v42H40V46l-8 6-10-12z" fill="#e2d6ff" stroke="#3a1a8c" stroke-width="2.4" stroke-linejoin="round"/><text x="60" y="72" font-size="22" font-weight="800" text-anchor="middle" fill="#3a1a8c">?</text>'],
      [/./, "Sorpresa", ["#1c1250", "#6d4bff"], "#e1dbff", '<path d="M60 20l38 18v40L60 96 22 78V38z" fill="#8f7bff" stroke="#e1dbff" stroke-width="2.4"/><path d="M22 38l38 18 38-18M60 56v40" fill="none" stroke="#e1dbff" stroke-width="2.4"/><text x="60" y="47" font-size="20" font-weight="800" text-anchor="middle" fill="#fff">?</text>'],
    ];
  var cacheSor = {};
  var GOTY = {
      2025: ["Clair Obscur: Expedition 33", "Death Stranding 2: On the Beach", "Donkey Kong Bananza", "Hades II", "Hollow Knight: Silksong", "Kingdom Come: Deliverance II"],
      2024: ["Astro Bot", "Balatro", "Black Myth: Wukong", "Elden Ring: Shadow of the Erdtree", "Final Fantasy VII Rebirth", "Metaphor: ReFantazio"],
      2023: ["Baldur's Gate 3", "Alan Wake 2", "Marvel's Spider-Man 2", "Resident Evil 4", "Super Mario Bros. Wonder", "The Legend of Zelda: Tears of the Kingdom"],
      2022: ["Elden Ring", "A Plague Tale: Requiem", "God of War Ragnarök", "Horizon Forbidden West", "Stray", "Xenoblade Chronicles 3"],
      2021: ["It Takes Two", "Deathloop", "Metroid Dread", "Psychonauts 2", "Ratchet & Clank: Rift Apart", "Resident Evil Village"],
      2020: ["The Last of Us Part II", "Animal Crossing: New Horizons", "Doom Eternal", "Final Fantasy VII Remake", "Ghost of Tsushima", "Hades"],
      2019: ["Sekiro: Shadows Die Twice", "Control", "Death Stranding", "Resident Evil 2", "Super Smash Bros. Ultimate", "The Outer Worlds"],
      2018: ["God of War", "Assassin's Creed Odyssey", "Celeste", "Marvel's Spider-Man", "Monster Hunter: World", "Red Dead Redemption 2"],
      2017: ["The Legend of Zelda: Breath of the Wild", "Horizon Zero Dawn", "Persona 5", "PlayerUnknown's Battlegrounds", "Super Mario Odyssey"],
      2016: ["Overwatch", "Doom", "Inside", "Titanfall 2", "Uncharted 4: A Thief's End"],
      2015: ["The Witcher 3: Wild Hunt", "Bloodborne", "Fallout 4", "Metal Gear Solid V: The Phantom Pain", "Super Mario Maker"],
      2014: ["Dragon Age: Inquisition", "Bayonetta 2", "Dark Souls II", "Hearthstone: Heroes of Warcraft", "Middle-earth: Shadow of Mordor"]
    };
  var TGA_CAT = {
      dir: "Mejor dirección", nar: "Mejor narrativa", arte: "Mejor dirección de arte", indie: "Mejor indie", acc: "Mejor juego de acción",
      aav: "Mejor acción/aventura", rpg: "Mejor RPG", luc: "Mejor juego de lucha", fam: "Mejor juego familiar", est: "Mejor estrategia/simulación",
      dep: "Mejor deportes/conducción", mul: "Mejor multijugador"
    };
  var TGA = [
      [2025, "dir nar arte indie rpg", "Clair Obscur: Expedition 33"], [2025, "acc", "Hades II"], [2025, "aav", "Hollow Knight: Silksong"], [2025, "luc", "Fatal Fury: City of the Wolves"],
      [2025, "fam", "Donkey Kong Bananza"], [2025, "est", "Final Fantasy Tactics: The Ivalice Chronicles"], [2025, "dep", "Mario Kart World"], [2025, "mul", "ARC Raiders"],
      [2024, "dir aav fam", "Astro Bot"], [2024, "nar arte rpg", "Metaphor: ReFantazio"], [2024, "indie", "Balatro"], [2024, "acc", "Black Myth: Wukong"], [2024, "luc", "Tekken 8"],
      [2024, "est", "Frostpunk 2"], [2024, "dep", "EA Sports FC 25"], [2024, "mul", "Helldivers 2"],
      [2023, "dir nar arte", "Alan Wake 2"], [2023, "indie", "Sea of Stars"], [2023, "aav", "The Legend of Zelda: Tears of the Kingdom"], [2023, "rpg mul", "Baldur's Gate 3"],
      [2023, "fam", "Super Mario Bros. Wonder"], [2023, "est", "Pikmin 4"], [2023, "acc", "Armored Core VI: Fires of Rubicon"], [2023, "luc", "Street Fighter 6"], [2023, "dep", "Forza Motorsport"],
      [2022, "dir arte rpg", "Elden Ring"], [2022, "nar aav", "God of War Ragnarök"], [2022, "indie", "Stray"], [2022, "fam", "Kirby and the Forgotten Land"],
      [2022, "est", "Mario + Rabbids Sparks of Hope"], [2022, "mul", "Splatoon 3"], [2022, "acc", "Bayonetta 3"], [2022, "luc", "MultiVersus"], [2022, "dep", "Gran Turismo 7"],
      [2021, "dir arte", "Deathloop"], [2021, "indie", "Kena: Bridge of Spirits"], [2021, "aav", "Metroid Dread"], [2021, "fam mul", "It Takes Two"], [2021, "dep", "Forza Horizon 5"],
      [2021, "nar", "Marvel's Guardians of the Galaxy"], [2021, "acc", "Returnal"], [2021, "rpg", "Tales of Arise"], [2021, "luc", "Guilty Gear -Strive-"], [2021, "est", "Age of Empires IV"],
      [2020, "dir nar aav", "The Last of Us Part II"], [2020, "indie acc", "Hades"], [2020, "rpg", "Final Fantasy VII Remake"], [2020, "mul", "Among Us"], [2020, "arte", "Ghost of Tsushima"],
      [2020, "luc", "Mortal Kombat 11 Ultimate"], [2020, "fam", "Animal Crossing: New Horizons"], [2020, "est", "Microsoft Flight Simulator"], [2020, "dep", "Tony Hawk's Pro Skater 1 + 2"],
      [2019, "dir", "Death Stranding"], [2019, "nar indie rpg", "Disco Elysium"], [2019, "arte", "Control"], [2019, "acc", "Devil May Cry 5"], [2019, "aav", "Sekiro: Shadows Die Twice"],
      [2019, "luc", "Super Smash Bros. Ultimate"], [2019, "fam", "Luigi's Mansion 3"], [2019, "est", "Fire Emblem: Three Houses"], [2019, "dep", "Crash Team Racing Nitro-Fueled"], [2019, "mul", "Apex Legends"],
      [2018, "dir aav", "God of War"], [2018, "nar", "Red Dead Redemption 2"], [2018, "arte", "Return of the Obra Dinn"], [2018, "indie", "Celeste"], [2018, "acc", "Dead Cells"],
      [2018, "rpg", "Monster Hunter: World"], [2018, "luc", "Dragon Ball FighterZ"], [2018, "fam", "Overcooked 2"], [2018, "est", "Into the Breach"], [2018, "dep", "Forza Horizon 4"], [2018, "mul", "Fortnite"],
      [2017, "dir", "The Legend of Zelda: Breath of the Wild"], [2017, "nar", "What Remains of Edith Finch"], [2017, "arte indie", "Cuphead"], [2017, "acc", "Wolfenstein II: The New Colossus"],
      [2017, "rpg", "Persona 5"], [2017, "luc", "Injustice 2"], [2017, "fam", "Super Mario Odyssey"], [2017, "est", "Mario + Rabbids Kingdom Battle"], [2017, "dep", "Forza Motorsport 7"],
      [2016, "dir mul", "Overwatch"], [2016, "nar", "Uncharted 4: A Thief's End"], [2016, "arte indie", "Inside"], [2016, "acc", "Doom"], [2016, "aav", "Dishonored 2"],
      [2016, "rpg", "The Witcher 3: Wild Hunt – Blood and Wine"], [2016, "luc", "Street Fighter V"], [2016, "est", "Sid Meier's Civilization VI"], [2016, "dep", "Forza Horizon 3"],
      [2015, "nar", "Her Story"], [2015, "arte", "Ori and the Blind Forest"], [2015, "indie dep", "Rocket League"], [2015, "aav", "Metal Gear Solid V: The Phantom Pain"],
      [2015, "rpg", "The Witcher 3: Wild Hunt"], [2015, "luc", "Mortal Kombat X"], [2015, "fam", "Super Mario Maker"], [2015, "mul", "Splatoon"],
      [2014, "indie", "Shovel Knight"], [2014, "luc", "Super Smash Bros. for Wii U"], [2014, "fam dep", "Mario Kart 8"]
    ];
  var BAFTA = { 2025: "Clair Obscur: Expedition 33", 2024: "Astro Bot", 2023: "Baldur's Gate 3", 2022: "Vampire Survivors", 2021: "Returnal", 2020: "Hades", 2019: "Outer Wilds",
      2018: "God of War", 2017: "What Remains of Edith Finch", 2016: "Uncharted 4: A Thief's End", 2015: "Fallout 4" };
  var DICE = { 2025: "Clair Obscur: Expedition 33", 2024: "Astro Bot", 2023: "Baldur's Gate 3", 2022: "Elden Ring", 2021: "It Takes Two", 2020: "Hades", 2019: "Untitled Goose Game",
      2018: "God of War", 2017: "The Legend of Zelda: Breath of the Wild", 2016: "Overwatch", 2015: "Fallout 4" };
  var PREMIO_ALIAS = { "alan wake ii": "alan wake 2", "wolfenstein 2 the new colossus": "wolfenstein ii the new colossus", "civilization vi": "sid meier s civilization vi",
      "doom 2016": "doom", "tony hawk s pro skater 1 2": "tony hawk s pro skater 1 2", "armored core 6 fires of rubicon": "armored core vi fires of rubicon" };
  var PREMIO_DE = null;
  function total(o) { return o.precio + (o.envio || 0); }
  function porPrecio(a, b) { return (b.stock - a.stock) || (Math.round(total(a) * 100) - Math.round(total(b) * 100)) || ((AFILIADAS[b.tienda] || 0) - (AFILIADAS[a.tienda] || 0)); }
  function subtipo(o) {
      if (o.drm) return "Clave " + o.drm;
      var m = /^Clave (.+?) ·/.exec(o.condicion || "");
      return m ? "Clave " + m[1].trim() : null;
    }
  function calidadDe(o) {
      if (o.calidad) return o.calidad;
      if (o.tienda !== "ebay") return null;
      var c = (o.condicion || "").split(" · ")[0];
      return CALIDADES.indexOf(c) >= 0 ? c : "Usado";
    }
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function ofertasFiltradas(j) {
      return j.ofertas.filter(function (o) {
        var t = tiendaPorId[o.tienda] || { tipo: "tienda" };
        if (f.formato !== "todos" && o.formato !== f.formato) return false;
        if (f.estado !== "todos" && o.estado !== f.estado) return false;
        if (f.plats.length) {
          // Una tarjeta de saldo (p. ej. PlayStation) vale en las plataformas del producto (PS5 y PS4)
          var ps = o.plataforma === "Tarjeta regalo" ? j.plataformas : [o.plataforma];
          if (!ps.some(function (p) { return f.plats.indexOf(p) >= 0; })) return false;
        }
        if (f.fuera.indexOf(o.tienda) >= 0) return false;
        var cal = calidadDe(o);
        if (cal && f.calOff.indexOf(cal) >= 0) return false;
        if (t.tipo === "revendedor" && f.revOff.indexOf(o.tienda) >= 0) return false;
        if (!f.mkt && t.tipo === "marketplace") return false;
        if (!f.part && t.tipo === "particulares") return false;
        if (!f.imp && o.imp) return false;
        if (f.stock && !o.stock) return false;
        if (f.pmax != null && total(o) > f.pmax) return false;
        return true;
      }).sort(porPrecio);
    }
  function nActivos() {
      return (f.formato !== "todos") + (f.estado !== "todos") + (f.plats.length > 0) + (f.fuera.length > 0) + (f.revOff.length > 0) + ((f.tipo || "todos") !== "todos") + (!f.mkt) + (!f.part) + (!f.imp) + f.stock + (f.pmax != null);
    }
  function fila(j) {
      var ofs = ofertasFiltradas(j);
      if (!ofs.length) return null;
      var conStock = ofs.filter(function (o) { return o.stock; });
      var mejor = conStock[0] || ofs[0];
      var minDe = function (est) { var x = (conStock.length ? conStock : ofs).filter(function (o) { return o.estado === est; })[0]; return x ? total(x) : null; };
      var ref = j.pvp || Math.max.apply(null, j.ofertas.map(total));
      // Un PVP más de 4 veces por encima del mejor precio es un dato erróneo: no lo usamos
      if (ref > total(mejor) * 4) { ref = 0; }
      return { j: j, ofs: ofs, mejor: mejor, nuevo: minDe("nuevo"), usado: minDe("usado"), dto: ref > 0 ? Math.max(0, Math.round((1 - total(mejor) / ref) * 100)) : 0 };
    }
  function filaC(j) {
      if (j._fv === FIRMA_VER) return j._fila;
      j._fv = FIRMA_VER; return (j._fila = fila(j));
    }
  function esProximo(j) { return !!(j.reserva || (j.lanzamiento && j.lanzamiento > HOY)); }
  function esReciente(j) { return !!(j.lanzamiento && j.lanzamiento <= HOY && j.lanzamiento >= HACE_30); }
  function fotoMs(u, w) {
      if (!/^https:\/\/store-images\.s-microsoft\.com\//.test(u)) return u;
      try { var x = new URL(u); x.searchParams.set("w", w); x.searchParams.set("q", "75"); x.searchParams.set("format", "jpg"); return x.toString(); } catch (e) { return u; }
    }
  function urlsDe(v, vertical) {
      if (v.slice(0, 3) === "sc:") {
        var ap = v.slice(3).split("/")[0];
        return [STEAM_IMG + v.slice(3), STEAM_IMG + ap + (vertical ? "/library_600x900.jpg" : "/header.jpg"), STEAM_IMG + ap + "/header.jpg"];
      }
      if (v.slice(0, 2) === "s:") {
        var id = v.slice(2), h = STEAM_IMG + id + "/header.jpg";
        return vertical ? [STEAM_IMG + id + "/library_600x900.jpg", h] : [h];
      }
      return [fotoMs(v, 460)];
    }
  function arteSorpresa(titulo, vertical) {
      var k = (vertical ? "v|" : "h|") + titulo;
      if (cacheSor[k]) return cacheSor[k];
      var t = String(titulo).toLowerCase(), n = (t.match(/^(\d+)\s*x\s/) || [])[1];
      var tema = SOR_TEMAS.find(function (x) { return x[0].test(t); }), c1 = tema[2][0], c2 = tema[2][1], tinta = tema[3];
      var W = vertical ? 300 : 460, H = vertical ? 400 : 215, F = "font-family=\"system-ui,sans-serif\"";
      var chip = n ? '<rect x="' + (vertical ? 150 - (46 + n.length * 12) / 2 : 32) + '" y="' + (vertical ? 326 : 152) + '" rx="10" width="' + (46 + n.length * 12) + '" height="34" fill="#fff"/><text x="' + (vertical ? 150 : 32 + (46 + n.length * 12) / 2) + '" y="' + (vertical ? 350 : 176) + '" ' + F + ' font-size="20" font-weight="800" text-anchor="middle" fill="' + c1 + '">×' + n + "</text>" : "";
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
        '<radialGradient id="b" cx=".7" cy=".45" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="' + W + '" height="' + H + '" fill="url(#a)"/><rect width="' + W + '" height="' + H + '" fill="url(#b)"/>' +
        (vertical
          ? '<g transform="translate(60 50) scale(1.5)">' + tema[4] + '</g><text x="150" y="262" text-anchor="middle" ' + F + ' font-size="13" font-weight="700" letter-spacing="1" fill="' + tinta + '" opacity=".85">CLAVE SORPRESA</text><text x="150" y="300" text-anchor="middle" ' + F + ' font-size="34" font-weight="800" fill="#fff">' + tema[1] + "</text>"
          : '<g transform="translate(300 38) scale(1.18)">' + tema[4] + '</g><text x="32" y="98" ' + F + ' font-size="15" font-weight="700" letter-spacing="1" fill="' + tinta + '" opacity=".85">CLAVE SORPRESA</text><text x="32" y="136" ' + F + ' font-size="32" font-weight="800" fill="#fff">' + tema[1] + "</text>") +
        chip + "</svg>";
      return (cacheSor[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    }
  var mapaTitulos = null;
  function juegoDeSorpresa(j) {
      if (j._base) return j._base;   // modo servidor: el Worker ya dice cuál es el juego de la sorpresa
      var m = String(j.titulo).match(/^(.+?)\s+or\s+mystery\b/i); if (!m || !datos) return null;
      if (!mapaTitulos || mapaTitulos._n !== datos.juegos.length) { mapaTitulos = { _n: datos.juegos.length }; datos.juegos.forEach(function (x) { if (!x.sorpresa) { var k = normBusq(x.titulo); if (!mapaTitulos[k]) mapaTitulos[k] = x; } }); }
      return mapaTitulos[normBusq(m[1])] || null;
    }
  function urlsImagen(j, vertical) {
      if (j.sorpresa) { var base = juegoDeSorpresa(j), ub = base && urlsImagen(base, vertical); return (ub || []).concat([arteSorpresa(j.titulo, vertical)]); }
      var lista = [];
      [vertical ? j.cov : j.img, vertical ? j.img : j.cov].forEach(function (v) {
        if (!v) return;
        urlsDe(v, vertical).forEach(function (u) { if (lista.indexOf(u) < 0) lista.push(u); });
      });
      return lista.length ? lista : null;
    }
  function normBusq(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’`´]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function indiceBusq(titulo) {
      var t = normBusq(titulo), formas = [t];
      var apodado = t; APODOS.forEach(function (a) { apodado = apodado.replace(a[0], a[1]); });
      if (apodado !== t) formas.push(apodado);
      formas.slice().forEach(function (f) { var c = f.split(" ").map(function (x, i) { return i && ROMANOS[x] ? ROMANOS[x] : x; }).join(" "); if (c !== f) formas.push(c); });
      var w = t.split(" "), letras = [], num = "";
      for (var i = 0; i < w.length; i++) { var n = /^\d+$/.test(w[i]) ? w[i] : i && ROMANOS[w[i]]; if (n) { num = n; break; } letras.push(w[i][0]); }
      if (letras.length >= 2) formas.push(letras.join("") + " " + num);
      var fichas = {};
      formas.forEach(function (f) {
        var ws = f.split(" ");
        ws.forEach(function (x, i) { if (x) fichas[x] = 1; if (/^[a-z]{1,4}$/.test(x) && /^\d{1,2}$/.test(ws[i + 1] || "")) fichas[x + ws[i + 1]] = 1; });
      });
      return Object.keys(fichas);
    }
  function unaLetra(a, b) {
      if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false; // la primera letra, bien
      var i = 0; while (i < a.length && a[i] === b[i]) i++;
      if (a.slice(i + 1) === b.slice(i + 1)) return true;                      // cambiada
      if (a.slice(i + 1) === b.slice(i)) return true;                          // sobra en a
      if (a.slice(i) === b.slice(i + 1)) return true;                          // falta en a
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // dos letras cambiadas de sitio
    }
  function notaPalabra(q, palabras) {
      var mejor = 0;
      for (var i = 0; i < palabras.length; i++) {
        var p = palabras[i];
        if (p === q) return 3;
        if (/^\d+$/.test(q)) continue;                                         // los números, exactos
        if (p.indexOf(q) === 0) mejor = Math.max(mejor, 2);
        else if (q.length >= 5 && unaLetra(q, p.slice(0, Math.max(q.length, Math.min(p.length, q.length + 1))))) mejor = Math.max(mejor, 1);
      }
      return mejor;
    }
  var QS_TXT = null, QS = [];
  function notaBusq(q, j) {
      if (q !== QS_TXT) { QS_TXT = q; QS = normBusq(q).split(" ").filter(Boolean); }
      var qs = QS; if (!qs.length) return 1;
      var idx = j._idx || (j._idx = indiceBusq(j.titulo)), total = 0;
      for (var i = 0; i < qs.length; i++) { var n = notaPalabra(qs[i], idx); if (!n) return 0; total += n; }
      // El nombre exacto primero («elden ring» antes que «Elden Ring Nightreign»)
      var t = j._nb || (j._nb = normBusq(j.titulo)), qn = qs.join(" ");
      return total + (t === qn ? 3 : 0);
    }
  function distancia(a, b) {
      var d = [], i, k;
      for (i = 0; i <= a.length; i++) { d[i] = [i]; }
      for (k = 0; k <= b.length; k++) d[0][k] = k;
      for (i = 1; i <= a.length; i++) for (k = 1; k <= b.length; k++) {
        d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
        if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) d[i][k] = Math.min(d[i][k], d[i - 2][k - 2] + 1);
      }
      return d[a.length][b.length];
    }
  function pares(s) { var r = {}, n = 0; s = " " + s + " "; for (var i = 0; i < s.length - 1; i++) { var p = s.substr(i, 2); r[p] = (r[p] || 0) + 1; n++; } r._n = n; return r; }
  function dice(pa, pb) { var c = 0; for (var k in pa) if (k !== "_n" && pb[k]) c += Math.min(pa[k], pb[k]); return 2 * c / (pa._n + pb._n); }
  var VOCAB = {};
  function parecidos(q, juegos) {
      var qs = normBusq(q).split(" ").filter(function (x) { return x.length >= 2; }); if (!qs.length) return [];
      // Las palabras distintas del catálogo (con sus pares de letras), calculadas una sola vez
      if (VOCAB.de !== juegos || VOCAB.n !== juegos.length) { VOCAB = { de: juegos, n: juegos.length, pal: {} }; juegos.forEach(function (j) { (j._idx || (j._idx = indiceBusq(j.titulo))).forEach(function (t) { if (!VOCAB.pal[t]) VOCAB.pal[t] = pares(t); }); }); }
      var vocab = VOCAB.pal;
      // Lo que se parece cada palabra se guarda (mientras no cambie el catálogo): al escribir se repiten las mismas palabras
      if (!VOCAB.sim) { VOCAB.sim = {}; VOCAB.nSim = 0; }
      var sims = qs.map(function (w) {
        if (VOCAB.sim[" " + w]) return VOCAB.sim[" " + w];
        if (VOCAB.nSim > 400) { VOCAB.sim = {}; VOCAB.nSim = 0; }
        var pw = pares(w), m = {}; VOCAB.sim[" " + w] = m; VOCAB.nSim++;
        for (var t in vocab) {
          if (Math.abs(t.length - w.length) > 4) continue;
          var d = dice(pw, vocab[t]); if (d < 0.25 && t[0] !== w[0]) continue;
          var s = Math.max(d, 1 - distancia(w, t) / Math.max(w.length, t.length));
          if (s >= 0.5) m[t] = s;
        }
        return m;
      });
      // Parecido del título entero (pares de letras, como dice()), pero sin crear un objeto por juego: mismo resultado, mucho más rápido
      var jq = qs.join(""), largo = jq.length, qm = {}, qn = 0, usado = {}, tocados = [];
      (function () { var s = " " + jq + " "; for (var i = 0; i < s.length - 1; i++) { var c = s.charCodeAt(i) * 256 + s.charCodeAt(i + 1); qm[c] = (qm[c] || 0) + 1; qn++; } })();
      function enteroDe(t) {
        var s = " " + t.replace(/ /g, "").slice(0, largo + 6) + " ", c = 0, k;
        for (var i = 0; i < s.length - 1; i++) { k = s.charCodeAt(i) * 256 + s.charCodeAt(i + 1); var a = qm[k]; if (a) { var u = usado[k] || 0; if (u < a) { c++; usado[k] = u + 1; if (!u) tocados.push(k); } } }
        for (i = 0; i < tocados.length; i++) usado[tocados[i]] = 0; tocados.length = 0;
        return 2 * c / (qn + s.length - 1);
      }
      var res = [];
      juegos.forEach(function (j) {
        var suma = 0;
        for (var i = 0; i < qs.length; i++) { var mejor = 0; j._idx.forEach(function (t) { var s = sims[i][t]; if (s > mejor) mejor = s; }); suma += mejor; }
        var t = j._nb || (j._nb = normBusq(j.titulo)), entero = enteroDe(t);
        var nota = Math.max(suma / qs.length, entero);
        if (nota >= 0.75) res.push([nota, j]);
      });
      if (!res.length) return [];
      var top = Math.max.apply(null, res.map(function (r) { return r[0]; }));
      return res.filter(function (r) { return r[0] >= top - 0.12; });
    }
  function claseTj(j) { var t = (j.titulo || "") + " " + (j.marca || "");
      if (/plus\b|game ?pass|ea play|ubisoft\+|netflix|spotify|disney|microsoft 365|switch online|indie pass|\bmes(es)?\b|\bd[ií]as\b|\bdays\b|month|suscrip|subscription/i.test(t)) return "sus";
      if (/v-?bucks|robux|points|puntos|monedas|coins|minecoins|riot|\bnc\b|plex|tarjeta tibur|fichas|lingotes|credits|cr[eé]ditos|\bvc\b|\bcp\b|gemas|gems|diamantes|\buc\b/i.test(t)) return "mon";
      return "saldo"; }
  function esServidor(j) { return j.tipo === "software" && j.ofertas.some(function (o) { return o.tienda === "godlike"; }); }
  function claseSw(j) { var t = j.titulo || "";
      if (j._srv === undefined) j._srv = esServidor(j);
      if (j._srv) return "srv";
      if (/\bvpn\b|surfshark|nordvpn|expressvpn|cyberghost/i.test(t) && !/antivirus|internet security|total security|total protection|ultimate|premium security|\bsuite\b/i.test(t)) return "vpn";
      if (/antivirus|security|norton|mcafee|kaspersky|bitdefender|\beset\b|avast|\bavg\b|panda dome|malware|\bvpn\b|surfshark|nordvpn/i.test(t)) return "seg";
      if (/windows|office|microsoft 365|visio|project 20/i.test(t)) return "win";
      return "otro"; }
  function premiosDe(j) {
      if (!PREMIO_DE) {
        PREMIO_DE = {};
        var poner = function (titulo, pr) { var k = claveTitulo(titulo); (PREMIO_DE[k] = PREMIO_DE[k] || []).push(pr); };
        Object.keys(GOTY).forEach(function (a) { GOTY[a].forEach(function (t, i) {
          poner(t, i === 0 ? { t: "🏆 Juego del Año " + a, p: 100 + (+a - 2000) / 100, g: 1, a: +a } : { t: "Nominado Juego del Año " + a, p: 20 + (+a - 2000) / 100, a: +a });
        }); });
        Object.keys(BAFTA).forEach(function (a) { poner(BAFTA[a], { t: "BAFTA Mejor juego " + a, p: 80 + (+a - 2000) / 100, g: 1, a: +a }); });
        Object.keys(DICE).forEach(function (a) { poner(DICE[a], { t: "DICE Juego del Año " + a, p: 80 + (+a - 2000) / 100, g: 1, a: +a }); });
        TGA.forEach(function (x) { x[1].split(" ").forEach(function (c) { poner(x[2], { t: TGA_CAT[c] + " " + x[0], p: 30 + (x[0] - 2000) / 100, a: x[0] }); }); });
        Object.keys(PREMIO_DE).forEach(function (k) { PREMIO_DE[k].sort(function (a, b) { return b.p - a.p; }); });
      }
      if (j._premios !== undefined) return j._premios;
      var k = claveTitulo(j.titulo); k = PREMIO_ALIAS[k] || k;
      var ps = PREMIO_DE[k] || null;
      // Ediciones del mismo juego («The Witcher 3: Wild Hunt Game of the Year Edition»)
      // (el resto del nombre tiene que ser solo «edición»: así «Elden Ring Nightreign» no cuenta como Elden Ring)
      if (!ps && j.tipo === "edicion") {
        var mejor = "";
        for (var b in PREMIO_DE) if (k.indexOf(b + " ") === 0 && b.length > mejor.length &&
          /^(digital|deluxe|ultimate|gold|complete|completa|definitive|definitiva|game of the year|goty|premium|standard|collector s|collectors|edition|edicion|bundle|enhanced|director s cut|remastered|\s)+$/.test(k.slice(b.length + 1))) mejor = b;
        if (mejor) ps = PREMIO_DE[mejor];
      }
      return (j._premios = ps);
    }
  function premio(j) { var ps = premiosDe(j); return ps ? ps[0] : null; }
  function puntosPremio(j) { var ps = premiosDe(j); return ps ? ps.reduce(function (s, p) { return s + p.p; }, 0) : 0; }
  function claveTitulo(t) { return norm(String(t).replace(/[™®©]/g, "")).replace(/[^a-z0-9]+/g, " ").trim(); }
  var COLA_T = /(?:\s|^)(?:en|eng|multi ?language|multilang|global|worldwide|eu|europe|row|ww|key|cd ?key|code|codigo|clave|digital|steam|pc|gog|epic games|epic|ea app|origin|ubisoft connect|uplay|rockstar|microsoft store|windows 10|windows|xbox one|xbox series x ?s|xbox series|xbox|ps4|ps5|playstation 4|playstation 5|nintendo switch 2|nintendo switch|switch 2|switch|mac|linux|download|dlc)$/;
  var IDIOMAS_T = /(?:\s(?:en|eng|de|fr|it|es|pl|ru|pt|br|nl|cz|cs|sk|tr|jp|ja|ko|kr|zh|cn|sv|se|da|dk|fi|no|hu|ro|gr|el|ar|uk|ua|latam|multi)){2,}$/;
  var EDICION_T = { oro: "gold", definitiva: "definitive", completa: "complete", estandar: "standard", especial: "special", coleccionista: "collectors", remasterizada: "remastered", platino: "platinum", mejorada: "enhanced", aniversario: "anniversary", legendaria: "legendary", suprema: "supreme" };
  function claveUnir(t) {
      var s = norm(String(t)).replace(/[®™©]/g, "").replace(/&amp;/g, "&").replace(/(\w)['’]s\b/g, "$1s").replace(/(\w)-(\w)/g, "$1$2").replace(/\+/g, " plus ").replace(/[^a-z0-9&]+/g, " ").trim();
      s = s.replace(/\bedicion (?:del? )?juego del ano\b/g, "game of the year edition").replace(/\bjuego del ano\b/g, "game of the year").replace(/\bedicion (?:de |del )?([a-z0-9]+)\b/g, function (_, w) { return (EDICION_T[w] || w) + " edition"; });
      for (var i = 0; i < 8; i++) { var n = s.replace(IDIOMAS_T, "").replace(COLA_T, "").trim(); if (n === s) break; s = n; }
      return s;
    }
  var PAIS_INFO = { MX: { n: "México", m: "MXN", s: "MX$", l: "es-MX" }, AR: { n: "Argentina", m: "ARS", s: "AR$", l: "es-AR" }, BR: { n: "Brasil", m: "BRL", s: "R$", l: "pt-BR" },
      CL: { n: "Chile", m: "CLP", s: "CLP$", l: "es-CL" }, CO: { n: "Colombia", m: "COP", s: "COL$", l: "es-CO" }, PE: { n: "Perú", m: "PEN", s: "S/", l: "es-PE" }, VE: { n: "Venezuela", m: "VES", s: "Bs.", l: "es-VE" }, PY: { n: "Paraguay", m: "PYG", s: "₲", l: "es-PY" } };
  var TASA_PAIS = 0;
  function expandir(d) {
      if (!d || !Array.isArray(d.prefijos) || !Array.isArray(d.juegos)) return d;
      var P = d.prefijos;
      var larga = function (u) { return typeof u === "string" && u.charAt(0) === "~" ? (P[parseInt(u.charAt(1), 36)] || "") + u.slice(2) : u; };
      d.juegos.forEach(function (j) {
        if (j.img) j.img = larga(j.img);
        if (j.cov === 1) j.cov = j.img; else if (j.cov) j.cov = larga(j.cov);
        (j.ofertas || []).forEach(function (o) {
          o.url = larga(o.url);
          if (o.tienda === "instantgaming" && o.url && o.url.indexOf("igr=") < 0) o.url += (o.url.indexOf("?") < 0 ? "?" : "&") + "igr=gamer-681806";
        });
      });
      delete d.prefijos;
      return d;
    }
  function unaUbisoft(j) {
      // dos «ubisoft» (la del catálogo y la pasada desde IsThereAnyDeal o la búsqueda en vivo): se queda la del catálogo
      var ub = (j.ofertas || []).filter(function (o) { return o.tienda === "ubisoft"; });
      if (ub.length > 1) { var buena = ub.filter(function (o) { return (o.url || "").indexOf("search%253Fq") < 0 && (o.url || "").indexOf("search%3Fq") < 0; })[0] || ub[0];
        j.ofertas = j.ofertas.filter(function (o) { return o.tienda !== "ubisoft" || o === buena; }); }
      if ((j.ofertas || []).some(function (o) { return o.tienda === "itad-ubisoftstore"; })) {
        var yaUbi = j.ofertas.some(function (o) { return o.tienda === "ubisoft"; });
        j.ofertas = j.ofertas.filter(function (o) { return !(yaUbi && o.tienda === "itad-ubisoftstore"); });
        j.ofertas.forEach(function (o) { if (o.tienda === "itad-ubisoftstore") { o.tienda = "ubisoft"; } });
      }
    }
  function validar(d) {
      if (!d || typeof d !== "object") throw new Error("El JSON tiene que ser un objeto con una lista \"juegos\".");
      if (!Array.isArray(d.juegos)) throw new Error("Falta la lista \"juegos\".");
      expandir(d);
      d.juegos.forEach(function (j) { if (j && j.ofertas) unaUbisoft(j); });
      // GTA VI sale a medianoche del 18 al 19 de noviembre: algunas tiendas ponen el 18; en España es el 19
      d.juegos.forEach(function (j) { if (j && j.id === "grand-theft-auto-vi" && j.lanzamiento === "2026-11-18") j.lanzamiento = "2026-11-19"; });
      // País elegido en Latinoamérica: fuera las claves de «Solo» otro país; precios en su moneda
      if (REGION === "latam" && PAIS !== "TODO") {
        var npais = PAIS_INFO[PAIS].n;
        if (d.monedas && d.monedas[PAIS_INFO[PAIS].m]) TASA_PAIS = d.monedas[PAIS_INFO[PAIS].m];
        d.juegos.forEach(function (j) { if (j && j.ofertas) j.ofertas = j.ofertas.filter(function (o) { var c = o.condicion || ""; return !/\bSolo /.test(c) || c.indexOf(npais) >= 0; }); });
        d.juegos = d.juegos.filter(function (j) { return j && j.ofertas && j.ofertas.length; });
      }
      // Skins: solo mercados de compra o cambio de skins (fuera saldos de webs de apuestas y de abrir cajas)
      var MERC_SKINS = /^(dmarket|skinsmonkey|skinflow\.gg|swap\.gg|cs\.trade|shadowpay(\.com)?|qqskins|skinswap|tradeit(\.gg)?|cs\.money|skinport|waxpeer|skinbaron|lis-skins|rapidskins)\b/i;
      d.juegos = d.juegos.filter(function (j) { return !j || j.tipo !== "skins" || MERC_SKINS.test(j.titulo || ""); });
      var avisos = 0;
      d.tiendas = Array.isArray(d.tiendas) ? d.tiendas : [];
      d.juegos = d.juegos.filter(function (j, i) {
        if (!j || !j.titulo || !Array.isArray(j.ofertas)) { avisos++; return false; }
        j.id = j.id || "j" + i;
        j.plataformas = Array.isArray(j.plataformas) ? j.plataformas : [];
        j.ofertas = j.ofertas.filter(function (o) {
          var ok = o && o.tienda && typeof o.precio === "number" && isFinite(o.precio) && o.precio > 0 && o.precio <= 400;
          if (!ok) avisos++;
          if (ok) {
            o.formato = o.formato === "fisico" ? "fisico" : "digital";
            o.stock = o.stock !== false;
            o.estado = o.estado === "usado" ? "usado" : "nuevo";
            if (o.estado === "usado") o.formato = "fisico";
            o.envio = typeof o.envio === "number" && o.envio > 0 ? o.envio : 0;
          }
          return ok;
        });
        j.ofertas.forEach(function (o) { if (o.plataforma && j.plataformas.indexOf(o.plataforma) < 0) j.plataformas.push(o.plataforma); });
        // Playsum: el enlace pasa por nuestro servidor, que le pone el código de partner
        j.ofertas.forEach(function (o) { if (o.tienda === "itad-playsum" && /^https:\/\/itad\.link\//.test(o.url || "")) o.url = "https://pillao-buscador.pillao-bb5842.workers.dev/ir/playsum?u=" + encodeURIComponent(o.url); else if (o.tienda === "itad-nuuvem" && /^https:\/\/itad\.link\//.test(o.url || "")) o.url = "https://pillao-buscador.pillao-bb5842.workers.dev/ir/nuuvem?u=" + encodeURIComponent(o.url); else if (o.tienda === "itad-indiegalastore" && /^https:\/\/itad\.link\//.test(o.url || "")) o.url = "https://pillao-buscador.pillao-bb5842.workers.dev/ir/indiegala?u=" + encodeURIComponent(o.url); });
        return true;
      });
      var conocidas = {};
      d.tiendas.forEach(function (t) { if (t && t.id) { t.tipo = TIPOS[t.tipo] ? t.tipo : "tienda"; t.nombre = t.nombre || t.id; conocidas[t.id] = t; } });
      d.juegos.forEach(function (j) { j.ofertas.forEach(function (o) { if (!conocidas[o.tienda]) { conocidas[o.tienda] = o.tienda === "ubisoft" ? { id: "ubisoft", nombre: "Ubisoft Store", tipo: "oficial" } : /^itad-/.test(o.tienda) ? { id: o.tienda, nombre: o.tienda === "itad-dlgamer" ? "DLGamer" : o.tienda.slice(5), tipo: "revendedor" } : { id: o.tienda, nombre: o.tienda, tipo: "tienda" }; d.tiendas.push(conocidas[o.tienda]); } }); });
      d._avisos = avisos;
      return d;
    }
  return { total: total, porPrecio: porPrecio, ofertasFiltradas: ofertasFiltradas, nActivos: nActivos, fila: fila, esProximo: esProximo, esReciente: esReciente,
    urlsImagen: urlsImagen, normBusq: normBusq, indiceBusq: indiceBusq, notaBusq: notaBusq, parecidos: parecidos, claseTj: claseTj, claseSw: claseSw,
    premio: premio, puntosPremio: puntosPremio, norm: norm, calidadDe: calidadDe, validar: validar, claveTitulo: claveTitulo, claveUnir: claveUnir,
    poner: function (k, v) { if (k === "f") f = v; else if (k === "datos") datos = v; else if (k === "tiendaPorId") tiendaPorId = v; else if (k === "TJ_SUB") TJ_SUB = v; else if (k === "SW_SUB") SW_SUB = v; else if (k === "FIRMA_VER") FIRMA_VER = v; } };
}
