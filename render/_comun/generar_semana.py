#!/usr/bin/env python3
"""Genera los proyectos de vídeo de la semana (render/<slug>/index.html + render.sh) para Juegos, Bloques y Cartas.
Cada vídeo: JUEGO (datos y precio), PALETA y ESCENAS (frase + dibujo animado con kit.js, historia.js y piezas2.js).
Uso: python3 render/_comun/generar_semana.py  → escribe las carpetas y render/semana.json con la lista."""
import json, os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

# ---------------- paletas ----------------
PAL = {
 "bloques": dict(cielo="linear-gradient(180deg,#140f2a,#2a1f55 45%,#c23a2e 85%,#ffcf3a)", shader=["#140f2a", "#2a1f55", "#c23a2e", "#ffcf3a", "#2b6fe3"], acento="#ffcf3a", suelo="#22183a"),
 "pokemon": dict(cielo="linear-gradient(180deg,#14203f,#2b4dbf 45%,#f2c94c 90%)", shader=["#14203f", "#2b4dbf", "#3a7bd5", "#f2c94c", "#e94a63"], acento="#ffe14a", suelo="#1b2550"),
 "starwars": dict(cielo="linear-gradient(180deg,#05060f,#121a3a 55%,#2a2f5a)", shader=["#05060f", "#121a3a", "#2a2f5a", "#4a5aa8", "#0a0d1f"], acento="#9fd3ff", suelo="#1a1d33"),
 "marvel": dict(cielo="linear-gradient(180deg,#140814,#4a0f1f 50%,#c2182e 90%)", shader=["#140814", "#4a0f1f", "#c2182e", "#1f3a8a", "#2b0a14"], acento="#ff5a6a", suelo="#1f0a14"),
 "disney": dict(cielo="linear-gradient(180deg,#1a1040,#4a2a7a 50%,#f2b8d8 92%)", shader=["#1a1040", "#4a2a7a", "#8a4ab8", "#f2b8d8", "#2a1a5a"], acento="#ffd36a", suelo="#2a1a4a"),
 "verde": dict(cielo="linear-gradient(180deg,#0a1a12,#1f4a2f 50%,#9ad08a 92%)", shader=["#0a1a12", "#1f4a2f", "#2f7a4a", "#9ad08a", "#14301f"], acento="#b8ff6a", suelo="#163020"),
 "motor": dict(cielo="linear-gradient(180deg,#0e0e14,#2b2b38 55%,#ff6a1f 95%)", shader=["#0e0e14", "#2b2b38", "#4a4a5a", "#ff6a1f", "#1a1a22"], acento="#ff8a2a", suelo="#1d1d26"),
 "cartas": dict(cielo="linear-gradient(180deg,#0d1030,#2b1f6a 45%,#1f8f8a 90%)", shader=["#0d1030", "#2b1f6a", "#5a2ba8", "#1f8f8a", "#7fe0c9"], acento="#7fe0c9", suelo="#1a1640"),
 "magic": dict(cielo="linear-gradient(180deg,#120a06,#3a2412 50%,#a8791f 92%)", shader=["#120a06", "#3a2412", "#6b4423", "#a8791f", "#2b1a0e"], acento="#f2c94c", suelo="#24160c"),
 "noche": dict(cielo="linear-gradient(180deg,#05060f,#141a3a 50%,#3a2f5a 85%,#ff8a5a)", shader=["#05060f", "#141a3a", "#3a2f5a", "#ff8a5a", "#0a0d1f"], acento="#ffb36a", suelo="#141626"),
 "fuego": dict(cielo="linear-gradient(180deg,#120606,#3a0f0a 50%,#d9431a 85%,#ffb347)", shader=["#120606", "#3a0f0a", "#8a1f0a", "#d9431a", "#ffb347"], acento="#ffb347", suelo="#2a0f0a"),
 "hielo": dict(cielo="linear-gradient(180deg,#081428,#1c3a68 50%,#8ab8e0 90%)", shader=["#081428", "#1c3a68", "#3a6aa8", "#8ab8e0", "#12284a"], acento="#9fd3ff", suelo="#14284a"),
 "terror": dict(cielo="linear-gradient(180deg,#050505,#1a1a1f 50%,#4a4a52 90%)", shader=["#050505", "#1a1a1f", "#2b2b33", "#4a4a52", "#0f0f12"], acento="#e94a4a", suelo="#141418"),
 "espacio": dict(cielo="linear-gradient(180deg,#020208,#0f1430 55%,#2a1f55)", shader=["#020208", "#0f1430", "#2a1f55", "#3a6aa8", "#0a0a1a"], acento="#7fd3ff", suelo="#10132a"),
 "campo": dict(cielo="linear-gradient(180deg,#1a2a4a,#4a7ab8 45%,#f2d9a8 85%)", shader=["#1a2a4a", "#4a7ab8", "#8ab8e0", "#f2d9a8", "#2a3a5a"], acento="#ffd36a", suelo="#3a5a2a"),
 "neon": dict(cielo="linear-gradient(180deg,#0a0618,#2a0f4a 50%,#d92a8a 90%)", shader=["#0a0618", "#2a0f4a", "#5a1f8a", "#d92a8a", "#1f0a3a"], acento="#ff6ad5", suelo="#1a0a2a"),
}

def eur(v): return f"{v:.2f}".replace(".", ",")

# ---------------- utilidades de escena (JS) ----------------
FONDO = {
 "bloques": "P.lluviaLadrillos(lt,9)+P.suelo(PALETA.suelo)",
 "cartas": "P.destellos(lt,9,'#ffffffaa')+P.suelo(PALETA.suelo)",
}
def foto_escena(marca):  # escena con la foto del producto
    return f"(lt)=>{FONDO[marca]}+P.foto(JUEGO.foto,140,620,800,800,sg(lt,.1,.8),-2,PALETA.acento)"

REPOS = os.environ.get("REPOS", "/tmp/claude-0/-home-claude/bdb65a1f-0f27-5505-a1c1-a6c3aef43f1f/scratchpad/repos")
LEGOS = {p["set"]: p for p in json.load(open(f"{REPOS}/pillaoLegos/datos/productos.json"))["productos"]}
SETS = json.load(open(f"{REPOS}/pillaoLegos/datos/sets.json"))
CARTAS = {p["id"]: p for p in json.load(open(f"{REPOS}/pillaoCartas/datos/productos.json"))["productos"]}
TIENDA = {"todoconsolas": "Todo Consolas", "ebay": "eBay", "lego": "LEGO"}
def mejor(p, solo=None):
    o = sorted([x for x in p["ofertas"] if x.get("stock") and (not solo or x["tienda"] == solo)], key=lambda x: x["total"])
    return o[0]
def frase_precio(o, art="lo"):
    t = TIENDA[o["tienda"]]
    if o["tienda"] == "lego": return f"Ahora mismo está a *{eur(o['total'])}* euros en la tienda oficial de *LEGO*."
    return f"Hoy {art} tienes a *{eur(o['total'])}* euros{' con el envío' if o.get('envio') else ''}, en *{t}*."

def bloques(slug, pal, setnum, titulo, tituloCaja, piezas, precio, pvp, tienda, frasePrecio, escenas, foto, desc):
    o = mejor(LEGOS[setnum]); precio, tienda = o["total"], TIENDA[o["tienda"]]
    pvp = SETS[setnum]["pvp"]["DE"]; foto = LEGOS[setnum]["img"] or foto; frasePrecio = frase_precio(o)
    piezas = f"{SETS[setnum]['piezas']:,}".replace(",", ".")
    dto =round((1 - precio / pvp) * 100) if pvp and pvp > precio else 0
    J = dict(titulo=titulo, tituloCaja=tituloCaja, tiendaNombre=tienda, precio=precio, pvp=pvp if dto >= 10 else precio, plat="LEGO",
             platCorta=f"SET {setnum} · {piezas} PIEZAS", foto=foto, web="pillaobloques", telegram="",
             frasePrecio=frasePrecio, fraseDescuento=f"Su precio oficial es *{eur(pvp)}* euros: es un *{dto}* por ciento menos." if dto >= 10 else None,
             fraseCierre="Compara todas las tiendas en *pillaobloques.com* y pilla el más barato.")
    return dict(slug=slug, marca="bloques", pal=pal, J=J, escenas=escenas + [("Y aquí lo tienes, listo para montar.", foto_escena("bloques"))], desc=desc)

def cartas(slug, pal, pid, titulo, tituloCaja, escenas, desc, art="la"):
    p = CARTAS[pid]; o = mejor(p, "todoconsolas"); precio, tienda, foto = o["total"], TIENDA[o["tienda"]], p["img"]
    frasePrecio = frase_precio(o, art)
    J = dict(titulo=titulo, tituloCaja=tituloCaja, tiendaNombre=tienda, precio=precio, pvp=precio, plat="CARTAS", platCorta=tituloCaja.replace("<br>", " ").upper(),
             foto=foto, web="pillaocartas", telegram="", frasePrecio=frasePrecio,
             fraseCierre="Compara todas las tiendas en *pillaocartas.com* y pilla el más barato.")
    return dict(slug=slug, marca="cartas", pal=pal, J=J, escenas=escenas + [("Y así se ve por fuera, recién salido de fábrica.", foto_escena("cartas"))], desc=desc)

def juego(slug, pal, titulo, tituloCaja, precio, pvp, tienda, plat, clave, escenas, desc, titCaja=.11):
    J = dict(titulo=titulo, tituloCaja=tituloCaja, titCaja=titCaja, tiendaNombre=tienda, precio=precio, pvp=pvp, plat=plat, clave=clave)
    return dict(slug=slug, marca="juegos", pal=pal, J=J, escenas=escenas, desc=desc)

B, C = "bloques", "cartas"
FB, FC = FONDO[B], FONDO[C]

# =====================================================================================
#                                     PILLAO BLOQUES
# =====================================================================================
VIDEOS = []
VIDEOS += [
 bloques("bloques-72152-pikachu", "pokemon", "72152", "Pikachu y Poké Ball", "PIKACHU<br>Y POKÉ BALL", "2.050", 109.54, 199.99, "eBay",
  "Hoy lo tienes a *109,54* euros con el envío, en *eBay*.",
  [("¿Sabías que el nombre de *Pikachu* sale de *dos sonidos* en japonés?", f"(lt)=>{FB}+P.rayo(420+Math.sin(lt*8)*6,640,1.4,'#ffe14a')+P.texto('?',700,700,sg(lt,.4,.8),260,'#ffe14a')"),
   ("*Pika* es el chispazo de la electricidad, y *chu*, el chillido de un ratón.", f"(lt)=>{FB}+P.chip('PIKA ⚡',170,760,sg(lt,.2,.6),'#ffe14a','#14121c',90)+P.chip('CHU 🐭',520,1000,sg(lt,1.2,1.6),'#fff','#14121c',90)+P.rayo(160,1100,.8,'#ffe14a',sg(lt,.3,.6))"),
   ("Por eso en la base de este set aparece el número *25*: su número en la Pokédex.", f"(lt)=>{FB}+P.cifra(lt,25,0,700,'Nº ','',300,'#ffe14a')+P.chip('POKÉDEX',360,1080,sg(lt,1,1.4),'#e94a63','#fff',54)"),
   ("Son *2.050* piezas, y salió en *2026*, entre los *primeros* sets de LEGO de Pokémon.", f"(lt)=>P.suelo(PALETA.suelo)+P.torre(380,1500,lt,9,['#f6c435','#f6c435','#e3352b','#ffffff','#14121c'],1.3,5)+P.cifra(lt,2050,0,560,'','',170,'#fff')"),
   ("Pikachu sale *saltando* de la Poké Ball… o lo dejas *sentado* con la bola cerrada.", f"(lt)=>{FB}+P.orbe(540,1120,180+Math.sin(lt*4)*10,'#ffe14a',lt)+P.rayo(380,620+Math.sin(lt*6)*20,1,'#ffe14a')+P.rayo(620,680+Math.cos(lt*6)*20,.8,'#ffe14a')")],
  "https://images.brickset.com/sets/images/72152-1.jpg",
  "Un set de 2.050 piezas para montar a Pikachu a lo grande, saltando de su Poké Ball."),
 bloques("bloques-75391-rex", "starwars", "75391", "Ala-Y del Capitán Rex (Microfighter)", "ALA-Y<br>DEL CAPITÁN REX", "99", 7.95, 12.99, "Todo Consolas",
  "Hoy lo tienes a *7,95* euros en *Todo Consolas*.",
  [("¿Sabías que el *Capitán Rex* es un *clon*?", "(lt)=>P.estrellas(90)+P.suelo(PALETA.suelo)+[0,1,2,3,4].map(i=>P.persona(160+i*190,1500,.55,'normal','#f0c39a','#e9eef7','#3a2a1f',0)).join('')+P.texto('?',480,620,sg(lt,.5,.9),220,PALETA.acento)"),
   ("Su número es *CT-7567*, pero todos le llaman *Rex*.", "(lt)=>P.estrellas(90)+P.suelo(PALETA.suelo)+P.chip('CT-7567',260,720,sg(lt,.2,.6),'#e9eef7','#14121c',110)+P.chip('REX',380,1000,sg(lt,1.2,1.6),PALETA.acento,'#05060f',120)"),
   ("Era el capitán de la *501*, a las órdenes de *Anakin Skywalker*, en *The Clone Wars*.", "(lt)=>P.estrellas(90)+P.planeta(780,780,170,'#6a8ad8','#1a2a5a')+P.cifra(lt,501,0,1050,'','',260,'#9fd3ff')+P.nave(300+lt*120,700,.9,'#c9cfe0',1)"),
   ("Este set es un *Microfighter*: una nave en miniatura con su piloto, de solo *99* piezas.", "(lt)=>P.estrellas(90)+P.suelo(PALETA.suelo)+P.nave(540,860+Math.sin(lt*3)*20,1.5,'#f6c435',1)+P.cifra(lt,99,0,1120,'','',240,'#fff')+P.chip('PIEZAS',400,1380,sg(lt,1.4,1.8),PALETA.acento,'#05060f',54)"),
   ("Lo montas en un momento… y cabe en la palma de la mano.", "(lt)=>P.estrellas(90)+P.suelo(PALETA.suelo)+P.torre(300,1500,lt,4,['#f6c435','#e9eef7','#2b6fe3'],2,4)+P.reloj(820,680,lt,130)")],
  "https://images.brickset.com/sets/images/75391-1.jpg",
  "La nave Ala-Y del Capitán Rex en versión Microfighter: 99 piezas y su piloto."),
 bloques("bloques-21356-barco", "campo", "21356", "Barco de vapor", "BARCO<br>DE VAPOR", "4.090", 329.99, 329.99, "LEGO",
  "Ahora mismo está a *329,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que este barco lo *diseñó un fan*?", "(lt)=>P.mar(lt,1380,'#2a6a9a')+P.barcoVapor(160,1420,1,lt)+P.texto('FAN',700,640,sg(lt,.4,.8),140,PALETA.acento)"),
   ("Es de *LEGO Ideas*: la gente sube sus proyectos y, si llegan a *10.000 apoyos*, LEGO los estudia.", "(lt)=>P.suelo(PALETA.suelo)+P.cifra(lt,10000,0,700,'','',200,'#fff')+P.chip('APOYOS 👍',330,980,sg(lt,1.2,1.6),PALETA.acento,'#14121c',60)"),
   ("Tiene *4.090* piezas y una enorme *rueda de paletas* en la popa.", "(lt)=>P.mar(lt,1380,'#2a6a9a')+P.barcoVapor(120,1420,1.1,lt)+P.cifra(lt,4090,0,560,'','',170,'#fff')"),
   ("Recuerda a los barcos de vapor que recorrían los grandes ríos de *Estados Unidos* en el siglo *XIX*.", "(lt)=>P.colinas('#3a5a2a',1200,lt*40)+P.mar(lt,1380,'#2a6a9a')+P.barcoVapor(160+lt*40,1420,.9,lt)+P.sol(860,640,90)"),
   ("Y ojo: está previsto que LEGO lo *retire* a final de este año.", f"(lt)=>{FB}+P.calendario(360,640,'DIC','2026',sg(lt,.1,.5),sg(lt,1.2,1.8))")],
  "https://images.brickset.com/sets/images/21356-1.jpg",
  "Un barco de vapor de 4.090 piezas, diseñado por un fan en LEGO Ideas. LEGO tiene previsto retirarlo a final de año."),
 bloques("bloques-75451-centinela", "starwars", "75451", "Duelo con el droide centinela del palacio Hutt", "DUELO CON EL<br>DROIDE CENTINELA", "415", 30.23, 49.99, "eBay",
  "Hoy lo tienes a *30,23* euros con el envío, en *eBay*.",
  [("¿Sabías que este set es de la nueva película *The Mandalorian and Grogu*?", "(lt)=>P.estrellas(90)+P.arena(1500,'#c9a26a')+P.sol(820,640,90,'#ffd9a0')+P.texto('2026',330,720,sg(lt,.4,.8),200,'#9fd3ff')"),
   ("*Grogu* es de la misma especie que *Yoda*… aunque nadie sabe cómo se llama esa especie.", "(lt)=>P.estrellas(90)+P.arena(1500,'#c9a26a')+P.texto('???',360,760,sg(lt,.3,.7),220,'#b8ff6a')"),
   ("Y aunque parezca un bebé, tiene *más de 50 años*.", "(lt)=>P.estrellas(90)+P.arena(1500,'#c9a26a')+P.cifra(lt,50,0,720,'+','',300,'#fff')+P.chip('AÑOS',400,1060,sg(lt,1.2,1.6),PALETA.acento,'#05060f',70)"),
   ("El set trae *415* piezas y *3* minifiguras, con el palacio de los *Hutt* de fondo.", "(lt)=>P.estrellas(60)+P.arena(1500,'#c9a26a')+P.muro(120,1500,840,380,'#b08a5a')+P.mech(540,1500,.7,'#8a8f9e','#ff3a4a',lt*4)+P.cifra(lt,415,0,560,'','',170,'#fff')")],
  "https://images.brickset.com/sets/images/75451-1.jpg",
  "Un duelo en el palacio de los Hutt, de la película The Mandalorian and Grogu: 415 piezas y 3 minifiguras."),
 bloques("bloques-76300-arkham", "noche", "76300", "Arkham Asylum", "ARKHAM<br>ASYLUM", "2.953", 299.99, 299.99, "LEGO",
  "Ahora mismo está a *299,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que *Arkham Asylum* le debe el nombre a un escritor de *terror*?", "(lt)=>P.estrellas(60)+P.luna(820,560)+P.suelo(PALETA.suelo)+P.manicomio(140,1500,1,lt)+P.lluvia(lt)"),
   ("Su nombre viene de *Arkham*, una ciudad inventada por *H. P. Lovecraft*.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.libroAbierto(240,720,1,sg(lt,.2,.7),'#3a2433')+P.texto('ARKHAM',300,560,sg(lt,.8,1.2),110,PALETA.acento)"),
   ("Es el hospital de *Gotham* donde acaban encerrados los villanos de *Batman*.", "(lt)=>P.estrellas(60)+P.luna(820,560)+P.edificios('#1a1424','#ffd36a',3)+P.manicomio(200,1500,.8,lt)+P.flash(lt,1.2,'#e9f0ff')"),
   ("El set tiene *2.953* piezas, y LEGO tiene previsto *retirarlo* a final de año.", f"(lt)=>{FB}+P.cifra(lt,2953,0,560,'','',170,'#fff')+P.calendario(360,820,'DIC','2026',sg(lt,1.4,1.8),sg(lt,2.2,2.8))")],
  "https://images.brickset.com/sets/images/76300-1.jpg",
  "El manicomio más famoso de Gotham en 2.953 piezas. LEGO tiene previsto retirarlo a final de año."),
 bloques("bloques-75444-atrt", "starwars", "75444", "Ataque del AT-RT", "ATAQUE<br>DEL AT-RT", "297", 29.95, 44.99, "Todo Consolas",
  "Hoy lo tienes a *29,95* euros en *Todo Consolas*.",
  [("¿Sabías que *AT-RT* significa *transporte de reconocimiento todoterreno*?", "(lt)=>P.estrellas(70)+P.suelo('#3a4a2a')+P.chip('A T - R T',300,760,sg(lt,.2,.6),'#e9eef7','#14121c',110)"),
   ("Es un andador de *dos patas* con un solo piloto, pensado para *explorar*.", "(lt)=>P.estrellas(70)+P.arbol(160,420,'#2f5a3a')+P.arbol(920,380,'#2f5a3a')+P.suelo('#3a4a2a')+P.mech(300+lt*80,1500,.9,'#c9cfe0','#ffb347',lt*5)"),
   ("Ya salía en *La venganza de los Sith*, y ahora vuelve con *The Mandalorian and Grogu*.", "(lt)=>P.estrellas(90)+P.texto('2005',150,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2026',560,1000,sg(lt,1.4,1.8),200,PALETA.acento)"),
   ("El set tiene *297* piezas y *3* minifiguras.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.torre(400,1500,lt,6,['#c9cfe0','#8a8f9e','#ffb347'],1.2,4)+P.cifra(lt,297,0,620,'','',220,'#fff')")],
  "https://images.brickset.com/sets/images/75444-1.jpg",
  "El andador AT-RT de The Mandalorian and Grogu, con 297 piezas y 3 minifiguras."),
 bloques("bloques-43017-piastri", "motor", "43017", "Casco de Oscar Piastri (McLaren F1)", "CASCO DE<br>OSCAR PIASTRI", "793", 64.95, 89.99, "Todo Consolas",
  "Hoy lo tienes a *64,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Oscar Piastri* ganó la *Fórmula 2* en su *primera* temporada?", "(lt)=>P.carretera(lt*4)+P.velocidad(lt)+P.coche(340,1480,1.2,'#ff8000')+P.copa(380,560,.9)"),
   ("Un año antes ya había ganado la *Fórmula 3*: *dos títulos* en *dos años*.", "(lt)=>P.suelo(PALETA.suelo)+P.copa(160,700,.9)+P.copa(620,700,.9,'#e9eef7')+P.texto('F3',260,1100,sg(lt,.2,.6),120,'#fff')+P.texto('F2',720,1100,sg(lt,1,1.4),120,'#fff')"),
   ("Es *australiano* y corre con *McLaren*.", "(lt)=>P.carretera(lt*5)+P.velocidad(lt)+P.coche(200+lt*60,1480,1.3,'#ff8000')+P.bandera(620,560,1,lt)"),
   ("Este casco de la colección *Editions* tiene *793* piezas.", "(lt)=>P.suelo(PALETA.suelo)+P.casco(310,620,1,'#ff8000','#1f2a44',sg(lt,.1,.6))+P.cifra(lt,793,0,1140,'','',200,'#fff')")],
  "https://images.brickset.com/sets/images/43017-1.jpg",
  "El casco de Oscar Piastri en McLaren hecho con 793 piezas, de la colección LEGO Editions."),
 bloques("bloques-21370-et", "noche", "21370", "E.T. el extraterrestre", "E.T. EL<br>EXTRATERRESTRE", "1.226", 95.0, 129.99, "eBay",
  "Hoy lo tienes a *95* euros en *eBay*.",
  [("¿Sabías que *E.T.* fue la película *más taquillera* de la historia durante *más de diez años*?", "(lt)=>P.estrellas(120)+P.sol(540,820,260,'#f4f1ff')+P.cifra(lt,10,0,1150,'+',' AÑOS',170,'#fff')"),
   ("Se estrenó en *1982* y la dirigió *Steven Spielberg*.", "(lt)=>P.estrellas(120)+P.suelo(PALETA.suelo)+P.texto('1982',300,760,sg(lt,.2,.6),220,PALETA.acento)"),
   ("Su escena más famosa: la *bicicleta* volando por delante de la *luna*.", "(lt)=>P.estrellas(120)+P.sol(540,900,300,'#f4f1ff')+`<svg style=\"position:absolute;left:${200+lt*120}px;top:${960-lt*60}px\" width=\"300\" height=\"170\" viewBox=\"0 0 300 170\"><circle cx=\"60\" cy=\"120\" r=\"46\" fill=\"none\" stroke=\"#14121c\" stroke-width=\"12\"/><circle cx=\"240\" cy=\"120\" r=\"46\" fill=\"none\" stroke=\"#14121c\" stroke-width=\"12\"/><path d=\"M60 120 L130 60 L240 120 M130 60 L190 60\" stroke=\"#14121c\" stroke-width=\"12\" fill=\"none\"/><circle cx=\"150\" cy=\"30\" r=\"28\" fill=\"#14121c\"/></svg>`"),
   ("Este set de *LEGO Ideas* tiene *1.226* piezas.", f"(lt)=>{FB}+P.cifra(lt,1226,0,700,'','',200,'#fff')")],
  "https://images.brickset.com/sets/images/21370-1.jpg",
  "E.T. el extraterrestre en LEGO Ideas, con 1.226 piezas."),
 bloques("bloques-43263-bella", "disney", "43263", "Castillo de La Bella y la Bestia", "CASTILLO DE LA<br>BELLA Y LA BESTIA", "2.916", 279.99, 279.99, "LEGO",
  "Ahora mismo está a *279,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que *La Bella y la Bestia* fue la *primera* película de animación nominada al *Óscar* a mejor película?", "(lt)=>P.estrellas(80)+P.suelo(PALETA.suelo)+P.copa(380,640,.9)+P.destellos(lt,8)"),
   ("Era de *1991*, de Disney.", "(lt)=>P.estrellas(80)+P.suelo(PALETA.suelo)+P.castillo(280,1500,1,'#8a7ab8','#ffd36a')+P.texto('1991',360,640,sg(lt,.2,.6),200,PALETA.acento)"),
   ("En la historia, una *rosa* encantada marca el tiempo que le queda a la Bestia para *romper el hechizo*.", "(lt)=>P.estrellas(80)+P.suelo(PALETA.suelo)+P.rosa(440,700,1.2,sg(lt,.2,1))+P.destellos(lt,6,'#ffd36a')"),
   ("El castillo tiene *2.916* piezas, y LEGO tiene previsto *retirarlo* a final de año.", f"(lt)=>{FB}+P.cifra(lt,2916,0,560,'','',170,'#fff')+P.calendario(360,820,'DIC','2026',sg(lt,1.4,1.8),sg(lt,2.2,2.8))")],
  "https://images.brickset.com/sets/images/43263-1.jpg",
  "El castillo de La Bella y la Bestia en 2.916 piezas. LEGO tiene previsto retirarlo a final de año."),
 bloques("bloques-76336-lobezno", "marvel", "76336", "Coche de Spider-Man contra Lobezno venomizado", "SPIDER-MAN VS.<br>LOBEZNO VENOM", "134", 14.95, 19.99, "Todo Consolas",
  "Hoy lo tienes a *14,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Venom* no es un villano cualquiera, sino un *simbionte* alienígena?", "(lt)=>P.edificios('#1f0a14','#ff5a6a',5)+P.mancha(540,980,1.6,'#0a0a10',lt)+P.telarana(540,980,360,.3)"),
   ("Se pega a un cuerpo y lo convierte en una versión *oscura* y más *fuerte*.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,1.1,'sorpresa','#f0c39a','#3a5ad8','#3a2a1f',1)+P.mancha(540,1250,1.2*eo(sg(lt,.4,2)),'#0a0a10',lt)"),
   ("En este set se ha pegado nada menos que a *Lobezno*, el de las *garras*.", "(lt)=>P.suelo(PALETA.suelo)+P.mancha(540,1050,1.4,'#0a0a10',lt)+P.garras(380,700,1,sg(lt,.4,.9))+P.flash(lt,.5)"),
   ("*134* piezas y *2* minifiguras, para jugar a partir de *7* años.", "(lt)=>P.carretera(lt*4)+P.coche(160+lt*90,1480,1.1,'#c2182e')+P.cifra(lt,134,0,640,'','',220,'#fff')")],
  "https://images.brickset.com/sets/images/76336-1.jpg",
  "El coche de Spider-Man contra un Lobezno venomizado: 134 piezas y 2 minifiguras."),
 bloques("bloques-75642-smoker", "hielo", "75642", "Duelo con el Capitán Smoker (One Piece)", "DUELO CON EL<br>CAPITÁN SMOKER", "547", 44.95, 59.99, "Todo Consolas",
  "Hoy lo tienes a *44,95* euros en *Todo Consolas*.",
  [("¿Sabías que *One Piece* tiene el *récord Guinness* de manga más publicado de un mismo autor?", "(lt)=>P.mar(lt,1380,'#1f6aa8')+P.libroAbierto(240,720,1,sg(lt,.2,.7),'#c94a4a')+P.copa(780,520,.5)"),
   ("Lo empezó *Eiichiro Oda* en *1997*… y aún no ha terminado.", "(lt)=>P.mar(lt,1380,'#1f6aa8')+P.texto('1997',320,760,sg(lt,.2,.6),220,PALETA.acento)"),
   ("*Smoker* es un capitán de la *Marina* que se convierte en *humo* y persigue a Luffy desde el principio.", "(lt)=>P.mar(lt,1380,'#1f6aa8')+[0,1,2,3,4,5].map(i=>P.nube(120+rnd(i)*700+Math.sin(lt*2+i)*40,600+rnd(i+3)*600,1+rnd(i)*.6,'rgba(230,235,245,.8)')).join('')"),
   ("El set es de la *segunda temporada* de la serie de *Netflix*: *547* piezas y *4* minifiguras.", f"(lt)=>{FB}+P.cifra(lt,547,0,620,'','',220,'#fff')+P.chip('TEMPORADA 2',290,940,sg(lt,1,1.4),PALETA.acento,'#081428',60)")],
  "https://images.brickset.com/sets/images/75642-1.jpg",
  "El duelo con el Capitán Smoker, de la segunda temporada de One Piece en Netflix: 547 piezas y 4 minifiguras."),
 bloques("bloques-21360-wonka", "disney", "21360", "Willy Wonka y la fábrica de chocolate", "WILLY WONKA<br>FÁBRICA DE CHOCOLATE", "2.025", 219.99, 219.99, "LEGO",
  "Ahora mismo está a *219,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que *Charlie y la fábrica de chocolate* la escribió *Roald Dahl* en *1964*?", "(lt)=>P.estrellas(60)+P.libroAbierto(240,760,1,sg(lt,.2,.7),'#8a4a7a')+P.texto('1964',360,600,sg(lt,.8,1.2),160,PALETA.acento)"),
   ("En la fábrica hay un *río de chocolate* y unos trabajadores muy peculiares: los *Oompa Loompas*.", "(lt)=>P.estrellas(40)+P.fabrica(130,1440,1,lt)+P.rioChocolate(lt)"),
   ("Este set de *LEGO Ideas* tiene *2.025* piezas.", f"(lt)=>{FB}+P.cifra(lt,2025,0,700,'','',200,'#fff')"),
   ("Salió en *2025*, y está previsto que LEGO lo *retire* a final de este año.", f"(lt)=>{FB}+P.calendario(360,640,'DIC','2026',sg(lt,.1,.5),sg(lt,1.2,1.8))")],
  "https://images.brickset.com/sets/images/21360-1.jpg",
  "La fábrica de chocolate de Willy Wonka en 2.025 piezas, de LEGO Ideas. LEGO tiene previsto retirarla a final de año."),
 bloques("bloques-75401-ahsoka", "starwars", "75401", "Interceptor Jedi de Ahsoka", "INTERCEPTOR JEDI<br>DE AHSOKA", "290", 34.95, 44.99, "Todo Consolas",
  "Hoy lo tienes a *34,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Ahsoka Tano* no nació en las películas, sino en *The Clone Wars*, en *2008*?", "(lt)=>P.estrellas(100)+P.texto('2008',320,760,sg(lt,.3,.7),220,PALETA.acento)+P.sable(300,1150,420,'#2fb36e',-10,sg(lt,.8,1.4))"),
   ("Era la *aprendiz* de *Anakin Skywalker*.", "(lt)=>P.estrellas(100)+P.sable(160,900,420,'#2b6fe3',-20,sg(lt,.2,.7))+P.sable(560,1100,360,'#2fb36e',200,sg(lt,.6,1.1))"),
   ("Gustó tanto que acabó teniendo su propia serie de acción real: *Ahsoka*, en *2023*.", "(lt)=>P.estrellas(100)+P.texto('2023',330,760,sg(lt,.3,.7),220,'#fff')+P.destellos(lt,6)"),
   ("El set tiene *290* piezas y *3* minifiguras.", "(lt)=>P.estrellas(100)+P.nave(540,820+Math.sin(lt*3)*20,1,'#d9433a',1)+P.cifra(lt,290,0,1100,'','',220,'#fff')")],
  "https://images.brickset.com/sets/images/75401-1.jpg",
  "El interceptor Jedi de Ahsoka, de The Clone Wars: 290 piezas y 3 minifiguras."),
 bloques("bloques-72150-munchlax", "pokemon", "72150", "Munchlax", "MUNCHLAX", "757", 54.95, 69.99, "Todo Consolas",
  "Hoy lo tienes a *54,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Munchlax* es la *preevolución* de *Snorlax*?", f"(lt)=>{FB}+P.orbe(380,900,110,'#3a8aa8',lt)+P.texto('➜',490,840,sg(lt,.5,.9),140,'#fff')+P.orbe(760,900,180*eo(sg(lt,.8,1.4)),'#1f5a6a',lt)"),
   ("Se pasa el día buscando comida: puede zamparse *su propio peso* en un solo día.", "(lt)=>P.suelo(PALETA.suelo)+P.balanza(540,1400,lt,Math.sin(lt*2)*6)+P.pizza(260,800,.8)+P.pizza(640,820,.7)"),
   ("Y cuando es *feliz* con su entrenador, evoluciona en *Snorlax*.", f"(lt)=>{FB}+P.orbe(540,1000,120+eo(sg(lt,.3,1.6))*140,'#ffe14a',lt)+P.destellos(lt,10,'#ffe14a')"),
   ("Esta figura de LEGO tiene *757* piezas.", f"(lt)=>{FB}+P.cifra(lt,757,0,700,'','',240,'#fff')")],
  "https://images.brickset.com/sets/images/72150-1.jpg",
  "Munchlax, el Pokémon tragón, en una figura de LEGO de 757 piezas."),
 bloques("bloques-42202-ducati", "motor", "42202", "Ducati Panigale V4 S", "DUCATI<br>PANIGALE V4 S", "1.603", 199.99, 199.99, "LEGO",
  "Ahora mismo está a *199,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que *Ducati* es una marca italiana de *Bolonia*?", "(lt)=>P.colinas('#3a2a1f',1200,lt*30)+P.carretera(lt*5)+P.moto(220+lt*60,1480,1,'#d81e1e',lt)"),
   ("La *Panigale V4 S* lleva un motor de *cuatro cilindros en V* de más de *200 caballos*.", "(lt)=>P.carretera(lt*8)+P.velocidad(lt)+P.moto(220,1480,1.1,'#d81e1e',lt*3)+P.cifra(lt,200,0,600,'+','',220,PALETA.acento)"),
   ("La versión de *LEGO Technic* tiene *1.603* piezas.", f"(lt)=>{FB}+P.cifra(lt,1603,0,700,'','',200,'#fff')"),
   ("Y está previsto que LEGO la *retire* a final de este año.", f"(lt)=>{FB}+P.calendario(360,640,'DIC','2026',sg(lt,.1,.5),sg(lt,1.2,1.8))")],
  "https://images.brickset.com/sets/images/42202-1.jpg",
  "La Ducati Panigale V4 S de LEGO Technic, 1.603 piezas. LEGO tiene previsto retirarla a final de año."),
 bloques("bloques-76308-antivenom", "marvel", "76308", "Armadura robótica de Spider-Man contra Anti-Venom", "SPIDER-MAN VS.<br>ANTI-VENOM", "107", 11.95, 14.99, "Todo Consolas",
  "Hoy lo tienes a *11,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Anti-Venom* es justo lo contrario de *Venom*?", "(lt)=>P.edificios('#1f0a14','#ff5a6a',7)+P.mancha(330,1050,1,'#0a0a10',lt)+P.mancha(760,1050,1,'#f4f4f8',lt+1)"),
   ("Es un simbionte *blanco* que, en los cómics, puede *curar* y limpiar otras sustancias.", "(lt)=>P.suelo(PALETA.suelo)+P.mancha(540,1000,1.5,'#f4f4f8',lt)+P.destellos(lt,8,'#ffffff')"),
   ("Apareció por primera vez en *2008*, en los cómics de *Spider-Man*.", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,760,1,sg(lt,.2,.7),'#c2182e')+P.texto('2008',360,600,sg(lt,.8,1.2),160,'#fff')"),
   ("*107* piezas y *2* minifiguras: perfecto a partir de *6* años.", "(lt)=>P.suelo(PALETA.suelo)+P.mech(540,1500,1,'#c2182e','#9fd3ff',lt*4)+P.cifra(lt,107,0,560,'','',200,'#fff')")],
  "https://images.brickset.com/sets/images/76308-1.jpg",
  "La armadura robótica de Spider-Man contra Anti-Venom: 107 piezas y 2 minifiguras."),
 bloques("bloques-75411-maul", "fuego", "75411", "Meca de Darth Maul", "MECA DE<br>DARTH MAUL", "143", 11.95, 14.99, "Todo Consolas",
  "Hoy lo tienes a *11,95* euros en *Todo Consolas*.",
  [("¿Sabías que *Darth Maul* casi no habla en *La amenaza fantasma*?", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.bocadillo('…',420,780,sg(lt,.4,.8))"),
   ("Su arma más famosa es un *sable de luz doble*, con *dos hojas rojas*.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.sable(540,1000,380,'#ff3a4a',0,sg(lt,.2,.7))+P.sable(540,1000,380,'#ff3a4a',180,sg(lt,.2,.7))+P.flash(lt,.3,'#ff3a4a')"),
   ("Lo interpretó *Ray Park*, un experto en *artes marciales*.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.persona(540,1500,1.1,'normal','#f0c39a','#14121c','#14121c',0)+P.texto('KICK!',600,700,sg(lt,.6,1),110,PALETA.acento)"),
   ("Este meca tiene *143* piezas y *2* minifiguras.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.mech(540,1500,1,'#3a2a2a','#ff3a4a',lt*4)+P.cifra(lt,143,0,560,'','',200,'#fff')")],
  "https://images.brickset.com/sets/images/75411-1.jpg",
  "El meca de Darth Maul: 143 piezas y 2 minifiguras."),
 bloques("bloques-10351-sherlock", "noche", "10351", "Sherlock Holmes: Book Nook", "SHERLOCK HOLMES<br>BOOK NOOK", "1.359", 119.99, 119.99, "LEGO",
  "Ahora mismo está a *119,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que *Sherlock Holmes* vivía en el *221B* de *Baker Street*, en Londres?", "(lt)=>P.lluvia(lt)+P.edificios('#1a1424','#ffd36a',9)+P.chip('221B',380,760,sg(lt,.3,.7),'#14121c','#ffd36a',110)"),
   ("Lo creó *Arthur Conan Doyle* en *1887*.", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,760,1,sg(lt,.2,.7),'#3a2433')+P.lupa(620,560,1,-30+Math.sin(lt*2)*8)+P.texto('1887',300,600,sg(lt,.8,1.2),150,PALETA.acento)"),
   ("Un *book nook* es un pequeño escenario que se mete *entre los libros* de la estantería.", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2,3,5,6,7].map(i=>`<div style=\"position:absolute;left:${110+i*112}px;top:${880+rnd(i)*80}px;width:96px;height:${540-rnd(i)*80}px;background:${['#7a2a2a','#2a4a7a','#2f5a3a','#8a6a2a'][i%4]};border-radius:6px\"></div>`).join('')+P.edificios('#1a1424','#ffd36a',2,.35)"),
   ("Tiene *1.359* piezas y LEGO tiene previsto *retirarlo* a final de año.", f"(lt)=>{FB}+P.cifra(lt,1359,0,560,'','',170,'#fff')+P.calendario(360,820,'DIC','2026',sg(lt,1.4,1.8),sg(lt,2.2,2.8))")],
  "https://images.brickset.com/sets/images/10351-1.jpg",
  "Un book nook de Sherlock Holmes para meter entre los libros: 1.359 piezas. LEGO tiene previsto retirarlo a final de año."),
 bloques("bloques-72151-eevee", "pokemon", "72151", "Eevee", "EEVEE", "587", 49.99, 59.99, "eBay",
  "Hoy lo tienes a *49,99* euros en *eBay*.",
  [("¿Sabías que *Eevee* puede evolucionar de *8* formas distintas?", f"(lt)=>{FB}+P.cifra(lt,8,0,700,'','',360,PALETA.acento)"),
   ("Según la piedra o el momento del día, se convierte en un Pokémon de *agua*, de *fuego*, *eléctrico*…", f"(lt)=>{FB}+P.orbe(260,900,110,'#3a7bd5',lt)+P.orbe(540,820,110,'#e94a2a',lt+1)+P.orbe(820,900,110,'#ffe14a',lt+2)"),
   ("Por eso le llaman el Pokémon *Evolución*.", f"(lt)=>{FB}+P.orbe(540,980,160,'#c99a6a',lt)+P.destellos(lt,10,'#ffe14a')"),
   ("La figura tiene *587* piezas, y le puedes mover la *cabeza*, la *cola* y las *patas*.", f"(lt)=>{FB}+P.cifra(lt,587,0,640,'','',220,'#fff')")],
  "https://images.brickset.com/sets/images/72151-1.jpg",
  "Eevee en LEGO: 587 piezas, con cabeza, cola y patas que se mueven."),
 bloques("bloques-42215-volvo", "motor", "42215", "Excavadora híbrida Volvo EC500", "EXCAVADORA<br>VOLVO EC500", "2.359", 399.99, 399.99, "LEGO",
  "Ahora mismo está a *399,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que la excavadora *Volvo EC500* de verdad es *híbrida*?", "(lt)=>P.colinas('#4a3a2a',1250)+P.suelo('#5a4a32')+P.excavadora(160,1500,1,'#f2b81c',(Math.sin(lt*1.5)+1)/2)"),
   ("Recupera la energía cuando *baja el brazo*, y la usa para volver a *subirlo*.", "(lt)=>P.suelo('#5a4a32')+P.excavadora(160,1500,1,'#f2b81c',(Math.sin(lt*2)+1)/2)+P.rayo(820,700,.8,'#b8ff6a',.6+Math.sin(lt*4)*.4)"),
   ("La versión de *LEGO Technic* tiene *2.359* piezas.", f"(lt)=>{FB}+P.cifra(lt,2359,0,700,'','',200,'#fff')"),
   ("Y LEGO tiene previsto *retirarla* a final de este año.", f"(lt)=>{FB}+P.calendario(360,640,'DIC','2026',sg(lt,.1,.5),sg(lt,1.2,1.8))")],
  "https://images.brickset.com/sets/images/42215-1.jpg",
  "La excavadora híbrida Volvo EC500 de LEGO Technic: 2.359 piezas. LEGO tiene previsto retirarla a final de año."),
 bloques("bloques-75430-wicket", "verde", "75430", "Wicket el ewok", "WICKET<br>EL EWOK", "1.010", 119.99, 119.99, "LEGO",
  "Ahora mismo está a *119,99* euros en la tienda oficial de *LEGO*.",
  [("¿Sabías que a *Wicket*, el ewok más famoso, lo interpretó un niño de *11 años*?", "(lt)=>[0,1,2,3,4].map(i=>P.arbol(100+i*220,700+rnd(i)*200,'#1f5a2f')).join('')+P.suelo('#163020')+P.cifra(lt,11,0,640,'','',300,PALETA.acento)"),
   ("Se llama *Warwick Davis*, y años después protagonizó *Willow*.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,1.1,'feliz','#f0c39a','#2f5a3a','#3a2a1f',1)+P.texto('WILLOW',300,640,sg(lt,.8,1.2),120,PALETA.acento)"),
   ("Los ewoks viven en los árboles de la luna de *Endor*, en *El retorno del Jedi*, de *1983*.", "(lt)=>P.estrellas(80)+P.planeta(540,820,200,'#4a8a4a','#1a3a1a')+P.texto('1983',360,1180,sg(lt,.8,1.2),180,'#fff')"),
   ("Este Wicket de LEGO tiene *1.010* piezas, y LEGO tiene previsto *retirarlo* a final de año.", f"(lt)=>{FB}+P.cifra(lt,1010,0,560,'','',170,'#fff')+P.calendario(360,820,'DIC','2026',sg(lt,1.4,1.8),sg(lt,2.2,2.8))")],
  "https://images.brickset.com/sets/images/75430-1.jpg",
  "Wicket el ewok en 1.010 piezas. LEGO tiene previsto retirarlo a final de año."),
]

# =====================================================================================
#                                     PILLAO CARTAS
# =====================================================================================
PK = "Pokémon|"
VIDEOS += [
 cartas("cartas-etb-dominio-delta", "cartas", PK+"Elite Trainer Box|dominio delta|ES", "Elite Trainer Box Dominio Delta (ES)", "ETB<br>DOMINIO DELTA",
  [("¿Sabías que *Dominio Delta* es ya la *sexta* expansión de *Megaevolución*?", f"(lt)=>{FC}+P.cifra(lt,6,0,700,'','ª',340,PALETA.acento)"),
   ("Su gran protagonista es *Mega-Rayquaza ex*, el dragón que vive en el *cielo*.", f"(lt)=>P.estrellas(100)+P.orbe(540,900,200,'#2fb36e',lt)+P.rayo(300,700,1,'#ffe14a',.6+Math.sin(lt*5)*.4)+P.carta(380,1100,.9,'#2fb36e',lt,-6,'ex')"),
   ("La colección trae *141* cartas, y *38* de ellas son *secretas*.", f"(lt)=>{FC}+P.abanico(540,1150,lt,7)+P.cifra(lt,141,0,560,'','',200,'#fff')"),
   ("Salió en España el *6 de noviembre*, y esta caja trae *9 sobres*.", f"(lt)=>{FC}+P.calendario(330,560,'NOV','2026',sg(lt,.1,.5),0)+[0,1,2].map(i=>P.sobre(180+i*250,1180,.8,'#2b4dbf','#7a3ad6',0,(i-1)*8)).join('')+P.chip('× 9',800,1500,sg(lt,1.6,2),PALETA.acento,'#0d1030',70)")],
  "La Elite Trainer Box de Dominio Delta, la sexta expansión de Megaevolución, con 9 sobres."),
 cartas("cartas-sobre-dominio-delta", "cartas", PK+"Sobre|dominio delta|ES", "Sobre Dominio Delta (ES)", "SOBRE<br>DOMINIO DELTA",
  [("¿Sabías que las *Megaevoluciones* nacieron en un videojuego de *2013*?", f"(lt)=>{FC}+P.texto('2013',300,700,sg(lt,.3,.7),240,PALETA.acento)+P.destellos(lt,8,'#ffe14a')"),
   ("Fue en *Pokémon X e Y*: algunos Pokémon se transformaban *en mitad del combate*.", f"(lt)=>{FC}+P.orbe(540,980,100+eo(sg(lt,.4,1.6))*160,'#b06ad8',lt)+P.flash(lt,1.6,'#e6d6ff')"),
   ("Volvieron a las cartas en *2025*, con su propia serie: *Megaevolución*.", f"(lt)=>{FC}+P.carta(250,800,1,'#b06ad8',lt,-8,'M')+P.carta(560,840,1,'#2fb36e',lt+.5,8,'M')+P.texto('2025',380,1380,sg(lt,1.4,1.8),150,'#fff')"),
   ("Cada sobre trae *10* cartas, y en cualquiera puede salir una *rara*.", f"(lt)=>{FC}+P.sobre(320,700,1.3,'#2b4dbf','#7a3ad6',sg(lt,.3,1.2))+P.cifra(lt,10,0,1250,'','',220,'#fff',1,1.8)")],
  "Un sobre de Dominio Delta, la expansión de Megaevolución, con 10 cartas.", art="lo"),
 cartas("cartas-torneo-premium", "cartas", PK+"Colección|torneo|ES", "Colección Torneo Premium (ES)", "COLECCIÓN<br>TORNEO PREMIUM",
  [("¿Sabías que en Pokémon hay *torneos oficiales* con campeonatos *mundiales*?", f"(lt)=>{FC}+P.copa(370,620,1)+P.destellos(lt,10,'#ffe14a')"),
   ("Esta colección está pensada para jugar *en serio*: trae cartas para tu baraja y *accesorios*.", f"(lt)=>{FC}+P.abanico(540,1050,lt,5)+P.chip('PARTIDA',300,1300,sg(lt,1,1.4),PALETA.acento,'#0d1030',60)"),
   ("La protagonista es *Lylia*, de los juegos *Pokémon Sol y Luna*, de *2016*.", f"(lt)=>P.estrellas(80)+P.sol(330,820,150,'#ffcf5a')+P.luna(780,780)+P.texto('2016',360,1150,sg(lt,.8,1.2),180,'#fff')"),
   ("Y como todas las colecciones premium, viene con *sobres* para abrir.", f"(lt)=>{FC}+[0,1,2,3].map(i=>P.sobre(120+i*220,1000+Math.sin(lt*2+i)*14,.7,'#2b4dbf','#7a3ad6',0,(i-1.5)*6)).join('')")],
  "La Colección Torneo Premium de Pokémon, con Lylia, cartas, accesorios y sobres."),
 cartas("cartas-lata-mega-charizard", "fuego", PK+"Lata|mega charizard|LAT", "Lata Mega Charizard (LAT)", "LATA<br>MEGA CHARIZARD",
  [("¿Sabías que *Charizard* tiene *dos* megaevoluciones distintas?", "(lt)=>P.particulas(lt%1.6,26,540,900,'#ffb347',700)+P.texto('X',260,760,sg(lt,.3,.7),300,'#7fd3ff')+P.texto('Y',640,760,sg(lt,.7,1.1),300,'#ffb347')"),
   ("*Mega-Charizard X* se vuelve *negro* con llamas *azules* y pasa a ser de tipo *Dragón*.", "(lt)=>P.suelo(PALETA.suelo)+P.orbe(540,900,200,'#2a2a3a',lt)+P.particulas(lt%1.6,30,540,900,'#4ab8ff',600)"),
   ("Y es una de las cartas *más buscadas*: una de las primeras se ha vendido por *cientos de miles* de dólares.", "(lt)=>P.suelo(PALETA.suelo)+P.carta(380,620,1.2,'#ff7a1f',lt,-4,'★')+[0,1,2,3,4].map(i=>P.billete(140+i*170,1300+Math.sin(lt*3+i)*20,sg(lt,.8+i*.15,1.2+i*.15),(i-2)*10,'$')).join('')"),
   ("Esta lata es la edición de *Latinoamérica*: las cartas vienen *en español*.", "(lt)=>P.suelo(PALETA.suelo)+P.lata(340,700,1.2,'#d9431a','#6a1f0a','MEGA',sg(lt,.1,.6))+P.chip('ESPAÑOL',360,1350,sg(lt,1,1.4),PALETA.acento,'#120606',60)")],
  "La lata de Mega Charizard en edición latinoamericana (cartas en español)."),
 cartas("cartas-blister-fuerzas-temporales", "neon", PK+"Blíster|fuerzas temporales|ES", "Blíster Fuerzas Temporales (ES)", "BLÍSTER<br>FUERZAS TEMPORALES",
  [("¿Sabías que en *Fuerzas Temporales* hay Pokémon que vienen del *pasado* y del *futuro*?", "(lt)=>P.estrellas(80)+P.reloj(540,880,lt*3,200,'#ff6ad5')"),
   ("Se llaman Pokémon *paradoja*: versiones *antiguas* o *robóticas* de Pokémon que ya conoces.", "(lt)=>P.estrellas(80)+P.orbe(300,950,140,'#c99a6a',lt)+P.orbe(780,950,140,'#7fd3ff',lt+1)+P.texto('?',500,860,sg(lt,.6,1),200,'#fff')"),
   ("La colección salió en *2024* y trajo las cartas *AS TÁCTICO*: solo puedes llevar *una* por baraja.", "(lt)=>P.estrellas(60)+P.carta(380,640,1.2,'#ff6ad5',lt,-4,'AS')+P.cifra(lt,1,0,1300,'','',200,'#fff',1,1.6)"),
   ("El blíster trae *sobres* y una carta de regalo.", "(lt)=>P.estrellas(60)+P.sobre(330,700,1.2,'#5a1f8a','#d92a8a',sg(lt,.4,1.4))")],
  "Un blíster de Fuerzas Temporales, la colección de los Pokémon paradoja.", art="lo"),
 cartas("cartas-magic-fallout", "magic", "Magic|Baraja|fallout|EN", "Mazo Commander Fallout de Magic (EN)", "MAZO COMMANDER<br>FALLOUT",
  [("¿Sabías que *Magic* fue el *primer* juego de cartas coleccionables moderno, en *1993*?", f"(lt)=>{FC}+P.texto('1993',300,720,sg(lt,.3,.7),240,PALETA.acento)+P.dorso(400,1050,.9,-6,'#6b4423')"),
   ("En el formato *Commander* juegas con *100* cartas… y no se puede repetir *ninguna*.", f"(lt)=>{FC}+P.cifra(lt,100,0,600,'','',240,'#fff')+P.abanico(540,1250,lt,6,['#f2c94c','#a8791f','#6b4423','#d9dde6','#2b1a0e','#c94a4a'])"),
   ("Bueno, salvo las *tierras básicas*: de esas puedes poner las que quieras.", f"(lt)=>P.colinas('#4a3a22',1250,lt*30)+P.suelo('#2b1a0e')+P.montana(540,1500,700,600,'#6b4423')"),
   ("Este mazo está inspirado en *Fallout*, los videojuegos del *mundo arrasado*.", "(lt)=>P.arena(1500,'#8a7a4a')+P.sol(780,640,120,'#ffcf6a')+P.muro(120,1500,300,260,'#5a4a32')+P.muro(640,1500,340,180,'#5a4a32')")],
  "El mazo de Commander de Fallout para Magic: The Gathering, en inglés.", art="lo"),
 cartas("cartas-etb-30-aniversario", "pokemon", PK+"Elite Trainer Box|celebracion 30 aniversario|ES", "Elite Trainer Box 30 Aniversario (ES)", "ETB<br>30 ANIVERSARIO",
  [("¿Sabías que *Pokémon* cumple *30 años*?", f"(lt)=>{FC}+P.cifra(lt,30,0,680,'','',360,PALETA.acento)+P.destellos(lt,10,'#ffe14a')"),
   ("Los primeros juegos, *Pokémon Rojo y Verde*, salieron en Japón el *27 de febrero de 1996*.", f"(lt)=>{FC}+P.calendario(330,620,'FEB','1996',sg(lt,.1,.5),0)+P.orbe(260,1300,80,'#e94a63',lt)+P.orbe(820,1300,80,'#2fb36e',lt+1)"),
   ("Para celebrarlo hay una colección especial con *más de 160* cartas.", f"(lt)=>{FC}+P.abanico(540,1150,lt,7)+P.cifra(lt,160,0,560,'+','',200,'#fff')"),
   ("Esta caja trae *9 sobres* y una carta promocional de *Nidorina*.", f"(lt)=>{FC}+[0,1,2].map(i=>P.sobre(180+i*250,900,.8,'#2b4dbf','#f2c94c',0,(i-1)*8)).join('')+P.chip('× 9',800,1200,sg(lt,1,1.4),PALETA.acento,'#14203f',70)")],
  "La Elite Trainer Box del 30 aniversario de Pokémon, con 9 sobres y la promo de Nidorina."),
 cartas("cartas-lata-30-aniversario", "pokemon", PK+"Lata|celebracion 30 aniversario|ES", "Lata 30 Aniversario (ES)", "LATA<br>30 ANIVERSARIO",
  [("¿Sabías que al principio solo había *151* Pokémon?", f"(lt)=>{FC}+P.cifra(lt,151,0,700,'','',300,PALETA.acento)"),
   ("Hoy ya son *más de 1.000*.", f"(lt)=>{FC}+P.cifra(lt,1000,0,700,'+','',240,'#fff')+[...Array(12)].map((_,i)=>P.orbe(120+(i%6)*170,1250+Math.floor(i/6)*170,50*eo(sg(lt,.2+i*.08,.6+i*.08)),['#e94a63','#3a7bd5','#f2c94c','#2fb36e'][i%4],lt)).join('')"),
   ("Esta mini lata es del *30 aniversario*: trae *sobres*, *pegatinas* y una carta con ilustración.", f"(lt)=>{FC}+P.lata(340,700,1.1,'#f2c94c','#b8860b','30',sg(lt,.1,.6))+P.sobre(700,1100,.6,'#2b4dbf','#7a3ad6',0,10)"),
   ("Cabe en la palma de la mano… y se puede coleccionar.", f"(lt)=>{FC}+[0,1,2].map(i=>P.lata(140+i*290,900,.7,['#f2c94c','#e94a63','#3a7bd5'][i],'#333','30',sg(lt,.2+i*.3,.6+i*.3))).join('')")],
  "Una mini lata del 30 aniversario de Pokémon, con sobres, pegatinas y una carta con ilustración."),
 cartas("cartas-bundle-30-aniversario", "pokemon", PK+"Bundle|celebracion 30 aniversario|ES", "Bundle 30 Aniversario (ES)", "BUNDLE<br>30 ANIVERSARIO",
  [("¿Sabías que un *bundle* es la forma más fácil de pillar *varios sobres* de golpe?", f"(lt)=>{FC}+[0,1,2,3,4,5].map(i=>P.sobre(90+(i%3)*300,700+Math.floor(i/3)*420,.65,'#2b4dbf','#f2c94c',0,(i%3-1)*6)).join('')"),
   ("Este es el del *30 aniversario* de Pokémon y trae *6 sobres*.", f"(lt)=>{FC}+P.cifra(lt,6,0,700,'','',360,PALETA.acento)"),
   ("Cada sobre lleva cartas de la colección especial del aniversario.", f"(lt)=>{FC}+P.sobre(320,700,1.3,'#2b4dbf','#f2c94c',sg(lt,.3,1.2))+P.destellos(lt,8,'#ffe14a')"),
   ("Y en cualquiera puede salir una carta *rara*.", f"(lt)=>{FC}+P.carta(380,700,1.2,'#f2c94c',lt,-4,'★')+P.flash(lt,.3)")],
  "El bundle del 30 aniversario de Pokémon, con 6 sobres.", art="lo"),
 cartas("cartas-coleccion-mega-venusaur", "verde", PK+"Colección|mega venusaur ex|LAT", "Colección Premium Mega Venusaur ex (LAT)", "COLECCIÓN<br>MEGA VENUSAUR EX",
  [("¿Sabías que *Venusaur* es la última evolución de uno de los *tres* primeros Pokémon iniciales?", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.orbe(260+i*280,900,100,['#2fb36e','#e94a2a','#3a7bd5'][i],lt+i)).join('')+P.cifra(lt,3,0,1200,'','',200,'#fff')"),
   ("Lleva una *flor enorme* en la espalda, y es de tipo *Planta* y *Veneno*.", "(lt)=>P.suelo(PALETA.suelo)+P.florGrande(540,1000,170,sg(lt,.1,.9),'#ff7ab6',lt)+P.chip('PLANTA',150,560,sg(lt,.6,1),'#2fb36e','#fff',60)+P.chip('VENENO',600,600,sg(lt,1.2,1.6),'#9a4ad8','#fff',60)"),
   ("Con la *megaevolución*, esa flor se hace todavía *más grande*.", "(lt)=>P.suelo(PALETA.suelo)+P.florGrande(540,1000,110+eo(sg(lt,.3,1.6))*110,1,'#ff7ab6',lt)+P.destellos(lt,8,'#b8ff6a')"),
   ("Esta colección es la edición de *Latinoamérica*, con las cartas *en español*.", "(lt)=>P.suelo(PALETA.suelo)+P.abanico(540,1100,lt,5,['#2fb36e','#9ad08a','#ff7ab6','#1f4a2f','#b8ff6a'])+P.chip('ESPAÑOL',360,1400,sg(lt,1,1.4),PALETA.acento,'#0a1a12',60)")],
  "La Colección Premium de Mega Venusaur ex en edición latinoamericana (cartas en español)."),
 cartas("cartas-baraja-mega-lucario", "hielo", PK+"Baraja|mega lucario ex|ES", "Baraja de Combate Mega Lucario ex (ES)", "BARAJA<br>MEGA LUCARIO EX",
  [("¿Sabías que *Lucario* puede sentir el *aura* de los demás?", "(lt)=>P.estrellas(60)+P.orbe(540,950,150+Math.sin(lt*3)*20,'#3a7bd5',lt)+[0,1,2].map(i=>`<div style=\"position:absolute;left:${540-(200+i*120+lt*60%120)}px;top:${950-(200+i*120+lt*60%120)}px;width:${2*(200+i*120+lt*60%120)}px;height:${2*(200+i*120+lt*60%120)}px;border-radius:50%;border:6px solid rgba(127,211,255,${.5-i*.15})\"></div>`).join('')"),
   ("Por eso le llaman el Pokémon *Aura*: nota lo que sienten las personas y los Pokémon.", "(lt)=>P.estrellas(60)+P.orbe(540,950,120,'#7fd3ff',lt)+P.destellos(lt,8,'#9fd3ff')"),
   ("En *2005* tuvo su propia película: *Lucario y el misterio de Mew*.", "(lt)=>P.estrellas(60)+P.texto('2005',320,760,sg(lt,.3,.7),220,'#fff')"),
   ("Esta baraja trae *60* cartas: lista para jugar en cuanto la abres.", f"(lt)=>{FC}+P.cifra(lt,60,0,700,'','',300,PALETA.acento)+P.abanico(540,1300,lt,5,['#3a7bd5','#7fd3ff','#1c3a68','#f2c94c','#e9eef7'])")],
  "La baraja de combate de Mega Lucario ex: 60 cartas listas para jugar."),
 cartas("cartas-yugioh-legendary", "magic", "Yu-Gi-Oh!|Colección|legendary collection|EN", "Legendary Collection de Yu-Gi-Oh! (EN)", "YU-GI-OH!<br>LEGENDARY COLLECTION",
  [("¿Sabías que *Yu-Gi-Oh!* empezó como un *manga*, en *1996*?", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,720,1,sg(lt,.2,.7),'#6b4423')+P.texto('1996',360,560,sg(lt,.8,1.2),160,PALETA.acento)"),
   ("Lo creó *Kazuki Takahashi*, y al principio el juego de cartas era solo *una parte* de la historia.", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,720,1,1,'#6b4423')+P.dorso(700,560,.5,10,'#6b4423')"),
   ("Gustó tanto que acabó siendo lo más importante… y un juego de cartas *de verdad*.", "(lt)=>P.suelo(PALETA.suelo)+P.abanico(540,1050,lt,7,['#f2c94c','#a8791f','#6b4423','#d9dde6','#2b1a0e','#3a7bd5','#c94a4a'])"),
   ("Las cartas más famosas: el *Dragón Blanco de Ojos Azules* y el *Mago Oscuro*.", "(lt)=>P.suelo(PALETA.suelo)+P.carta(200,700,1,'#9fd3ff',lt,-8,'★')+P.carta(560,740,1,'#8a4ab8',lt+.4,8,'★')")],
  "La Legendary Collection de Yu-Gi-Oh!, en inglés."),
 cartas("cartas-lata-leyendas-azules", "hielo", PK+"Lata|leyendas azules|ES", "Lata Leyendas Azules (ES)", "LATA<br>LEYENDAS AZULES",
  [("¿Sabías que, según la leyenda Pokémon, *Kyogre* creó los *mares*?", "(lt)=>P.mar(lt,1100,'#1f5aa8')+P.orbe(540,800,160,'#2b6fe3',lt)"),
   ("Hizo llover tanto que los océanos se hicieron *más grandes*.", "(lt)=>P.lluvia(lt,'rgba(159,211,255,.7)')+P.mar(lt,1500-eo(sg(lt,.2,2.4))*400,'#1f5aa8')"),
   ("Y *Dialga* es el Pokémon que controla el *tiempo*.", "(lt)=>P.estrellas(80)+P.reloj(540,900,lt*4,220,'#9fd3ff')"),
   ("En esta lata vienen *sobres* y una carta grande de uno de estos *legendarios azules*.", f"(lt)=>{FC}+P.lata(340,700,1.2,'#2b6fe3','#0f2a5a','',sg(lt,.1,.6))+P.carta(720,1080,.6,'#2b6fe3',lt,12,'★')")],
  "La lata Leyendas Azules de Pokémon, con sobres y una carta de un legendario azul."),
 cartas("cartas-etb-corona-astral", "espacio", PK+"Elite Trainer Box|corona astral|ES", "Elite Trainer Box Corona Astral (ES)", "ETB<br>CORONA ASTRAL",
  [("¿Sabías que *Corona Astral* gira en torno a *Terapagos*, el Pokémon del *teracristal*?", "(lt)=>P.estrellas(120)+P.orbe(540,950,180,'#7fd3ff',lt)+P.destellos(lt,10,'#ffffff')"),
   ("La *teracristalización* hace que un Pokémon brille como una *joya* y cambie de tipo.", "(lt)=>P.estrellas(120)+`<div style=\"position:absolute;left:390px;top:780px;width:300px;height:300px;transform:rotate(45deg) scale(${eb(sg(lt,.2,.8))});background:linear-gradient(135deg,#9fd3ff,#ff6ad5,#ffe14a);box-shadow:0 0 90px #9fd3ff\"></div>`"),
   ("La colección salió en *septiembre de 2024*.", "(lt)=>P.estrellas(80)+P.calendario(330,640,'SEP','2024',sg(lt,.1,.5),0)"),
   ("Esta caja trae *9 sobres*, fundas y todo para jugar.", "(lt)=>P.estrellas(80)+[0,1,2].map(i=>P.sobre(180+i*250,900,.8,'#0f1430','#7fd3ff',0,(i-1)*8)).join('')+P.chip('× 9',800,1200,sg(lt,1,1.4),PALETA.acento,'#020208',70)")],
  "La Elite Trainer Box de Corona Astral, la colección de Terapagos, con 9 sobres."),
 cartas("cartas-sobre-brecha-paradojica", "fuego", PK+"Sobre en cartón|brecha paradojica|ES", "Sobre en cartón Brecha Paradójica (ES)", "SOBRE<br>BRECHA PARADÓJICA",
  [("¿Sabías que *Brecha Paradójica* llenó las cartas de Pokémon que *viajan en el tiempo*?", "(lt)=>P.estrellas(60)+P.reloj(540,880,-lt*3,200,'#ffb347')"),
   ("Salió en *noviembre de 2023*.", "(lt)=>P.estrellas(60)+P.calendario(330,640,'NOV','2023',sg(lt,.1,.5),0)"),
   ("Sus estrellas son *Bramaluna*, del pasado, y *Ferropaladín*, del futuro.", "(lt)=>P.estrellas(60)+P.orbe(300,950,150,'#d9431a',lt)+P.orbe(780,950,150,'#9fd3ff',lt+1)+P.chip('PASADO',170,1200,sg(lt,.6,1),'#d9431a','#fff',50)+P.chip('FUTURO',640,1200,sg(lt,1.4,1.8),'#9fd3ff','#120606',50)"),
   ("Este sobre viene en su *expositor de cartón*, perfecto para regalar.", "(lt)=>P.estrellas(60)+P.sobre(330,700,1.2,'#8a1f0a','#ffb347',sg(lt,.6,1.6))")],
  "Un sobre de Brecha Paradójica en expositor de cartón.", art="lo"),
 cartas("cartas-magic-hobbit", "magic", "Magic|Caja de sobres|el hobbit|EN", "Caja de El Hobbit de Magic (EN)", "MAGIC<br>EL HOBBIT",
  [("¿Sabías que *El Hobbit* lo escribió *J. R. R. Tolkien* en *1937*?", "(lt)=>P.colinas('#3a5a2a',1250,lt*20)+P.suelo('#2b4a22')+P.libroAbierto(240,620,1,sg(lt,.2,.7),'#6b4423')+P.texto('1937',360,480,sg(lt,.8,1.2),150,PALETA.acento)"),
   ("Ahora tiene su propia colección de *Magic*, que salió el *14 de agosto* de *2026*.", f"(lt)=>{FC}+P.calendario(330,620,'AGO','2026',sg(lt,.1,.5),0)"),
   ("Y ojo: en *2023*, una carta única del *Anillo Único* se vendió por unos *2 millones* de dólares.", "(lt)=>P.suelo(PALETA.suelo)+`<div style=\"position:absolute;left:390px;top:640px;width:300px;height:300px;border-radius:50%;border:34px solid #f2c94c;box-shadow:0 0 80px #f2c94c,inset 0 0 40px #a8791f;transform:rotate(${lt*40}deg)\"></div>`+P.cifra(lt,2,0,1150,'','M $',200,'#fff',1,1.8)"),
   ("Esta caja trae sobres para empezar la colección.", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2,3].map(i=>P.sobre(120+i*220,900+Math.sin(lt*2+i)*14,.7,'#3a2412','#a8791f',0,(i-1.5)*6)).join('')")],
  "La caja de Magic: The Gathering de El Hobbit, en inglés."),
 cartas("cartas-lorcana-azurite", "disney", "Lorcana|Sobre|azurite sea|EN", "Sobre Azurite Sea de Lorcana (EN)", "LORCANA<br>AZURITE SEA",
  [("¿Sabías que *Lorcana* es el juego de cartas de *Disney*?", f"(lt)=>{FC}+P.abanico(540,1050,lt,5,['#8a4ab8','#f2b8d8','#ffd36a','#3a7bd5','#2fb36e'])"),
   ("Lo hacen con *Ravensburger*, la de los puzles, y salió en *2023*.", "(lt)=>P.estrellas(60)+P.texto('2023',320,760,sg(lt,.3,.7),220,PALETA.acento)"),
   ("En el juego, los personajes se llaman *Destellos*: versiones *mágicas* de los de las películas.", "(lt)=>P.estrellas(80)+P.destellos(lt,14,'#ffd36a')+P.orbe(540,950,140,'#f2b8d8',lt)"),
   ("*Azurite Sea* es la *sexta* colección, de *2024*.", f"(lt)=>P.mar(lt,1250,'#2b6fe3')+P.cifra(lt,6,0,700,'','ª',300,PALETA.acento)")],
  "Un sobre de Azurite Sea, la sexta colección de Disney Lorcana, en inglés.", art="lo"),
 cartas("cartas-dragon-ball-fs07", "fuego", "Dragon Ball|Baraja|inicio fs-07|EN", "Baraja de inicio FS-07 de Dragon Ball Fusion World (EN)", "DRAGON BALL<br>FUSION WORLD FS-07",
  [("¿Sabías que *Dragon Ball* empezó como un manga de *Akira Toriyama*, en *1984*?", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,720,1,sg(lt,.2,.7),'#d9431a')+P.texto('1984',360,560,sg(lt,.8,1.2),160,'#fff')"),
   ("Hoy tiene su propio juego de cartas: *Fusion World*, que salió en *2024*.", "(lt)=>P.suelo(PALETA.suelo)+P.orbe(540,900,150,'#ffb347',lt)+P.texto('2024',360,1150,sg(lt,.8,1.2),180,'#fff')"),
   ("Se juega con cartas *físicas*… y también tiene versión *digital*.", "(lt)=>P.suelo(PALETA.suelo)+P.carta(200,780,1,'#ffb347',lt,-8,'★')+`<div style=\"position:absolute;left:600px;top:760px;width:280px;height:480px;border-radius:30px;background:#14121c;border:10px solid #3a3a44\"><div style=\"position:absolute;inset:30px;border-radius:12px;background:linear-gradient(180deg,#d9431a,#ffb347)\"></div></div>`"),
   ("Esta baraja de inicio, la *FS-07*, viene lista para jugar.", "(lt)=>P.suelo(PALETA.suelo)+P.abanico(540,1100,lt,6,['#d9431a','#ffb347','#3a7bd5','#f2c94c','#2b1a0e','#e9eef7'])")],
  "La baraja de inicio FS-07 de Dragon Ball Super Fusion World, en inglés."),
 cartas("cartas-etb-mascarada", "verde", PK+"Elite Trainer Box|mascarada crepuscular|ES", "Elite Trainer Box Mascarada Crepuscular (ES)", "ETB<br>MASCARADA CREPUSCULAR",
  [("¿Sabías que *Ogerpon*, la estrella de *Mascarada Crepuscular*, tiene *4* máscaras?", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2,3].map(i=>P.orbe(200+i*230,900,90*eo(sg(lt,.2+i*.3,.6+i*.3)),['#2fb36e','#3a7bd5','#e94a2a','#8a8f9e'][i],lt)).join('')"),
   ("Según la máscara que se ponga, *cambia de tipo*: Planta, Agua, Fuego o Roca.", "(lt)=>P.suelo(PALETA.suelo)+P.orbe(540,950,180,['#2fb36e','#3a7bd5','#e94a2a','#8a8f9e'][Math.floor(lt*1.2)%4],lt)"),
   ("La colección salió en *mayo de 2024*.", "(lt)=>P.suelo(PALETA.suelo)+P.calendario(330,640,'MAY','2024',sg(lt,.1,.5),0)"),
   ("Esta caja trae *9 sobres* y todo lo que necesitas para jugar.", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.sobre(180+i*250,900,.8,'#1f4a2f','#9ad08a',0,(i-1)*8)).join('')+P.chip('× 9',800,1200,sg(lt,1,1.4),PALETA.acento,'#0a1a12',70)")],
  "La Elite Trainer Box de Mascarada Crepuscular, la colección de Ogerpon, con 9 sobres."),
 cartas("cartas-lata-team-rocket", "terror", PK+"Lata|team rocket|LAT", "Lata Team Rocket (LAT)", "LATA<br>TEAM ROCKET",
  [("¿Sabías que el *Team Rocket* ya tuvo su propia colección de cartas en el año *2000*?", "(lt)=>P.estrellas(60)+P.texto('2000',320,760,sg(lt,.3,.7),220,PALETA.acento)+P.dorso(400,1050,.8,-6,'#2b2b33')"),
   ("En el anime, *Jessie*, *James* y *Meowth* siempre acababan saliendo *volando*.", "(lt)=>P.estrellas(100)+P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.orbe(380+i*160+eo(sg(lt,.6,2.4))*(300+i*60),1300-eo(sg(lt,.6,2.4))*(650+i*60),70*(1-sg(lt,1.8,2.6)*.8),['#e94a4a','#7a5ad8','#f2e6c8'][i],lt)).join('')+P.destello(960,600,lt,1.8*sg(lt,2.2,2.6),'#fff')+P.flash(lt,.6,'#ffffff')"),
   ("En *2025* volvieron a las cartas con *Rivales Predestinados*: Pokémon del Team Rocket con su propio estilo.", "(lt)=>P.estrellas(60)+P.carta(380,700,1.2,'#e94a4a',lt,-4,'R')+P.texto('2025',380,1400,sg(lt,1,1.4),150,'#fff')"),
   ("Esta lata es la edición de *Latinoamérica*, con las cartas *en español*.", "(lt)=>P.suelo(PALETA.suelo)+P.lata(340,700,1.2,'#2b2b33','#0f0f12','R',sg(lt,.1,.6))+P.chip('ESPAÑOL',360,1350,sg(lt,1,1.4),PALETA.acento,'#050505',60)")],
  "La lata del Team Rocket en edición latinoamericana (cartas en español)."),
 cartas("cartas-ultrapremium-30-aniversario", "pokemon", PK+"Elite Trainer Box|ultrapremium 1 celebracion 30 aniversario|ES", "Colección Ultra Premium 30 Aniversario (ES)", "ULTRA PREMIUM<br>30 ANIVERSARIO",
  [("¿Sabías que la *Colección Ultra Premium* es la caja *más grande* del 30 aniversario de Pokémon?", f"(lt)=>{FC}+P.cifra(lt,30,0,680,'','',360,PALETA.acento)+P.corona(390,560,.9)"),
   ("Trae nada menos que *29 sobres*.", f"(lt)=>{FC}+[...Array(29)].map((_,i)=>P.sobre(60+(i%6)*160,620+Math.floor(i/6)*190-(1-eo(sg(lt,.05*i,.05*i+.4)))*200,.45,'#2b4dbf','#f2c94c',0,(i%3-1)*6)).join('')"),
   ("Hay dos versiones, *día* y *noche*: una con *Espeon ex* y otra con *Umbreon ex*.", "(lt)=>P.sol(330,850,140,'#ffcf5a')+P.estrellas(60)+P.luna(780,820)+P.carta(180,1080,.8,'#ffcf5a',lt,-6,'ex')+P.carta(620,1080,.8,'#3a3a6a',lt,6,'ex')"),
   ("Y además, una carta de *Pikachu ex* y un sobre de la *Colección Clásica*.", f"(lt)=>{FC}+P.carta(380,680,1.2,'#ffe14a',lt,-4,'ex')+P.rayo(820,700,.9,'#ffe14a',.6+Math.sin(lt*6)*.4)")],
  "La Colección Ultra Premium del 30 aniversario de Pokémon: 29 sobres, Espeon ex o Umbreon ex y Pikachu ex."),
]

# =====================================================================================
#                                     PILLAO JUEGOS
# =====================================================================================
VIDEOS += [
 juego("kcd2", "campo", "Kingdom Come: Deliverance II", "KINGDOM COME<br>DELIVERANCE II", 18.59, 59.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Kingdom Come: Deliverance II* tienes que *lavarte*… o la gente te trata *peor*?", "(lt)=>P.colinas('#3a5a2a',1250,lt*20)+P.suelo('#3a5a2a')+P.persona(540,1500,1.1,'sorpresa','#f0c39a','#6b4a2a','#5a3a22',1)+[0,1,2,3].map(i=>`<div style=\"position:absolute;left:${380+i*90}px;top:${900-((lt*120+i*60)%240)}px;width:20px;height:60px;border-radius:10px;background:rgba(140,170,80,.6);transform:rotate(${Math.sin(lt*3+i)*20}deg)\"></div>`).join('')"),
   ("Si vas sucio o con la ropa manchada de *sangre*, los vecinos te *miran mal* y los comerciantes te *cobran más*.", "(lt)=>P.suelo('#3a5a2a')+P.casita(140,1500,1)+P.persona(780,1500,1,'enfadado','#f0c39a','#6b4a2a','#3a2a1f',0)+P.billete(420,800,sg(lt,.8,1.2),-8)+P.billete(520,860,sg(lt,1.1,1.5),10)"),
   ("Pasa en la *Bohemia* del siglo *XV*, y hasta puedes visitar una ciudad real: *Kutná Hora*.", "(lt)=>P.colinas('#3a5a2a',1250,lt*20)+P.suelo('#3a5a2a')+P.castillo(280,1500,1,'#8a8070','#d9433a')+P.texto('1403',360,640,sg(lt,.6,1),170,PALETA.acento)"),
   ("Lo hizo *Warhorse*, un estudio de *Praga*, y salió en *febrero de 2025*.", "(lt)=>P.suelo('#3a5a2a')+P.calendario(330,640,'FEB','2025',sg(lt,.1,.5),0)+P.caballo(540,1500,.9,'#7a4a2a',lt*5)")],
  "Una aventura medieval realista en la Bohemia del siglo XV, donde tú eres un herrero que se convierte en caballero."),
 juego("hogwarts", "noche", "Hogwarts Legacy", "HOGWARTS<br>LEGACY", 4.79, 59.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que *Hogwarts Legacy* fue el juego *más vendido* de *2023* en Estados Unidos?", "(lt)=>P.estrellas(100)+P.luna(820,540)+P.castillo(280,1500,1,'#3a3a5a','#c9a24a')+P.copa(780,1000,.6)"),
   ("Ganó a juegos como *Zelda* o *Call of Duty*.", "(lt)=>P.estrellas(100)+P.copa(370,620,1)+P.destellos(lt,10,'#ffe14a')"),
   ("Eres un estudiante de *quinto curso* en el colegio de magia, y puedes recorrer el castillo *entero*.", "(lt)=>P.estrellas(100)+P.castillo(280,1500,1,'#3a3a5a','#c9a24a')+P.persona(830,1500,.8,'feliz','#f0c39a','#2a2a3a','#5a3a22',1)+P.destellos(lt,6,'#ffd36a')"),
   ("La historia pasa en el siglo *XIX*, unos *cien años* antes de los libros.", "(lt)=>P.estrellas(80)+P.texto('1890',320,760,sg(lt,.3,.7),240,PALETA.acento)+P.libroAbierto(240,1100,.9,sg(lt,.8,1.3),'#3a2433')")],
  "Un mundo abierto de magia en el colegio Hogwarts del siglo XIX: hechizos, criaturas, escobas y misterios."),
 juego("hollowknight", "noche", "Hollow Knight", "HOLLOW<br>KNIGHT", 8.14, 17.17, "CJS CD Keys", "PC", "CLAVE STEAM",
  [("¿Sabías que *Hollow Knight* lo hicieron solo *tres personas*?", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.persona(260+i*280,1500,.75,'feliz','#f0c39a',['#3a5ad8','#2fb36e','#d9433a'][i],'#3a2a1f',i%2)).join('')+P.cifra(lt,3,0,600,'','',240,PALETA.acento)"),
   ("Su estudio, *Team Cherry*, es de *Australia*, y pidió dinero en *Kickstarter* en *2014*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2014',320,700,sg(lt,.2,.6),220,'#fff')+[0,1,2,3,4].map(i=>P.billete(140+i*170,1150+Math.sin(lt*3+i)*20,sg(lt,.8+i*.15,1.2+i*.15),(i-2)*10)).join('')"),
   ("El juego salió en *2017*, y su segunda parte, *Silksong*, tardó *ocho años* más: llegó en *2025*.", "(lt)=>P.suelo(PALETA.suelo)+P.calendario(330,620,'SEP','2025',sg(lt,.1,.5),0)+P.cifra(lt,8,0,1180,'','AÑOS',160,'#fff',1,2)"),
   ("Exploras un reino de *insectos* bajo tierra, lleno de cuevas y *jefes* durísimos.", "(lt)=>P.suelo('#0e0e18')+P.montana(200,1500,500,600,'#1a1a2e')+P.montana(860,1500,600,800,'#141428')+P.espada(540,900,1,-30+Math.sin(lt*3)*10)")],
  "Un metroidvania dibujado a mano en un reino de insectos bajo tierra, con jefes durísimos y mucho que explorar."),
 juego("gtav-enhanced", "neon", "Grand Theft Auto V Enhanced", "GTA V<br>ENHANCED", 9.65, 29.99, "Yuplay", "PC", "CLAVE ROCKSTAR",
  [("¿Sabías que *GTA V* costó unos *265 millones de dólares* de hacer?", "(lt)=>P.edificios('#1a0a2a','#ff6ad5',4)+[0,1,2,3,4,5].map(i=>P.billete(120+i*150,800+Math.sin(lt*3+i)*30,sg(lt,.2+i*.12,.6+i*.12),(i-2.5)*8,'$')).join('')+P.cifra(lt,265,0,1100,'','M $',170,'#fff',.6,2)"),
   ("Y en solo *24 horas* ya había ganado *800 millones*.", "(lt)=>P.edificios('#1a0a2a','#ff6ad5',4)+P.reloj(540,800,lt*6,150)+P.cifra(lt,800,0,1100,'','M $',170,PALETA.acento,.6,2)"),
   ("Salió en *2013* y ya ha vendido *más de 200 millones* de copias.", "(lt)=>P.edificios('#1a0a2a','#ff6ad5',4)+P.texto('2013',320,700,sg(lt,.2,.6),200,'#fff')+P.cifra(lt,200,0,1050,'+','M',200,PALETA.acento,1,2)"),
   ("La versión *Enhanced* para PC tiene mejores *gráficos* y carga *más rápido*.", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.coche(200+lt*60,1480,1.3,'#ff6ad5')+P.edificios('#1a0a2a','#ff6ad5',4,.7)")],
  "Los Santos en su mejor versión para PC: tres protagonistas, golpes y un mundo abierto enorme, con mejores gráficos y cargas."),
 juego("deadbydaylight", "terror", "Dead by Daylight", "DEAD BY<br>DAYLIGHT", 6.89, 19.99, "Instant Gaming", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Dead by Daylight* juegan *cuatro* contra *uno*?", "(lt)=>P.luna(820,540)+P.suelo(PALETA.suelo)+[0,1,2,3].map(i=>P.persona(150+i*170,1500,.55,'sorpresa','#f0c39a',['#3a5ad8','#2fb36e','#d9a43a','#8a4ab8'][i],'#3a2a1f',i%2)).join('')+P.persona(880,1500,1,'enfadado','#8a8f9e','#14121c','#14121c',0)"),
   ("Cuatro intentan *escapar*… y uno es el *asesino* que los persigue.", "(lt)=>P.luna(820,540)+P.lluvia(lt)+P.suelo(PALETA.suelo)+P.persona(260+lt*40,1500,.8,'sorpresa','#f0c39a','#3a5ad8','#3a2a1f',1)+P.persona(760+lt*20,1500,1,'enfadado','#8a8f9e','#14121c','#14121c',0)"),
   ("Lo hizo *Behaviour*, un estudio de *Canadá*, y salió en *2016*.", "(lt)=>P.luna(820,540)+P.suelo(PALETA.suelo)+P.texto('2016',320,760,sg(lt,.3,.7),220,'#fff')"),
   ("Y han ido llegando asesinos de películas de terror, como *Michael Myers* o *Freddy Krueger*.", "(lt)=>P.luna(820,540)+P.suelo(PALETA.suelo)+P.flash(lt,.4,'#e94a4a')+P.garras(380,800,1,sg(lt,.5,1))")],
  "El terror asimétrico de cuatro supervivientes contra un asesino, con monstruos de películas de miedo."),
 juego("megaman11", "hielo", "Mega Man 11", "MEGA MAN<br>11", 5.66, 29.99, "Yuplay", "PC", "CLAVE STEAM",
  [("¿Sabías que en Japón *Mega Man* se llama *Rockman*?", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.chip('ROCKMAN',280,760,sg(lt,.3,.7),'#9fd3ff','#081428',110)"),
   ("Viene de la música *rock*… y por eso su hermana se llama *Roll*: *rock and roll*.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.chip('ROCK',170,720,sg(lt,.2,.6),'#9fd3ff','#081428',100)+P.chip('ROLL',600,900,sg(lt,.8,1.2),'#ff6ad5','#fff',100)+P.texto('♪',480,1150,sg(lt,1.2,1.6),200,'#fff')"),
   ("*Mega Man 11* salió en *2018*, *ocho años* después del anterior.", "(lt)=>P.estrellas(60)+P.calendario(330,620,'OCT','2018',sg(lt,.1,.5),0)+P.cifra(lt,8,0,1180,'','AÑOS',160,'#fff',1,2)"),
   ("Y trae un truco nuevo: puedes *frenar el tiempo* con el sistema de *doble engranaje*.", "(lt)=>P.estrellas(60)+P.reloj(540,900,lt*.4,200,'#9fd3ff')")],
  "El clásico de plataformas y disparos de Capcom, con el nuevo sistema de doble engranaje para frenar el tiempo."),
 juego("silenthill2", "terror", "SILENT HILL 2", "SILENT HILL<br>2", 17.39, 69.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que la famosa *niebla* de *Silent Hill* nació por los *límites* de la PlayStation?", "(lt)=>P.edificios('#2b2b33','#4a4a52',3)+[0,1,2,3,4,5].map(i=>P.nube(-200+rnd(i)*1000+Math.sin(lt+i)*60,700+rnd(i+5)*800,3,'rgba(200,200,210,.55)')).join('')"),
   ("La consola no podía dibujar la ciudad *muy lejos*, así que la *taparon con niebla*… y dio *más miedo*.", "(lt)=>P.edificios('#2b2b33','#4a4a52',3)+`<div style=\"position:absolute;inset:0;background:linear-gradient(180deg,rgba(200,200,210,${.2+sg(lt,.3,2)*.7}),rgba(200,200,210,.2) 80%)\"></div>`"),
   ("Este es el *remake* de *2024* del juego original de *2001*.", "(lt)=>P.edificios('#2b2b33','#4a4a52',3)+P.texto('2001',140,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2024',560,1000,sg(lt,1.2,1.6),200,PALETA.acento)"),
   ("Lo hizo *Bloober Team*, un estudio de *Polonia*.", "(lt)=>P.edificios('#2b2b33','#4a4a52',3)+P.lluvia(lt)+P.persona(540,1500,1,'sorpresa','#f0c39a','#4a5a3a','#3a2a1f',0)")],
  "El remake del clásico de terror psicológico: James busca a su mujer en un pueblo envuelto en niebla."),
 juego("daysgone", "fuego", "Days Gone", "DAYS<br>GONE", 9.99, 39.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Days Gone* te pueden perseguir *hordas* de hasta *500* infectados a la vez?", "(lt)=>P.colinas('#3a2a1f',1250)+P.suelo('#2a1a10')+[...Array(40)].map((_,i)=>`<div style=\"position:absolute;left:${(rnd(i)*1300-200+lt*80)%1200}px;top:${1300+rnd(i+3)*200}px;width:30px;height:90px;border-radius:15px 15px 4px 4px;background:#1a0f0a\"></div>`).join('')+P.cifra(lt,500,0,620,'','',240,PALETA.acento)"),
   ("Vas en *moto*, y si te quedas sin *gasolina* en mitad de la carretera… estás perdido.", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.moto(220,1480,1.1,'#5a4a3a',lt*3)"),
   ("Lo hizo *Bend Studio*, de *Oregón*, en Estados Unidos.", "(lt)=>P.colinas('#3a2a1f',1250)+[0,1,2,3].map(i=>P.arbol(140+i*260,500+rnd(i)*200,'#2f4a2a')).join('')+P.suelo('#2a1a10')"),
   ("Salió en *PS4* en *2019* y llegó a *PC* en *2021*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2019',140,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2021',560,1000,sg(lt,1.2,1.6),200,PALETA.acento)")],
  "Un mundo abierto postapocalíptico en moto, sobreviviendo a hordas enormes de infectados."),
 juego("bayonetta", "neon", "Bayonetta", "BAYONETTA", 4.99, 19.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que el *pelo* de *Bayonetta* es a la vez su *ropa* y su *arma*?", "(lt)=>P.estrellas(80)+P.mancha(540,950,1.4,'#14121c',lt)+P.destellos(lt,8,'#ff6ad5')"),
   ("En sus ataques más fuertes usa el pelo para invocar *demonios* gigantes.", "(lt)=>P.estrellas(80)+P.mancha(540,950,.6+eo(sg(lt,.3,1.6))*1.6,'#14121c',lt)+P.flash(lt,1.6,'#ff6ad5')"),
   ("Lo hizo *PlatinumGames* y lo dirigió *Hideki Kamiya*, el creador de *Devil May Cry*.", "(lt)=>P.estrellas(80)+P.espada(380,800,1.2,-40)+P.espada(700,800,1.2,40)"),
   ("Salió en *2009*, y es uno de los juegos de acción más *locos* que hay.", "(lt)=>P.estrellas(80)+P.texto('2009',320,760,sg(lt,.3,.7),220,PALETA.acento)+P.particulas(lt%1.6,30,540,900,'#ff6ad5',700)")],
  "Acción frenética con una bruja que pelea con pistolas en los tacones y su propio pelo."),
 juego("spiderman-remastered", "marvel", "Marvel's Spider-Man Remastered", "SPIDER-MAN<br>REMASTERED", 16.79, 59.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Marvel's Spider-Man* sale *Stan Lee*, el creador del personaje?", "(lt)=>P.edificios('#1f0a14','#ffd36a',5)+P.telarana(540,900,360,.4)+P.texto('?',480,760,sg(lt,.4,.8),220,'#fff')"),
   ("Hace un *cameo*: es el dueño de una *cafetería* y charla con Peter.", "(lt)=>P.suelo(PALETA.suelo)+P.casita(140,1500,1.3,'#c2182e','#4a0f1f')+P.bocadillo('☕',420,820,sg(lt,.4,.8))"),
   ("Lo hizo *Insomniac Games* y salió en *2018*.", "(lt)=>P.edificios('#1f0a14','#ffd36a',5)+P.texto('2018',320,760,sg(lt,.3,.7),220,PALETA.acento)"),
   ("Te balanceas por un *Nueva York* enorme, con *cientos* de cosas que hacer.", "(lt)=>P.edificios('#1f0a14','#ffd36a',8)+`<svg style=\"position:absolute;left:0;top:0\" width=\"1080\" height=\"1600\"><path d=\"M${540+Math.sin(lt*2)*300} 300 L 540 ${900+Math.cos(lt*2)*60}\" stroke=\"#fff\" stroke-width=\"6\"/></svg>`+P.orbe(540,900+Math.cos(lt*2)*60,40,'#c2182e',lt)")],
  "Balancéate por Nueva York con Peter Parker en la versión remasterizada para PC."),
 juego("spiderman2", "marvel", "Marvel's Spider-Man 2", "SPIDER-MAN<br>2", 24.26, 59.99, "CJS CD Keys", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Spider-Man 2* puedes cambiar entre *dos* Spider-Man en cualquier momento?", "(lt)=>P.edificios('#1f0a14','#ffd36a',5)+P.orbe(330,900,120,'#c2182e',lt)+P.orbe(760,900,120,'#14121c',lt+1)+P.texto('⇄',480,830,sg(lt,.6,1),140,'#fff')"),
   ("Uno es *Peter Parker* y el otro, *Miles Morales*, y cada uno tiene sus *poderes*.", "(lt)=>P.edificios('#1f0a14','#ffd36a',5)+P.rayo(760,800,1,'#ffe14a',.6+Math.sin(lt*6)*.4)+P.telarana(300,900,240,.5)"),
   ("El gran villano es *Venom*, el simbionte negro.", "(lt)=>P.edificios('#1f0a14','#ff5a6a',5)+P.mancha(540,1000,1.6,'#0a0a10',lt)"),
   ("Salió en *PS5* en *2023* y llegó a *PC* en *2025*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2023',140,700,sg(lt,.3,.7),180,'rgba(255,255,255,.5)')+P.texto('2025',560,1000,sg(lt,1.2,1.6),200,PALETA.acento)")],
  "Peter Parker y Miles Morales juntos contra Venom, en un Nueva York todavía más grande."),
 juego("sonicmania", "hielo", "Sonic Mania", "SONIC<br>MANIA", 1.89, 19.99, "Loaded", "Xbox Series", "CLAVE XBOX",
  [("¿Sabías que *Sonic Mania* lo hizo un *fan*… al que acabó contratando *SEGA*?", "(lt)=>P.colinas('#2f7a4a',1200,lt*40)+P.suelo('#8a5a2a')+P.texto('FAN',380,700,sg(lt,.3,.7),200,PALETA.acento)"),
   ("Se llama *Christian Whitehead*, y empezó haciendo versiones de Sonic por su cuenta.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(540,1500,1,'feliz','#f0c39a','#3a5ad8','#c9a26a',1)+`<div style=\"position:absolute;left:640px;top:900px;width:300px;height:200px;border-radius:14px;background:#14121c;border:8px solid #3a3a44\"></div>`"),
   ("A SEGA le gustó tanto que le encargó un Sonic *oficial*.", "(lt)=>P.colinas('#2f7a4a',1200,lt*40)+P.suelo('#8a5a2a')+P.copa(380,620,.9)+P.destellos(lt,8,'#ffe14a')"),
   ("Salió en *2017* y es uno de los Sonic *mejor valorados* de la historia.", "(lt)=>P.colinas('#2f7a4a',1200,lt*80)+P.suelo('#8a5a2a')+P.velocidad(lt)+P.texto('2017',320,760,sg(lt,.3,.7),220,'#fff')")],
  "Sonic en 2D como en los 90: zonas clásicas rehechas, zonas nuevas y muchísima velocidad."),
 juego("witcher3", "campo", "The Witcher 3: Wild Hunt", "THE WITCHER 3<br>WILD HUNT", 13.19, 49.99, "Loaded", "PC", "CLAVE GOG",
  [("¿Sabías que *The Witcher 3* ha vendido *más de 50 millones* de copias?", "(lt)=>P.colinas('#3a5a2a',1250,lt*20)+P.suelo('#2b4a22')+P.cifra(lt,50,0,700,'+','M',260,PALETA.acento)"),
   ("Viene de unos libros del escritor polaco *Andrzej Sapkowski*.", "(lt)=>P.suelo(PALETA.suelo)+P.libroAbierto(240,720,1,sg(lt,.2,.7),'#3a2433')+P.espada(780,600,.8,30)"),
   ("Salió en *2015*, y dentro tiene su propio juego de cartas: el *Gwent*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2015',320,640,sg(lt,.3,.7),200,'#fff')+P.cartas(260,1000,sg(lt,1,1.6))"),
   ("Eres *Geralt*, un cazador de *monstruos*, buscando a la chica a la que crió como a una hija.", "(lt)=>P.luna(820,540)+P.colinas('#1a2a1a',1250)+P.suelo('#1a2a1a')+P.dragon(560+Math.sin(lt*2)*40,700,.9,'#2a2238',0,Math.sin(lt*6))+P.espada(300,1200,1,-40)")],
  "Uno de los mejores juegos de rol de la historia: Geralt de Rivia, monstruos, decisiones y cientos de horas."),
 juego("starfield", "espacio", "Starfield", "STARFIELD", 17.95, 49.99, "CJS CD Keys", "PC", "CLAVE STEAM",
  [("¿Sabías que *Starfield* tiene *más de 1.000* planetas para explorar?", "(lt)=>P.estrellas(140)+[...Array(8)].map((_,i)=>P.planeta(120+rnd(i)*840,600+rnd(i+4)*900,30+rnd(i+8)*60,['#7fd3ff','#ffb347','#9ad08a','#ff6ad5'][i%4],'#0f1430')).join('')+P.cifra(lt,1000,0,1500,'+','',170,'#fff')"),
   ("Es el *primer* universo nuevo de *Bethesda* en *25 años*.", "(lt)=>P.estrellas(140)+P.cifra(lt,25,0,700,'','AÑOS',220,PALETA.acento)"),
   ("Puedes diseñar tu propia *nave*, pieza a pieza.", "(lt)=>P.estrellas(140)+P.nave(540,900+Math.sin(lt*2)*20,1.2*eo(sg(lt,.1,1)),'#c9cfe0',sg(lt,1,1.6))"),
   ("Salió en *2023*, y es de los creadores de *Skyrim* y *Fallout*.", "(lt)=>P.estrellas(120)+P.planeta(540,900,240,'#7fd3ff','#0f1430',true)+P.texto('2023',360,1250,sg(lt,.8,1.2),180,'#fff')")],
  "El rol espacial de Bethesda: más de 1.000 planetas, naves a tu medida y una historia entre las estrellas."),
 juego("spacemarine2", "fuego", "Warhammer 40,000: Space Marine 2", "SPACE MARINE<br>2", 12.39, 59.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que *Space Marine 2* llegó *13 años* después del primero?", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.cifra(lt,13,0,700,'','AÑOS',220,PALETA.acento)"),
   ("Todo viene de *Warhammer 40.000*, un juego de *miniaturas* de mesa que existe desde *1987*.", "(lt)=>P.suelo('#3a2a1f')+[0,1,2,3,4].map(i=>P.soldado(200+i*170,1500,.9,'#3a6fd8','lanza')).join('')+P.texto('1987',320,700,sg(lt,.3,.7),200,'#fff')"),
   ("En el juego eres un soldado gigante contra *miles* de alienígenas a la vez.", "(lt)=>P.suelo(PALETA.suelo)+P.mech(540,1500,1.2,'#3a6fd8','#ffb347',lt*4)+P.particulas(lt%1.6,30,540,1000,'#ffb347',700)"),
   ("Lo hizo *Saber Interactive*, y salió en *2024*.", "(lt)=>P.estrellas(60)+P.suelo(PALETA.suelo)+P.texto('2024',320,760,sg(lt,.3,.7),220,'#fff')")],
  "Acción brutal en tercera persona en el universo de Warhammer 40.000, contra hordas enormes de alienígenas."),
 juego("ck3", "magic", "Crusader Kings III", "CRUSADER<br>KINGS III", 7.66, 49.99, "Yuplay", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Crusader Kings III* no juegas con un país, sino con una *familia*?", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.persona(260+i*280,1500,.8,'feliz','#f0c39a',['#8a1f0a','#3a5ad8','#2fb36e'][i],'#3a2a1f',i%2)).join('')+P.corona(420,700,.8)"),
   ("Cuando tu personaje *muere*, sigues jugando con su *heredero*.", "(lt)=>P.suelo(PALETA.suelo)+P.corona(420,700+eo(sg(lt,.3,1.4))*200,.8)+P.persona(540,1500,1,'feliz','#f0c39a','#8a1f0a','#3a2a1f',1)"),
   ("Puedes empezar en el año *867* o en el *1066*.", "(lt)=>P.suelo(PALETA.suelo)+P.mapa(160,620,760,520,sg(lt,.1,.6))+P.texto('867',180,1250,sg(lt,.6,1),160,'#fff')+P.texto('1066',580,1250,sg(lt,1.2,1.6),160,PALETA.acento)"),
   ("Lo hizo *Paradox*, un estudio de *Suecia*, y salió en *2020*.", "(lt)=>P.suelo(PALETA.suelo)+P.castillo(280,1500,1,'#6b6f80','#f2c94c')+P.texto('2020',360,640,sg(lt,.3,.7),180,'#fff')")],
  "Estrategia medieval en la que guías a tu dinastía generación tras generación: bodas, intrigas y guerras."),
 juego("hoi4", "terror", "Hearts of Iron IV", "HEARTS OF<br>IRON IV", 11.99, 49.99, "Loaded", "PC", "CLAVE STEAM",
  [("¿Sabías que en *Hearts of Iron IV* puedes llevar a *cualquier país* del mundo?", "(lt)=>P.suelo(PALETA.suelo)+P.mapa(160,620,760,520,sg(lt,.1,.6))+[0,1,2,3,4].map(i=>P.bandera(220+i*150,1300,.5,lt+i)).join('')"),
   ("La partida empieza en *1936* y llega hasta la *Segunda Guerra Mundial*.", "(lt)=>P.suelo(PALETA.suelo)+P.calendario(330,640,'ENE','1936',sg(lt,.1,.5),0)"),
   ("Y puedes cambiar la historia: ganar donde se perdió, o al revés.", "(lt)=>P.suelo(PALETA.suelo)+P.mapa(160,620,760,520,1)+P.flash(lt,.6,'#e94a4a')"),
   ("Es de *Paradox*, el mismo estudio de *Crusader Kings*, y salió en *2016*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2016',320,760,sg(lt,.3,.7),220,PALETA.acento)")],
  "Gran estrategia en la Segunda Guerra Mundial: lleva cualquier país del mundo y cambia la historia."),
 juego("fm27", "verde", "Football Manager 2027", "FOOTBALL<br>MANAGER 2027", 26.85, 26.85, "CJS CD Keys", "PC", "CLAVE STEAM",
  [("¿Sabías que hay clubes de fútbol *de verdad* que han usado la base de datos de *Football Manager*?", "(lt)=>P.suelo('#2f7a4a')+P.balon(540,1000+Math.abs(Math.sin(lt*4))*-200,90,lt*200)"),
   ("En *2008*, el *Everton* llegó a un acuerdo para usarla para buscar *fichajes*.", "(lt)=>P.suelo('#2f7a4a')+P.texto('2008',320,700,sg(lt,.3,.7),220,'#fff')+P.lupa(540,1000,1.2,-30+Math.sin(lt*2)*10)"),
   ("Todo empezó con *Championship Manager*, en *1992*.", "(lt)=>P.suelo('#2f7a4a')+P.texto('1992',320,760,sg(lt,.3,.7),220,PALETA.acento)"),
   ("Lo hace *Sports Interactive*, y aquí eres el *entrenador*: fichajes, tácticas y todo.", "(lt)=>P.suelo('#2f7a4a')+P.persona(540,1500,1.1,'feliz','#f0c39a','#14121c','#3a2a1f',0)+P.chip('4-3-3',320,700,sg(lt,.6,1),PALETA.acento,'#0a1a12',90)")],
  "Sé el entrenador de tu equipo: fichajes, tácticas, cantera y cada detalle del club."),
 juego("deathstranding2", "espacio", "DEATH STRANDING 2: ON THE BEACH", "DEATH STRANDING 2<br>ON THE BEACH", 16.99, 79.99, "eBay", "PS5", "SEGUNDA MANO",
  [("¿Sabías que *Death Stranding 2* es de *Hideo Kojima*, el creador de *Metal Gear*?", "(lt)=>P.estrellas(100)+P.montana(300,1500,700,700,'#2a3a5a')+P.suelo('#1a2238')"),
   ("En el juego viajas por *México* y por *Australia*, llevando paquetes de un lado a otro.", "(lt)=>P.estrellas(80)+P.mapa(160,620,760,520,sg(lt,.1,.6))+P.mochila(540,1450,4+Math.floor(lt),Math.sin(lt*3))"),
   ("El protagonista es el actor *Norman Reedus*.", "(lt)=>P.estrellas(60)+P.suelo('#1a2238')+P.mochila(540,1500,6,Math.sin(lt*2))"),
   ("Salió en *PS5* en *junio de 2025*.", "(lt)=>P.estrellas(80)+P.calendario(330,640,'JUN','2025',sg(lt,.1,.5),0)")],
  "La nueva odisea de Hideo Kojima: Sam viaja por México y Australia para volver a conectar el mundo."),
 juego("arcraiders", "fuego", "ARC Raiders", "ARC<br>RAIDERS", 15.16, 39.99, "CJS CD Keys", "PC", "CLAVE STEAM",
  [("¿Sabías que *ARC Raiders* lo hizo un estudio fundado por gente de *DICE*, los de *Battlefield*?", "(lt)=>P.colinas('#3a2a1f',1250)+P.suelo('#2a1a10')+P.mech(760,1500,1,'#8a8f9e','#ff3a4a',lt*3)"),
   ("El estudio se llama *Embark* y es de *Suecia*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('EMBARK',260,760,sg(lt,.3,.7),150,PALETA.acento)"),
   ("Sales a la superficie, buscas *botín* y vuelves… si las *máquinas* no te pillan antes.", "(lt)=>P.colinas('#3a2a1f',1250)+P.suelo('#2a1a10')+P.mech(300+lt*60,1500,1.2,'#8a8f9e','#ff3a4a',lt*4)+P.persona(900,1500,.7,'sorpresa','#f0c39a','#3a5ad8','#3a2a1f',1)"),
   ("Salió en *octubre de 2025*.", "(lt)=>P.suelo(PALETA.suelo)+P.calendario(330,640,'OCT','2025',sg(lt,.1,.5),0)")],
  "Un shooter de extracción contra máquinas gigantes: sal, consigue botín y vuelve vivo."),
 juego("detectivepikachu", "pokemon", "Detective Pikachu: El regreso", "DETECTIVE PIKACHU<br>EL REGRESO", 19.95, 49.99, "Todo Consolas", "Switch", "IMPORTACIÓN",
  [("¿Sabías que en *Detective Pikachu* hay un Pikachu que *habla*… y le encanta el *café*?", "(lt)=>P.suelo(PALETA.suelo)+`<div style=\"position:absolute;left:400px;top:820px;width:280px;height:300px;border-radius:0 0 60px 60px;background:#fff;border:14px solid #e9e4da\"></div><div style=\"position:absolute;left:660px;top:880px;width:110px;height:150px;border-radius:0 60px 60px 0;border:18px solid #e9e4da;border-left:none\"></div>`+[0,1,2].map(i=>`<div style=\"position:absolute;left:${470+i*60}px;top:${740-((lt*80+i*40)%140)}px;width:18px;height:60px;border-radius:9px;background:rgba(255,255,255,.4)\"></div>`).join('')"),
   ("Solo su compañero, *Tim*, entiende lo que dice.", "(lt)=>P.suelo(PALETA.suelo)+P.persona(330,1500,1,'sorpresa','#f0c39a','#3a7bd5','#3a2a1f',1)+P.bocadillo('¿…?',540,760,sg(lt,.4,.8))"),
   ("En *2019* tuvo película, y la voz de Pikachu la ponía *Ryan Reynolds*.", "(lt)=>P.estrellas(60)+P.texto('2019',320,760,sg(lt,.3,.7),220,'#fff')"),
   ("*El regreso* salió en *2023*, y aquí resuelves casos buscando *pistas*.", "(lt)=>P.suelo(PALETA.suelo)+P.lupa(540,900,1.4,-30+Math.sin(lt*2)*10)+P.texto('2023',360,1250,sg(lt,.8,1.2),160,PALETA.acento)")],
  "Una aventura de detectives con un Pikachu que habla: resuelve casos con Tim buscando pistas por Ryme City."),
]

for _v in VIDEOS:
    if _v["slug"] == "deathstranding2":
        _v["J"]["frasePrecio"] = "Hoy lo tienes de *segunda mano* a *16,99* euros en *eBay*, para PS5."
        _v["J"]["fraseDescuento"] = "Nuevo costaba *79,99*: es un *79* por ciento menos."

# =====================================================================================
#                          escribir proyectos y descripciones
# =====================================================================================
PLAT_TXT = {"PC": "PC", "PS5": "PS5", "Xbox Series": "Xbox Series", "Switch": "Nintendo Switch"}
HASH_PLAT = {"PC": "#pcgaming", "PS5": "#ps5", "Xbox Series": "#xbox", "Switch": "#nintendoswitch"}

def html(v):
    J = {k: x for k, x in v["J"].items() if x is not None}
    esc = ",\n".join("{f:%s, p:%s}" % (json.dumps(f, ensure_ascii=False), p) for f, p in v["escenas"])
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{v['slug']}</title></head><body>
<script src="kit.js"></script>
<script src="historia.js"></script>
<script src="piezas2.js"></script>
<script>
const PALETA={json.dumps(PAL[v['pal']], ensure_ascii=False)};
const JUEGO={json.dumps(J, ensure_ascii=False)};
const ESC0=0;
const ESCENAS=[
{esc}
];
montar(); iniciar();
</script></body></html>
"""

def descripcion(v):
    J = v["J"]; t = J["titulo"]; pr = eur(J["precio"]) + " €"
    if v["marca"] == "juegos":
        if J.get("clave") == "SEGUNDA MANO": linea = f"🔥 CHOLLO DE HOY: {t} para {PLAT_TXT[J['plat']]} de segunda mano a solo {pr} en {J['tiendaNombre']}. 🎮"
        else: linea = f"🔥 CHOLLO DE HOY: {t} para {PLAT_TXT[J['plat']]} a solo {pr} en {J['tiendaNombre']}. 🎮"
        return "\n\n".join([t, linea, v["desc"], "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
            "💸 ¿Quieres saber dónde está más barato cualquier juego? Compáralos en Pillao, el mejor comparador de precios de videojuegos.",
            "📲 Y en mi Telegram te aviso de las ofertas en cuanto salen, para que no se te escape ninguna.", "Los dos enlaces están en mi bio 👆",
            "¿Lo tienes ya o te lo vas a pillar? Cuéntamelo en los comentarios 👇\n#chollo #ofertas #videojuegos " + HASH_PLAT[J["plat"]] + " #gaming #juegosbaratos #chollosgaming #gamer #fyp #parati"])
    if v["marca"] == "bloques":
        return "\n\n".join([t, f"🧱 CHOLLO LEGO DE HOY: {t} (set {J['platCorta'].split(' ')[1]}) a solo {pr} en {J['tiendaNombre']}.", v["desc"],
            "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
            "💸 ¿Quieres saber dónde está más barato cualquier set de LEGO? Compáralos en Pillao Bloques, el comparador de precios de LEGO.",
            "📲 Y en mi Telegram te aviso de las ofertas en cuanto salen, para que no se te escape ninguna.", "Los dos enlaces están en mi bio 👆",
            "¿Lo tienes ya o te lo vas a pillar? Cuéntamelo en los comentarios 👇\n#lego #legochollos #chollo #ofertas #afol #legocollector #juguetes #legoespaña #fyp #parati"])
    return "\n\n".join([t, f"🃏 CHOLLO DE CARTAS DE HOY: {t} a solo {pr} en {J['tiendaNombre']}.", v["desc"],
        "⏳ La oferta puede acabarse pronto, así que no lo dejes pasar.",
        "💸 ¿Quieres saber dónde están más baratos los sobres y las cajas? Compáralos en Pillao Cartas, el comparador de precios de cartas coleccionables.",
        "📲 Sígueme para no perderte ningún chollo de cartas.", "El enlace está en mi bio 👆",
        "¿Lo tienes ya o te lo vas a pillar? Cuéntamelo en los comentarios 👇\n#cartaspokemon #pokemontcg #tcg #chollo #ofertas #coleccionables #cartas #sobres #fyp #parati"])

if __name__ == "__main__":
    import sys
    solo = sys.argv[1:]
    DIAS = ["Lunes 30/11", "Martes 1/12", "Miércoles 2/12", "Jueves 3/12", "Viernes 4/12", "Sábado 5/12", "Domingo 6/12"]
    por = {m: [v for v in VIDEOS if v["marca"] == m] for m in ("juegos", "bloques", "cartas")}
    assert all(len(x) == 21 for x in por.values()), {m: len(x) for m, x in por.items()}
    md = ["# Vídeos de la semana (30/11 – 6/12)\n"]
    for m, nombre in (("juegos", "Pillao Juegos"), ("bloques", "Pillao Bloques"), ("cartas", "Pillao Cartas")):
        md.append(f"\n## {nombre}\n")
        for i, v in enumerate(por[m]):
            if i % 3 == 0: md.append(f"\n### {DIAS[i // 3]}\n")
            md.append(f"\n**{i % 3 + 1}. {v['slug']}.mp4**\n\n```\n{descripcion(v)}\n```\n")
    for v in VIDEOS:
        if solo and v["slug"] not in solo: continue
        d = os.path.join(RAIZ, v["slug"]); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(html(v))
        open(os.path.join(d, "render.sh"), "w").write(f"#!/bin/bash\nset -eu\nbash ../_comun/grabar2.sh {v['slug']}\n")
    open(os.path.join(RAIZ, "semana.json"), "w").write(json.dumps([v["slug"] for v in VIDEOS]))
    open(os.environ.get("MD", "/tmp/claude-0/-home-claude/bdb65a1f-0f27-5505-a1c1-a6c3aef43f1f/scratchpad/descripciones-semana.md"), "w").write("".join(md))
    print(len(VIDEOS), "vídeos")
