#!/usr/bin/env python3
"""Lote 3 (semana del 7 dic 2026): 21 vídeos «¿Sabías que…?» de Pillao Juegos con el acabado 2D nuevo
(acabado.js + fisica.js, grabados a 60 fps con desenfoque de movimiento: grabar3.sh).
Ningún juego repetido: ni de la lista de subidos a TikTok (80 a 7 dic) ni de render/.
El precio sale de precios.json del día (la oferta más barata con stock, sin segunda mano).
Uso: python3 render/_lote3/generar.py [slug ...]  → escribe render/<slug>/ y render/_lote3/descripciones.md"""
import json, os, sys, glob

AQUI = os.path.dirname(os.path.abspath(__file__)); RENDER = os.path.dirname(AQUI); RAIZ = os.path.dirname(RENDER)
JUEGOS = {}
for f in [os.path.join(RAIZ, "precios.json")] + sorted(glob.glob(os.path.join(RAIZ, "precios-[0-9].json"))):
    for j in json.load(open(f))["juegos"]: JUEGOS[j["id"]] = j
TIENDAS = {t["id"]: t["nombre"] for t in json.load(open(os.path.join(RAIZ, "precios.json"))).get("tiendas", [])}
eur = lambda v: f"{v:.2f}".replace(".", ",")

PAL = {
 "mar": dict(cielo="linear-gradient(180deg,#031726,#0a3a5a 50%,#1f8fb0 92%)", shader=["#031726", "#0a3a5a", "#14607f", "#1f8fb0", "#062438"], acento="#7fe8ff", suelo="#062438"),
 "noche": dict(cielo="linear-gradient(180deg,#05060f,#141a3a 50%,#3a2f5a 85%,#ff8a5a)", shader=["#05060f", "#141a3a", "#3a2f5a", "#ff8a5a", "#0a0d1f"], acento="#ffb36a", suelo="#141626"),
 "fuego": dict(cielo="linear-gradient(180deg,#120606,#3a0f0a 50%,#d9431a 85%,#ffb347)", shader=["#120606", "#3a0f0a", "#8a1f0a", "#d9431a", "#ffb347"], acento="#ffb347", suelo="#2a0f0a"),
 "verde": dict(cielo="linear-gradient(180deg,#0a1a12,#1f4a2f 50%,#9ad08a 92%)", shader=["#0a1a12", "#1f4a2f", "#2f7a4a", "#9ad08a", "#14301f"], acento="#b8ff6a", suelo="#163020"),
 "espacio": dict(cielo="linear-gradient(180deg,#020208,#0f1430 55%,#2a1f55)", shader=["#020208", "#0f1430", "#2a1f55", "#3a6aa8", "#0a0a1a"], acento="#7fd3ff", suelo="#10132a"),
 "terror": dict(cielo="linear-gradient(180deg,#050505,#1a1a1f 50%,#4a4a52 90%)", shader=["#050505", "#1a1a1f", "#2b2b33", "#4a4a52", "#0f0f12"], acento="#e94a4a", suelo="#141418"),
 "neon": dict(cielo="linear-gradient(180deg,#0a0618,#2a0f4a 50%,#d92a8a 90%)", shader=["#0a0618", "#2a0f4a", "#5a1f8a", "#d92a8a", "#1f0a3a"], acento="#ff6ad5", suelo="#1a0a2a"),
 "hielo": dict(cielo="linear-gradient(180deg,#081428,#1c3a68 50%,#8ab8e0 90%)", shader=["#081428", "#1c3a68", "#3a6aa8", "#8ab8e0", "#12284a"], acento="#9fd3ff", suelo="#14284a"),
 "campo": dict(cielo="linear-gradient(180deg,#1a2a4a,#4a7ab8 45%,#f2d9a8 85%)", shader=["#1a2a4a", "#4a7ab8", "#8ab8e0", "#f2d9a8", "#2a3a5a"], acento="#ffd36a", suelo="#3a5a2a"),
 "oro": dict(cielo="linear-gradient(180deg,#120a06,#3a2412 50%,#a8791f 92%)", shader=["#120a06", "#3a2412", "#6b4423", "#a8791f", "#2b1a0e"], acento="#f2c94c", suelo="#24160c"),
 "cielo": dict(cielo="linear-gradient(180deg,#0e2a5a,#3a7bd5 50%,#f2d9a8 92%)", shader=["#0e2a5a", "#3a7bd5", "#8ab8e0", "#f2d9a8", "#1a3a6a"], acento="#ffe14a", suelo="#2a3a5a"),
 "rosa": dict(cielo="linear-gradient(180deg,#1a1040,#4a2a7a 50%,#f2b8d8 92%)", shader=["#1a1040", "#4a2a7a", "#8a4ab8", "#f2b8d8", "#2a1a5a"], acento="#ffd36a", suelo="#2a1a4a"),
}
PLAT_TXT = {"PC": "PC", "PS5": "PS5", "PS4": "PS4", "Xbox Series": "Xbox Series", "Switch": "Switch"}
HASH_PLAT = {"PC": "#pcgaming", "PS5": "#ps5", "PS4": "#ps4", "Xbox Series": "#xbox", "Switch": "#nintendoswitch"}
CLAVE = {"PC": "CLAVE STEAM", "PS5": "CLAVE PSN", "Xbox Series": "CLAVE XBOX"}

def mejor(j, plat=None, excluir=("ebay", "wallapop", "cex", "gameseminuevos", "amazonsegunda", "todoconsolas")):
    o = [x for x in j["ofertas"] if x.get("precio") and x.get("stock", True) is not False and x["tienda"] not in excluir and (not plat or x.get("plataforma") == plat)
         and "segunda" not in (x.get("condicion") or "").lower()]
    o.sort(key=lambda x: x["precio"])
    while len(o) > 1 and o[0]["precio"] < .4 * next((x["precio"] for x in o[1:] if x["tienda"] != o[0]["tienda"]), o[0]["precio"]): o.pop(0)
    return o[0] if o else None

VIDEOS = []
def v(id_, pal, titulo, tituloCaja, escenas, desc, plat=None, titCaja=.11):
    j = JUEGOS[id_]; o = mejor(j, plat); assert o, id_
    p = o.get("plataforma") or "PC"
    J = dict(titulo=titulo, tituloCaja=tituloCaja, titCaja=titCaja, tiendaNombre=TIENDAS.get(o["tienda"], o["tienda"]), precio=o["precio"],
             pvp=max(j.get("pvp") or 0, o.get("regular") or 0) or o["precio"], plat=p, clave=CLAVE.get(p, "CLAVE"))
    VIDEOS.append(dict(slug="v3-" + id_, J=J, pal=pal, escenas=escenas, desc=desc))

S = "P.suelo(PALETA.suelo)"
# ------------------------------------------------------------------------------------------------ 21 historias
v("subnautica", "mar", "Subnautica", "SUBNAUTICA", [
 ("¿Sabías que *Subnautica* pasa casi entero *bajo el agua* de un planeta *alienígena*?", "(lt)=>P.mar(lt,620,'#1f8fb0')+P.planeta(820,330,90,'#7fe8ff','#14607f')+P.astronauta(540,1050+Math.sin(lt*1.5)*30,.9,'#f2f2f7','#ffb347',Math.sin(lt)*8)+P.particulas(lt,18,540,1400,'#cfefff',300)"),
 ("Tu nave se *estrella* en el planeta *4546B*… y tienes que sobrevivir *buceando*.", "(lt)=>P.flash(lt,.2,'#ff8a3d')+P.nave(380+lt*60,500+lt*lt*120,1,'#c9cfe0',1)+P.mar(lt,1150,'#1f8fb0')+P.texto('4546B',300,1400,sg(lt,1,1.4),150,PALETA.acento)"),
 ("Ahí abajo viven los *leviatanes*: bichos de *decenas de metros*.", "(lt)=>P.mar(lt,300,'#0a3a5a')+P.dragon(560+Math.sin(lt)*80,1050,1.6,'#0e2a3a',0,Math.sin(lt*2))+P.astronauta(220,700,.35,'#f2f2f7','#ffb347',0)"),
 ("Lo hizo *Unknown Worlds* y salió completo en *2018*, después de años en *acceso anticipado*.", "(lt)=>P.mar(lt,900,'#1f8fb0')+P.calendario(330,560,'ENE','2018',sg(lt,.1,.5),0)")],
 "Supervivencia bajo el mar de un planeta alienígena: bucea, construye tu base y escapa de los leviatanes.")
v("batman-arkham-knight", "noche", "Batman: Arkham Knight", "BATMAN<br>ARKHAM KNIGHT", [
 ("¿Sabías que en *Arkham Knight* conduces el *Batmóvil* por primera vez en la saga *Arkham*?", "(lt)=>P.edificios('#0b0d1a','#ffd36a',3)+P.carretera(lt*7,'#14161f')+P.velocidad(lt)+P.coche(160+lt*70,1480,1.4,'#5a6078','',true)"),
 ("Y con un botón se convierte en *tanque* para pelear contra drones.", "(lt)=>P.edificios('#0b0d1a','#ffd36a',3)+P.suelo('#14161f')+P.coche(300,1480,1.6,'#5a6078','',true)+P.flash(lt,1.1,'#ffd36a')+P.particulas(lt,30,700,1300,'#ffb347',700)"),
 ("Lo hizo *Rocksteady*, un estudio de *Londres*, y salió en *2015*.", "(lt)=>P.edificios('#0b0d1a','#ffd36a',5)+P.luna(820,520)+P.texto('2015',330,760,sg(lt,.3,.7),220,'#fff')"),
 ("Cierra la trilogía que empezó con *Arkham Asylum* en *2009*.", "(lt)=>P.edificios('#0b0d1a','#ffd36a',2)+P.manicomio(540,1500,1,lt)+P.texto('2009',330,640,sg(lt,.4,.8),200,PALETA.acento)")],
 "El final de la trilogía Arkham: Gotham entera para ti, con el Batmóvil y el sistema de combate más pulido de la saga.")
v("monster-hunter-wilds", "fuego", "Monster Hunter Wilds", "MONSTER HUNTER<br>WILDS", [
 ("¿Sabías que *Monster Hunter Wilds* vendió *8 millones* de copias en sus *tres primeros días*?", "(lt)=>P.colinas('#3a1f12',1250,lt*15)+P.suelo('#2a140a')+P.cifra(lt,8,0,640,'','M',260,PALETA.acento,.2,1.6)+P.dino(560,1500,1.2,'#6b3a1f',Math.max(0,Math.sin(lt*3)))"),
 ("Es el estreno *más rápido* de la historia de *Capcom*.", "(lt)=>P.colinas('#3a1f12',1250,lt*15)+P.suelo('#2a140a')+P.copa(540,780,1.1)+P.destellos(lt,10,'#ffe14a')"),
 ("Cazas monstruos *gigantes*… y con sus restos te fabricas *armas y armaduras*.", "(lt)=>P.suelo('#2a140a')+P.dragon(640,1250,1.3,'#5a2a14',sg(lt,.8,1.4),Math.sin(lt*3))+P.persona(220,1500,.8,'enfadado','#f0c39a','#8a6a3a','#3a2a1f',1)+P.espada(330,1180,.7,-40+Math.sin(lt*4)*20)"),
 ("Salió en *febrero de 2025* y te mueves a lomos de un *seikret*, una especie de *ave gigante*.", "(lt)=>P.colinas('#3a1f12',1250,lt*40)+P.suelo('#2a140a')+P.calendario(330,520,'FEB','2025',sg(lt,.1,.5),0)+P.caballo(540,1500,1,'#c9a24a',lt*6)")],
 "Caza monstruos gigantes en tierras salvajes y fabrícate el equipo con sus restos, solo o con amigos.")
v("mass-effect-legendary-edition", "espacio", "Mass Effect Legendary Edition", "MASS EFFECT<br>LEGENDARY EDITION", [
 ("¿Sabías que en *Mass Effect* tus decisiones del *primer* juego se arrastran hasta el *tercero*?", "(lt)=>P.estrellas(120)+P.planeta(800,500,120,'#3a6aa8','#141a3a',true)+[1,2,3].map(i=>P.chip(String(i),130+(i-1)*300,980,sg(lt,.2+i*.3,.6+i*.3),PALETA.acento,'#0a0a1a',120)).join('')"),
 ("Si un compañero *muere*… en la siguiente parte *no vuelve*.", "(lt)=>P.estrellas(100)+P.suelo(PALETA.suelo)+P.persona(380,1500,.9,'feliz','#f0c39a','#3a4a6a','#3a2a1f',1)+`<div style=\"position:absolute;inset:0;left:540px;background:#000;opacity:${sg(lt,1.2,2)*.85}\"></div>`+P.persona(700,1500,.9,'sorpresa','#c9a27a','#6a3a3a','#14121c',0)"),
 ("La *Legendary Edition* junta los *tres* juegos remasterizados, y salió en *2021*.", "(lt)=>P.estrellas(100)+[1,2,3].map(i=>P.chip('ME'+i,130+(i-1)*290,760,sg(lt,.2+i*.25,.6+i*.25),PALETA.acento,'#0a0a1a',96)).join('')+P.texto('2021',360,1180,sg(lt,1.2,1.6),180,'#fff')"),
 ("Lo hizo *BioWare*, un estudio de *Canadá*.", "(lt)=>P.estrellas(140)+P.nave(540+Math.sin(lt)*40,900,1.3,'#c9cfe0',1)")],
 "La trilogía espacial completa y remasterizada, donde cada decisión que tomas te sigue de un juego al siguiente.")
v("mortal-kombat-1", "fuego", "Mortal Kombat 1", "MORTAL<br>KOMBAT 1", [
 ("¿Sabías que *Mortal Kombat* ayudó a crear las *edades recomendadas* de los videojuegos?", "(lt)=>P.suelo(PALETA.suelo)+P.chip('+18',330,700,sg(lt,.3,.7),'#e94a4a','#fff',200)+P.particulas(lt,20,540,800,'#ffb347',500)"),
 ("Sus *fatalities* fueron tan polémicos que en *1994* nació la *ESRB*, el sistema de clasificación de Estados Unidos.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(300,1500,1,'enfadado','#f0c39a','#d9b23a','#14121c',1)+P.persona(780,1500,1,'sorpresa','#c9a27a','#3a5ad8','#14121c',0)+P.flash(lt,1.3,'#e94a4a')+P.texto('1994',360,560,sg(lt,1.6,2),180,PALETA.acento)"),
 ("La saga nació en las *recreativas* en *1992*.", "(lt)=>P.suelo(PALETA.suelo)+P.maquina(540,1500,sg(lt,.2,.6),'#e94a4a')+P.texto('1992',360,560,sg(lt,.6,1),180,'#fff')"),
 ("Y *Mortal Kombat 1* (*2023*) reinicia todo el universo. Lo hizo *NetherRealm*, de *Chicago*.", "(lt)=>P.suelo(PALETA.suelo)+P.edificios('#1a0a0a','#ffb347',6)+P.calendario(330,560,'SEP','2023',sg(lt,.1,.5),0)")],
 "La saga de lucha más brutal vuelve a empezar: un universo nuevo, luchadores de siempre y sus fatalities.", plat="Xbox Series")
v("deep-rock-galactic", "oro", "Deep Rock Galactic", "DEEP ROCK<br>GALACTIC", [
 ("¿Sabías que en *Deep Rock Galactic* eres un *enano minero*… en el *espacio*?", "(lt)=>P.estrellas(80)+P.planeta(780,520,140,'#a8791f','#3a2412')+P.persona(400,1500,.9,'feliz','#f0c39a','#d98a1f','#a8541f',1)"),
 ("Bajáis *cuatro* jugadores a cuevas que se generan *al azar*: nunca son iguales.", "(lt)=>P.suelo('#24160c')+P.montana(200,1500,500,800,'#3a2412')+P.montana(860,1500,600,700,'#2b1a0e')+[0,1,2,3].map(i=>P.persona(180+i*230,1500,.6,'feliz','#f0c39a',['#d98a1f','#3a7bd5','#2fb36e','#e94a63'][i],'#a8541f',i%2)).join('')"),
 ("Y el saludo de los mineros es famoso: *¡Rock and Stone!*", "(lt)=>P.suelo('#24160c')+P.bocadillo('¡ROCK AND STONE!',180,700,sg(lt,.2,.5),720)+P.particulas(lt,26,540,1300,'#f2c94c',600)+P.flash(lt,.3,'#f2c94c')"),
 ("Lo hizo *Ghost Ship Games*, un estudio de *Dinamarca*, y salió en *2020*.", "(lt)=>P.suelo('#24160c')+P.texto('2020',330,760,sg(lt,.3,.7),220,'#fff')+P.lluviaLadrillos(lt,8,['#a8791f','#6b4423','#f2c94c'])")],
 "Cooperativo de enanos mineros en el espacio: cuevas destructibles, bichos alienígenas y mucho ¡Rock and Stone!")
v("overcooked-2", "campo", "Overcooked! 2", "OVERCOOKED!<br>2", [
 ("¿Sabías que *Overcooked* lo hizo un estudio de *solo dos personas*?", "(lt)=>P.suelo('#3a5a2a')+[0,1].map(i=>P.persona(360+i*360,1500,.95,'feliz','#f0c39a',['#3a7bd5','#e94a63'][i],'#3a2a1f',i)).join('')+P.cifra(lt,2,0,600,'','',260,PALETA.acento,.2,1)"),
 ("Se llama *Ghost Town Games* y es del *Reino Unido*.", "(lt)=>P.suelo('#3a5a2a')+P.casita(330,1500,1.3,'#f2c4a6','#c94a4a')+P.texto('UK',700,700,sg(lt,.4,.8),160,PALETA.acento)"),
 ("Cocináis hasta *cuatro* en la misma cocina… y la cocina se *mueve*: en camiones, en globos, entre lava.", "(lt)=>P.carretera(lt*5)+P.camion(320+Math.sin(lt*2)*30,1480,1.3,'#e94a4a','#e9e4da',false,'COCINA')+P.pizza(760,800+Math.sin(lt*4)*40,.8)"),
 ("Salió en *2018* y es de los mejores juegos para jugar en *sofá* con amigos.", "(lt)=>P.suelo('#3a5a2a')+P.texto('2018',330,700,sg(lt,.3,.7),220,'#fff')+P.pizza(540,1150,1.1)")],
 "El caos de cocinar en equipo: hasta cuatro cocineros, cocinas imposibles y pedidos que no paran.")
v("god-of-war", "hielo", "God of War", "GOD OF<br>WAR", [
 ("¿Sabías que *God of War* (*2018*) está grabado como un *único plano*, sin *cortes* de cámara?", "(lt)=>P.montana(240,1500,600,800,'#3a6aa8')+P.montana(820,1500,500,600,'#1c3a68')+P.suelo('#14284a')+`<div style=\"position:absolute;left:340px;top:640px;width:400px;height:300px;border:10px solid #fff;border-radius:20px;opacity:${sg(lt,.3,.7)}\"></div>`+P.texto('1 PLANO',345,1000,sg(lt,.8,1.2),110,PALETA.acento)"),
 ("*Kratos* deja Grecia y viaja con su hijo *Atreus* a la *mitología nórdica*.", "(lt)=>P.montana(540,1500,900,900,'#1c3a68')+P.suelo('#14284a')+P.persona(420,1500,1.1,'enfadado','#e8d8c8','#5a3a22','#f2f2f7',1)+P.persona(620,1500,.7,'feliz','#f0c39a','#3a5a2a','#a8541f',0)+[...Array(30)].map((_,i)=>`<i style=\"position:absolute;left:${(i*97+lt*40)%1080}px;top:${(i*131+lt*160)%1500}px;width:6px;height:6px;border-radius:50%;background:#fff;opacity:.7\"></i>`).join('')"),
 ("Lo hizo *Santa Monica Studio* y ganó el *juego del año* en *The Game Awards 2018*.", "(lt)=>P.suelo('#14284a')+P.copa(540,780,1.2)+P.destellos(lt,12,'#ffe14a')"),
 ("Salió en *PS4* y en *2022* llegó a *PC*.", "(lt)=>P.suelo('#14284a')+P.texto('2018',140,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2022',560,1000,sg(lt,1.2,1.6),200,PALETA.acento)")],
 "Kratos y su hijo Atreus en la mitología nórdica: una aventura de acción contada en un único plano de cámara.")
v("little-nightmares", "terror", "Little Nightmares", "LITTLE<br>NIGHTMARES", [
 ("¿Sabías que la protagonista de *Little Nightmares* es una niña con *impermeable amarillo* llamada *Six*?", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,.6,'sorpresa','#f0c39a','#f2c94c','#14121c',0)+P.lluvia(lt)"),
 ("Está atrapada en *Las Fauces*, un barco enorme lleno de *monstruos* que *comen sin parar*.", "(lt)=>P.mar(lt,1380,'#14121c')+P.barcoVapor(540,1380,1.3,lt)+P.luna(820,480)"),
 ("Todo es *gigante* a su lado: las sillas, las mesas… y los cocineros.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(700,1500,1.7,'enfadado','#c9a27a','#e9e4da','#14121c',0)+P.persona(260,1500,.45,'sorpresa','#f0c39a','#f2c94c','#14121c',1)"),
 ("Lo hizo *Tarsier Studios*, un estudio de *Suecia*, y salió en *2017*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2017',330,760,sg(lt,.3,.7),220,'#fff')+P.lluvia(lt)")],
 "Un cuento de terror en miniatura: Six huye de Las Fauces, un barco lleno de monstruos gigantes.")
v("bioshock-infinite", "cielo", "BioShock Infinite", "BIOSHOCK<br>INFINITE", [
 ("¿Sabías que *BioShock Infinite* pasa en *Columbia*, una ciudad que *flota en el cielo*?", "(lt)=>[0,1,2,3].map(i=>P.nube(-100+i*320+Math.sin(lt+i)*40,1200+i*40,2.4)).join('')+P.castillo(380,900+Math.sin(lt)*20,.9,'#d9c8a8','#3a7bd5')+P.texto('1912',360,520,sg(lt,.4,.8),180,'#fff')"),
 ("Estamos en *1912*, y vas a rescatar a *Elizabeth*, que puede abrir *desgarros* a otros mundos.", "(lt)=>[0,1,2].map(i=>P.nube(i*380,1300,2.2)).join('')+P.persona(540,1300,1,'sorpresa','#f0c39a','#3a7bd5','#3a2a1f',0)+P.orbe(780,860,90*sg(lt,.8,1.4),'#7fd3ff',lt)"),
 ("Te mueves entre edificios colgado de *raíles* en el aire.", "(lt)=>[0,1,2].map(i=>P.nube(i*380,1300,2.2)).join('')+`<div style=\"position:absolute;left:-40px;right:-40px;top:900px;height:10px;background:#3a2a1f;transform:rotate(-8deg)\"></div>`+P.persona(200+lt*120,980-lt*17,.6,'feliz','#f0c39a','#5a3a22','#3a2a1f',1)"),
 ("Lo dirigió *Ken Levine* en *Irrational Games* y salió en *2013*.", "(lt)=>P.nube(200,1200,2.5)+P.texto('2013',330,760,sg(lt,.3,.7),220,'#fff')")],
 "Una ciudad que flota en el cielo de 1912, Elizabeth y sus desgarros a otros mundos: un clásico de la acción con historia.")
v("far-cry-6", "fuego", "Far Cry 6", "FAR CRY<br>6", [
 ("¿Sabías que en *Far Cry 6* el villano lo interpreta *Giancarlo Esposito*, el *Gus Fring* de *Breaking Bad*?", "(lt)=>P.suelo(PALETA.suelo)+P.palmera(160,900,Math.sin(lt)*4)+P.palmera(920,800,-Math.sin(lt)*4)+P.persona(540,1500,1.2,'enfadado','#8a5a3a','#e9e4da','#14121c',0)"),
 ("Hace de *Antón Castillo*, el dictador de *Yara*, una isla del *Caribe* inspirada en *Cuba*.", "(lt)=>P.mar(lt,1250,'#1f7fb8')+P.arena(1450)+P.palmera(200,700,Math.sin(lt)*4)+P.palmera(860,600,-Math.sin(lt)*4)+P.texto('YARA',360,640,sg(lt,.4,.8),170,PALETA.acento)"),
 ("Y uno de tus compañeros es *Guapo*, un *cocodrilo*.", "(lt)=>P.suelo(PALETA.suelo)+P.dino(540,1500,1,'#4f8a3c',Math.max(0,Math.sin(lt*4)))+P.texto('GUAPO',360,700,sg(lt,.5,.9),150,PALETA.acento)"),
 ("Lo hizo *Ubisoft* y salió en *2021*. Y aquí todo *vuela por los aires*.", "(lt)=>P.suelo(PALETA.suelo)+P.derrumbe(400,280,12,lt-.6)+P.flash(lt,.6,'#ffb347')")],
 "Revolución en Yara, una isla caribeña bajo el dictador Antón Castillo: mundo abierto, armas caseras y un cocodrilo de compañero.")
v("dead-cells", "neon", "Dead Cells", "DEAD<br>CELLS", [
 ("¿Sabías que en *Dead Cells* no eres una persona, sino un *montón de células* que se mete en un *cuerpo*?", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,1,'feliz','#c9cfe0','#3a2a5a','#14121c',0)+[...Array(14)].map((_,i)=>`<i style=\"position:absolute;left:${500+Math.cos(i+lt*2)*120*sg(lt,0,1)}px;top:${1050+Math.sin(i*1.7+lt*2)*120*sg(lt,0,1)}px;width:26px;height:26px;border-radius:50%;background:#7fe0c9;box-shadow:0 0 14px #7fe0c9\"></i>`).join('')"),
 ("Cada vez que *mueres*, el castillo *cambia* y empiezas de *cero*.", "(lt)=>P.castillo(540,1500,1.1,'#2a1f55','#ff6ad5')+P.flash(lt,1,'#fff')+P.texto('0',470,600,sg(lt,1.2,1.5),260,PALETA.acento)"),
 ("Lo hizo *Motion Twin*, un estudio de *Burdeos*, en *Francia*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('FRANCIA',260,700,sg(lt,.3,.7),150,PALETA.acento)+P.edificios('#1a0a2a','#ff6ad5',4,.6)"),
 ("Salió completo en *2018* y ha vendido *millones* de copias.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2018',330,760,sg(lt,.3,.7),220,'#fff')+P.espada(540,1150,1,-30+Math.sin(lt*3)*20)")],
 "Acción roguelite en un castillo que cambia cada vez que mueres: rápido, difícil y muy rejugable.")
v("slime-rancher", "rosa", "Slime Rancher", "SLIME<br>RANCHER", [
 ("¿Sabías que en *Slime Rancher* tienes una *granja de slimes* en un planeta lejano?", "(lt)=>P.colinas('#2f7a4a',1250,lt*10)+P.suelo('#2f7a4a')+[0,1,2,3,4].map(i=>`<div style=\"position:absolute;left:${140+i*180}px;top:${1380-Math.abs(Math.sin(lt*3+i))*120}px;width:120px;height:110px;border-radius:60px 60px 40px 40px;background:${['#ff7ab6','#7fd3ff','#ffd36a','#b8ff6a','#c9a2ff'][i]};box-shadow:inset -12px -10px 0 rgba(0,0,0,.15)\"></div>`).join('')"),
 ("Les das de comer… y sueltan unas *gemas*, los *plorts*, que *vendes* por dinero.", "(lt)=>P.suelo('#2f7a4a')+[0,1,2].map(i=>P.chip('◆',300+i*180,1100-sg(lt,.4+i*.3,.9+i*.3)*200,sg(lt,.4+i*.3,.9+i*.3),'#ff7ab6','#fff',80)).join('')+P.billete(760,900,sg(lt,1.4,1.8),8)"),
 ("Pero si un slime se come el plort de *otro*… se convierte en un *híbrido*.", "(lt)=>P.suelo('#2f7a4a')+`<div style=\"position:absolute;left:390px;top:1150px;width:300px;height:260px;border-radius:150px 150px 90px 90px;background:linear-gradient(90deg,#ff7ab6,#7fd3ff);transform:scale(${.6+sg(lt,.5,1)*.4})\"></div>`"),
 ("Lo hizo *Monomi Park* y salió en *2017*.", "(lt)=>P.colinas('#2f7a4a',1250,lt*10)+P.suelo('#2f7a4a')+P.texto('2017',330,760,sg(lt,.3,.7),220,'#fff')")],
 "Una granja de slimes adorables en un planeta lejano: cuídalos, recoge sus plorts y amplía tu rancho.")
v("outer-wilds", "espacio", "Outer Wilds", "OUTER<br>WILDS", [
 ("¿Sabías que en *Outer Wilds* el *sol explota* a los *22 minutos*… y vuelves a empezar?", "(lt)=>P.estrellas(140)+P.sol(540,900,110+sg(lt,1.5,2.6)*500,'#ffb347')+P.reloj(540,1450,lt*2,90)+P.texto('22:00',380,500,sg(lt,.2,.6),110,PALETA.acento)"),
 ("Lo único que te llevas de cada vuelta es lo que has *aprendido*.", "(lt)=>P.estrellas(140)+P.libroAbierto(270,900,1,sg(lt,.2,.7),'#3a2433')+P.planeta(820,520,80,'#8ab8e0','#2a1f55')"),
 ("Empezó como el proyecto de *máster* de su director, *Alex Beachum*.", "(lt)=>P.estrellas(100)+P.persona(540,1500,1,'feliz','#f0c39a','#3a5a2a','#3a2a1f',0)+P.libroAbierto(380,700,.6,sg(lt,.4,.8),'#2a1f55')"),
 ("Lo hizo *Mobius Digital* y salió en *2019*.", "(lt)=>P.estrellas(140)+P.cohete(540,1100+Math.sin(lt*2)*30,1,1)+P.texto('2019',330,560,sg(lt,.3,.7),200,'#fff')")],
 "Un sistema solar atrapado en un bucle de 22 minutos: explora planetas y descubre por qué explota el sol.")
v("fallout-4", "fuego", "Fallout 4", "FALLOUT<br>4", [
 ("¿Sabías que en *Fallout 4* te *congelan* en un refugio… y despiertas *210 años* después?", "(lt)=>P.suelo(PALETA.suelo)+`<div style=\"position:absolute;left:340px;top:700px;width:400px;height:700px;border-radius:200px 200px 30px 30px;background:linear-gradient(180deg,#9fd3ff55,#1c3a6855);border:8px solid #c9cfe0\"></div>`+P.persona(540,1360,.9,'sorpresa','#c9e0ff','#3a5ad8','#3a2a1f',0)+P.cifra(lt,210,0,540,'',' AÑOS',150,PALETA.acento,.4,2)"),
 ("Todo empieza el día en que caen las *bombas* sobre *Boston*.", "(lt)=>P.edificios('#1a0a0a','#ffb347',3)+P.suelo(PALETA.suelo)+P.derrumbe(380,300,13,lt-.8)+P.flash(lt,.7,'#fff')"),
 ("Tu primer compañero es un perro… que en español se llama *Albóndiga*.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(380,1500,1,'feliz','#f0c39a','#3a5ad8','#3a2a1f',1)+P.perro(720,1500,1,'#a8693a',lt,-1)+P.texto('ALBÓNDIGA',300,700,sg(lt,.8,1.2),110,PALETA.acento)"),
 ("Lo hizo *Bethesda* y salió en *2015*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2015',330,760,sg(lt,.3,.7),220,'#fff')+P.particulas(lt,22,540,1300,'#ffb347',500)")],
 "El yermo de Boston 210 años después de las bombas: construye asentamientos, busca a tu hijo y explora con Albóndiga.")
v("the-last-of-us-part-i", "verde", "The Last of Us Part I", "THE LAST OF US<br>PART I", [
 ("¿Sabías que el hongo de *The Last of Us*, el *Cordyceps*, *existe de verdad*?", "(lt)=>P.suelo('#163020')+P.hongo(480,1500,1.3,sg(lt,.2,1.6))+P.lupa(780,900,1,-30)"),
 ("En la vida real infecta a *hormigas* y les controla el cuerpo… por suerte, *no a personas*.", "(lt)=>P.suelo('#163020')+[0,1,2,3,4].map(i=>`<div style=\"position:absolute;left:${200+i*150+Math.sin(lt*3+i)*10}px;top:1420px;width:70px;height:30px;border-radius:15px;background:#14121c\"></div>`).join('')+P.texto('🐜',440,800,sg(lt,.3,.7),220,'#fff')"),
 ("*Joel* y *Ellie* cruzan unos *Estados Unidos* destrozados veinte años después del brote.", "(lt)=>P.edificios('#1f3a2a','#9ad08a',4)+P.suelo('#163020')+P.persona(420+lt*30,1500,1,'enfadado','#f0c39a','#3a4a6a','#5a3a22',1)+P.persona(600+lt*30,1500,.75,'feliz','#f0c39a','#8a3a3a','#5a3a22',1)"),
 ("Lo hizo *Naughty Dog*: este *remake* salió en *2022* y llegó a *PC* en *2023*.", "(lt)=>P.suelo('#163020')+P.texto('2022',140,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2023',560,1000,sg(lt,1.2,1.6),200,PALETA.acento)")],
 "Joel y Ellie atraviesan unos Estados Unidos destrozados por el Cordyceps: el remake del clásico de Naughty Dog.")
v("lies-of-p", "oro", "Lies of P", "LIES<br>OF P", [
 ("¿Sabías que *Lies of P* es la historia de *Pinocho*… convertida en un juego *de terror y espadas*?", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,1.1,'feliz','#e9d0a8','#3a2412','#14121c',0)+`<div style=\"position:absolute;left:575px;top:1085px;width:${30+sg(lt,1,2)*120}px;height:16px;border-radius:8px;background:#e9d0a8\"></div>`"),
 ("Aquí, cada vez que *mientes* o dices la *verdad*, cambia el *final* que vas a ver.", "(lt)=>P.suelo(PALETA.suelo)+P.balanza(540,900,lt,Math.sin(lt*1.5)*.6)+P.chip('VERDAD',120,1250,sg(lt,.3,.6),'#2fb36e','#fff',60)+P.chip('MENTIRA',640,1250,sg(lt,.6,.9),'#e94a4a','#fff',60)"),
 ("Pasa en *Krat*, una ciudad inspirada en la Europa de finales del *siglo XIX*.", "(lt)=>P.edificios('#24160c','#f2c94c',4)+P.lluvia(lt)+P.suelo(PALETA.suelo)"),
 ("Lo hizo *Round8 Studio*, de *Corea del Sur*, y salió en *2023*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2023',330,760,sg(lt,.3,.7),220,'#fff')+P.espada(540,1150,1,-30+Math.sin(lt*3)*20,'#f2c94c')")],
 "Pinocho como nunca lo habías visto: un soulslike oscuro en la ciudad de Krat, donde tus mentiras cambian el final.")
v("black-myth-wukong", "oro", "Black Myth: Wukong", "BLACK MYTH<br>WUKONG", [
 ("¿Sabías que *Black Myth: Wukong* se basa en una novela china del *siglo XVI*, *Viaje al Oeste*?", "(lt)=>P.montana(260,1500,600,900,'#3a2412','#e9dcb8')+P.montana(820,1500,500,700,'#2b1a0e','#e9dcb8')+P.libroAbierto(270,800,1,sg(lt,.3,.8),'#7a2a2a')"),
 ("Eres el *Rey Mono*, que pelea con un *bastón* que se *estira* a voluntad.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(380,1500,1.1,'enfadado','#c9a27a','#a8541f','#5a3a22',1)+`<div style=\"position:absolute;left:450px;top:1180px;width:${120+sg(lt,.6,1.3)*480}px;height:22px;border-radius:11px;background:linear-gradient(90deg,#f2c94c,#a8791f)\"></div>`"),
 ("Vendió más de *10 millones* de copias en sus *tres primeros días*.", "(lt)=>P.suelo(PALETA.suelo)+P.cifra(lt,10,0,640,'+','M',240,PALETA.acento,.2,1.6)+P.destellos(lt,10,'#ffe14a')"),
 ("Lo hizo *Game Science*, un estudio *chino*, y salió en *2024*.", "(lt)=>P.montana(540,1500,900,900,'#3a2412','#e9dcb8')+P.texto('2024',330,600,sg(lt,.3,.7),220,'#fff')")],
 "La leyenda del Rey Mono en un juego de acción espectacular, basado en la novela clásica Viaje al Oeste.", plat="PS5")
v("prey", "espacio", "Prey", "PREY", [
 ("¿Sabías que en *Prey* los enemigos se pueden convertir en *cualquier objeto*… como una *taza*?", "(lt)=>P.suelo(PALETA.suelo)+`<div style=\"position:absolute;left:470px;top:${1300}px;width:140px;height:160px;border-radius:0 0 30px 30px;background:#e9e4da;opacity:${1-sg(lt,1.4,1.7)}\"></div>`+`<div style=\"position:absolute;left:420px;top:1220px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,#14121c,#14121c 50%,transparent 70%);opacity:${sg(lt,1.4,1.8)};transform:scale(${sg(lt,1.4,1.8)})\"></div>`"),
 ("Se llaman *Mimics*, y nunca sabes si la silla de al lado es una silla… o *no*.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(300,1500,1,'sorpresa','#f0c39a','#3a4a6a','#3a2a1f',1)+P.mancha(760,1350,1,'#14121c',lt)"),
 ("Pasa en *Talos I*, una estación espacial, y tienes un arma que dispara *espuma* para escalar paredes.", "(lt)=>P.estrellas(120)+P.planeta(820,520,130,'#3a6aa8','#141a3a')+P.nave(380,900,1.4,'#c9cfe0',0)"),
 ("Lo hizo *Arkane Studios*, en *Austin*, y salió en *2017*.", "(lt)=>P.estrellas(100)+P.texto('2017',330,760,sg(lt,.3,.7),220,'#fff')")],
 "Terror y ciencia ficción en la estación Talos I, donde cualquier objeto puede ser un alienígena disfrazado.")
v("kenshi", "campo", "Kenshi", "KENSHI", [
 ("¿Sabías que *Kenshi* lo programó prácticamente *una sola persona*, *Chris Hunt*, durante unos *12 años*?", "(lt)=>P.arena(1500,'#d9b88a')+P.persona(540,1500,1,'feliz','#f0c39a','#3a4a6a','#3a2a1f',0)+P.cifra(lt,12,0,620,'',' AÑOS',200,PALETA.acento,.4,1.8)"),
 ("Empiezas *sin nada*, en un desierto enorme, y puedes ser *lo que quieras*: comerciante, ladrón o esclavo.", "(lt)=>P.arena(1500,'#d9b88a')+P.cactus(200,260)+P.cactus(880,200)+P.persona(540,1500,.8,'sorpresa','#f0c39a','#c9b58a','#3a2a1f',0)+P.sol(820,520)"),
 ("Si pierdes un *brazo* en combate… te puedes poner uno *robótico*.", "(lt)=>P.arena(1500,'#d9b88a')+P.persona(540,1500,1,'enfadado','#f0c39a','#3a4a6a','#3a2a1f',0)+`<div style=\"position:absolute;left:640px;top:1150px;width:150px;height:36px;border-radius:12px;background:linear-gradient(90deg,#c9cfe0,#6a7390);opacity:${sg(lt,.8,1.2)}\"></div>`"),
 ("Salió en *2018* después de años en *acceso anticipado*.", "(lt)=>P.arena(1500,'#d9b88a')+P.texto('2018',330,760,sg(lt,.3,.7),220,'#fff')")],
 "Un mundo abierto de arena sin héroes: empiezas sin nada y decides si serás comerciante, mercenario o líder de tu propia ciudad.")
v("alan-wake-2", "terror", "Alan Wake 2", "ALAN WAKE<br>2", [
 ("¿Sabías que *Alan Wake 2* salió *13 años* después del primero?", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2,3].map(i=>P.arbol(140+i*260,500+(i%2)*200,'#1f2a22')).join('')+P.cifra(lt,13,0,620,'',' AÑOS',220,PALETA.acento,.3,1.6)"),
 ("Esta vez hay *dos protagonistas*: el escritor *Alan Wake* y la agente del *FBI* *Saga Anderson*.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(340,1500,1,'sorpresa','#f0c39a','#4a3a2a','#3a2a1f',1)+P.persona(740,1500,1,'enfadado','#c9a27a','#2a2a3a','#14121c',0)+P.lluvia(lt)"),
 ("Y mezcla el juego con escenas grabadas con *actores reales*.", "(lt)=>P.suelo(PALETA.suelo)+`<div style=\"position:absolute;left:240px;top:700px;width:600px;height:400px;border-radius:18px;background:#000;border:8px solid #2b2b33;box-shadow:0 0 60px rgba(255,255,255,.15)\"></div>`+P.flash(lt,.5,'#fff')"),
 ("Lo hizo *Remedy*, un estudio de *Finlandia*, y salió en *2023*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2023',330,760,sg(lt,.3,.7),220,'#fff')+P.lluvia(lt)")],
 "Terror de supervivencia con dos protagonistas, Alan Wake y Saga Anderson, en el pueblo de Bright Falls.", plat="Xbox Series")
def html(v):
    J = {k: x for k, x in v["J"].items() if x is not None}
    esc = ",\n".join("{f:%s, p:%s}" % (json.dumps(f, ensure_ascii=False), p) for f, p in v["escenas"])
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{v['slug']}</title></head><body>
<script src="kit.js"></script>
<script src="historia.js"></script>
<script src="piezas2.js"></script>
<script src="fisica.js"></script>
<script>
const PALETA={json.dumps(PAL[v['pal']], ensure_ascii=False)};
const JUEGO={json.dumps(J, ensure_ascii=False)};
const ESC0=0;
const ESCENAS=[
{esc}
];
montar(); iniciar();
</script>
<script src="acabado.js"></script>
</body></html>
"""

def descripcion(v):
    J = v["J"]; t = J["titulo"]; pr = eur(J["precio"]) + " €"
    return "\n\n".join([t, f"🔥 CHOLLO DE HOY: {t} para {PLAT_TXT.get(J['plat'], J['plat'])} a solo {pr} en {J['tiendaNombre']}. 🎮", v["desc"],
        "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
        "💸 ¿Quieres saber dónde está más barato cualquier juego? Compáralos en Pillao, el mejor comparador de precios de videojuegos.",
        "📲 Y en mi Telegram te aviso de las ofertas en cuanto salen, para que no se te escape ninguna.", "Los dos enlaces están en mi bio 👆",
        "¿Lo tienes ya o te lo vas a pillar? Cuéntamelo en los comentarios 👇\n#chollo #ofertas #videojuegos " + HASH_PLAT.get(J["plat"], "#gaming") + " #gaming #juegosbaratos #chollosgaming #gamer #fyp #parati"])

if __name__ == "__main__":
    solo = sys.argv[1:]
    assert len(VIDEOS) == 21, len(VIDEOS)
    DIAS = ["Lunes 7/12", "Martes 8/12", "Miércoles 9/12", "Jueves 10/12", "Viernes 11/12", "Sábado 12/12", "Domingo 13/12"]
    md = ["# Vídeos de Pillao Juegos (7/12 – 13/12), acabado nuevo\n"]
    for i, x in enumerate(VIDEOS):
        if i % 3 == 0: md.append(f"\n## {DIAS[i // 3]}\n")
        md.append(f"\n**{i % 3 + 1}. {x['slug']}.mp4**\n\n```\n{descripcion(x)}\n```\n")
    for x in VIDEOS:
        if solo and x["slug"] not in solo: continue
        d = os.path.join(RENDER, x["slug"]); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(html(x))
        open(os.path.join(d, "render.sh"), "w").write(f"#!/bin/bash\nset -eu\nbash ../_comun/grabar3.sh {x['slug']}\n")
    open(os.path.join(AQUI, "lista.json"), "w").write(json.dumps([x["slug"] for x in VIDEOS]))
    open(os.path.join(AQUI, "descripciones.md"), "w").write("".join(md))
    for x in VIDEOS: print(x["slug"], eur(x["J"]["precio"]), x["J"]["tiendaNombre"], x["J"]["plat"], "pvp", x["J"]["pvp"])
