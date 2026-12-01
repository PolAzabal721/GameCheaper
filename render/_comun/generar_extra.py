#!/usr/bin/env python3
"""Vídeos sueltos (uno por enlace) con el mismo formato que generar_semana.py.
Uso: REPOS=<carpeta con pillaoLegos y pillaoCartas> python3 render/_comun/generar_extra.py"""
import json, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "generar_semana.py")).read()
_lin = _src.split("\n")
_a = next(i for i, l in enumerate(_lin) if l.startswith("B, C = "))
_b = next(i for i, l in enumerate(_lin) if l.startswith("PLAT_TXT"))
_c = next(i for i, l in enumerate(_lin) if l.startswith("if __name__"))
exec("\n".join(_lin[:_a + 2]) + "\n" + "\n".join(_lin[_b:_c]))

TIENDA.update({"toysrus": 'Toys"R"Us', "game": "GAME", "miravia": "Miravia", "cardzone": "Cardzone", "elcorteingles": "El Corte Inglés"})
def mejor_fiable(p, pvp=None):
    # eBay a menos del 55 % del precio oficial suele ser imitación o sin caja: se salta
    o = sorted([x for x in p["ofertas"] if x.get("stock") and not (x["tienda"] == "ebay" and pvp and x["total"] < pvp * .55)], key=lambda x: x["total"])
    return o[0]

def bloques2(slug, pal, setnum, titulo, tituloCaja, escenas, desc):
    pvp = SETS[setnum]["pvp"]["DE"]; o = mejor_fiable(LEGOS[setnum], pvp)
    v = bloques(slug, pal, setnum, titulo, tituloCaja, "", 0, 0, "", "", escenas, f"https://images.brickset.com/sets/images/{setnum}-1.jpg", desc)
    precio = o["total"]; dto = round((1 - precio / pvp) * 100) if pvp > precio else 0
    v["J"].update(precio=precio, tiendaNombre=TIENDA[o["tienda"]], frasePrecio=frase_precio(o), pvp=pvp if dto >= 10 else precio,
                  fraseDescuento=f"Su precio oficial es *{eur(pvp)}* euros: es un *{dto}* por ciento menos." if dto >= 10 else None,
                  foto=f"https://images.brickset.com/sets/images/{setnum}-1.jpg")
    v["escenas"][-1] = ("Y aquí lo tienes, listo para montar.", foto_escena("bloques"))
    return v

def cartas2(slug, pal, pid, titulo, tituloCaja, escenas, desc, art="lo"):
    p = CARTAS[pid]; o = mejor_fiable(p)
    J = dict(titulo=titulo, tituloCaja=tituloCaja, tiendaNombre=TIENDA[o["tienda"]], precio=o["total"], pvp=o["total"], plat="CARTAS",
             platCorta=tituloCaja.replace("<br>", " ").upper(), foto=p["img"], web="pillaocartas", telegram="", frasePrecio=frase_precio(o, art),
             fraseCierre="Compara todas las tiendas en *pillaocartas.com* y pilla el más barato.")
    return dict(slug=slug, marca="cartas", pal=pal, J=J, escenas=escenas + [("Y así se ve por fuera, recién salido de fábrica.", foto_escena("cartas"))], desc=desc)

PK = "Pokémon|"
VIDEOS = [
 bloques2("bloques-42206-rb20", "starwars", "42206", "Red Bull Racing RB20 de F1", "RED BULL<br>RB20 F1",
  [("¿Sabías que con el *RB20* *Max Verstappen* ganó su *cuarto* Mundial seguido?", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.coche(300,1480,1.3,'#1e2a5a')+P.copa(380,560,.9)+P.cifra(lt,4,0,900,'','º',200,'#ffd36a')"),
   ("Fue en *2024*, y este LEGO Technic lo reproduce a escala *1:8*: mide *63* centímetros.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('1:8',340,640,sg(lt,.2,.6),220,'#9fd3ff')+P.cifra(lt,63,0,1050,'',' CM',200,'#fff')"),
   ("Quitas la tapa y ves el motor *V6* con los *pistones* moviéndose.", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.ladrillo(260+i*200,900+Math.sin(lt*10+i*2)*60,2,'#c9cfe0',1.6)).join('')+[0,1,2].map(i=>P.ladrillo(260+i*200,1150-Math.sin(lt*10+i*2)*60,2,'#e3352b',1.6)).join('')+P.chip('V6',420,600,sg(lt,.2,.6),'#ffd36a','#05060f',100)"),
   ("Y el alerón trasero se abre, como el *DRS* para adelantar.", "(lt)=>P.carretera(lt*8)+P.velocidad(lt)+P.coche(260,1480,1.3,'#1e2a5a')+P.chip('DRS',600,700,sg(lt,.3,.7),'#2fa84f','#fff',90)"),
   ("Son *1.639* piezas, y la decoración va *impresa*: no lleva pegatinas.", "(lt)=>P.suelo(PALETA.suelo)+P.torre(380,1500,lt,9,['#1e2a5a','#e3352b','#ffd36a','#1e2a5a'],1.3,5)+P.cifra(lt,1639,0,560,'','',170,'#fff')")],
  "El Red Bull RB20 de Verstappen en LEGO Technic a escala 1:8: 1.639 piezas, motor V6 con pistones y DRS."),
 bloques2("bloques-42214-revuelto", "motor", "42214", "Lamborghini Revuelto", "LAMBORGHINI<br>REVUELTO",
  [("¿Sabías que este *Lamborghini* de LEGO lo puedes *conducir* con el móvil?", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.coche(160+lt*80,1480,1.3,'#7fd36a')+P.chip('📱',760,620,sg(lt,.4,.8),'#fff','#111',120)"),
   ("Con la app *Control+* lo giras, enciendes las *luces* y ves los datos como en un salpicadero.", "(lt)=>P.suelo(PALETA.suelo)+P.coche(300,1450,1.3,'#7fd36a','',true)+P.reloj(780,700,lt,130)"),
   ("Trae su propia *batería*, que se carga por *USB-C*.", "(lt)=>P.suelo(PALETA.suelo)+P.ladrillo(360,820,4,'#2b2b38',2)+P.rayo(520,760,1.2,'#ffd36a',.6+Math.sin(lt*6)*.4)+P.chip('USB-C',380,1150,sg(lt,.4,.8),PALETA.acento,'#0e0e14',70)"),
   ("Tiene *1.135* piezas y mide *40* centímetros de largo.", "(lt)=>P.suelo(PALETA.suelo)+P.cifra(lt,1135,0,600,'','',190,'#fff')+P.cifra(lt,40,0,1000,'',' CM',170,PALETA.acento,.8,1.8)"),
   ("Y los faros brillan en la *oscuridad*.", "(lt)=>P.estrellas(60)+P.suelo('#0e0e14')+P.coche(300,1450,1.3,'#1d1d26','',true)+P.destello(380,1360,lt,1.4,'#e8ffb0')")],
  "El Lamborghini Revuelto de LEGO Technic que se conduce con el móvil: 1.135 piezas, batería USB-C y faros que brillan."),
 bloques2("bloques-42224-rexy", "verde", "42224", "Porsche 911 GT3 R «Rexy» AO Racing", "PORSCHE 911<br>GT3 R REXY",
  [("¿Sabías que hay un Porsche de carreras decorado como un *dinosaurio*?", "(lt)=>P.colinas('#1f4a2f',1250)+P.suelo(PALETA.suelo)+P.dino(560,1450,1.1,'#4f8a3c',Math.sin(lt*5)>0?1:0)+P.texto('?',220,640,sg(lt,.4,.8),220,PALETA.acento)"),
   ("Se llama *Rexy*, por el *T. rex*, y es uno de los coches favoritos de los fans de las carreras de *resistencia*.", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.coche(200+lt*60,1480,1.3,'#4f8a3c')+P.chip('REXY 🦖',380,640,sg(lt,.3,.7),PALETA.acento,'#0a1a12',80)"),
   ("Este LEGO Technic lleva un motor *bóxer* de *6* cilindros, *suspensión* en las 4 ruedas y *diferencial*.", "(lt)=>P.suelo(PALETA.suelo)+[0,1,2].map(i=>P.ladrillo(180+i*120,900+Math.sin(lt*10+i)*40,2,'#c9cfe0',1.3)).join('')+[0,1,2].map(i=>P.ladrillo(600+i*120,900-Math.sin(lt*10+i)*40,2,'#c9cfe0',1.3)).join('')+P.cifra(lt,6,0,1200,'',' CILINDROS',150,'#fff')"),
   ("Se abren las *puertas* y el *maletero*, y tiene los *gatos neumáticos* que levantan el coche en boxes.", "(lt)=>P.suelo(PALETA.suelo)+P.coche(300,1450-eo(sg(lt,.6,1.4))*80,1.3,'#4f8a3c')+P.chip('BOXES',380,640,sg(lt,.2,.6),'#fff','#0a1a12',80)"),
   ("Tiene *1.313* piezas y salió en *2026*.", "(lt)=>P.suelo(PALETA.suelo)+P.torre(380,1500,lt,8,['#4f8a3c','#b8ff6a','#14301f','#ffffff'],1.3,5)+P.cifra(lt,1313,0,560,'','',180,'#fff')")],
  "El Porsche 911 GT3 R «Rexy» de AO Racing en LEGO Technic: 1.313 piezas, motor bóxer de 6 cilindros y gatos neumáticos."),
 bloques2("bloques-43023-norris", "motor", "43023", "Casco de Lando Norris (McLaren F1)", "CASCO DE<br>LANDO NORRIS",
  [("¿Sabías que *Lando Norris* ganó el Mundial de *Fórmula 1* por solo *2 puntos*?", "(lt)=>P.carretera(lt*6)+P.velocidad(lt)+P.coche(300,1480,1.3,'#ff8000')+P.cifra(lt,2,0,700,'',' PUNTOS',180,'#fff')"),
   ("Fue en *2025*, en la última carrera, en *Abu Dabi*, contra *Max Verstappen*.", "(lt)=>P.suelo(PALETA.suelo)+P.texto('2025',300,640,sg(lt,.2,.6),220,PALETA.acento)+P.copa(380,950,.9)"),
   ("Fue su *primer* título, y todas sus temporadas en la F1 las ha corrido con *McLaren*.", "(lt)=>P.carretera(lt*5)+P.velocidad(lt)+P.coche(200+lt*60,1480,1.3,'#ff8000')+P.bandera(620,560,1,lt)"),
   ("Este casco de la colección *Editions* tiene *793* piezas.", "(lt)=>P.suelo(PALETA.suelo)+P.casco(310,620,1,'#ff8000','#1f2a44',sg(lt,.1,.6))+P.cifra(lt,793,0,1140,'','',200,'#fff')")],
  "El casco de Lando Norris, campeón de F1 en 2025 con McLaren, hecho con 793 piezas de la colección LEGO Editions."),
 cartas2("cartas-sobre-mega-brave-jp", "hielo", PK+"Sobre|m1l mega brave booster (japones)|JP", "Sobre Mega Brave (japonés)", "SOBRE<br>MEGA BRAVE",
  [("¿Sabías que *Mega Brave* fue la colección que *trajo de vuelta* las Megaevoluciones a las cartas?", f"(lt)=>{FC}+P.orbe(540,980,100+eo(sg(lt,.4,1.6))*160,'#3a7bd5',lt)+P.flash(lt,1.6,'#d6e6ff')"),
   ("Salió en *Japón* el *1 de agosto* de *2025*.", f"(lt)=>{FC}+P.calendario(330,620,'AGO','2025',sg(lt,.1,.5),0)"),
   ("Su estrella es *Mega Lucario ex*, y sale en *4* rarezas distintas.", f"(lt)=>{FC}+[0,1,2,3].map(i=>P.carta(120+i*220,820,.7,['#3a7bd5','#7fd3ff','#f2c94c','#e9eef7'][i],lt+i*.4,(i-1.5)*5,'M')).join('')+P.cifra(lt,4,0,1350,'','',200,PALETA.acento)"),
   ("Los sobres japoneses traen *5* cartas, y en Japón cuestan *180* yenes.", f"(lt)=>{FC}+P.sobre(320,700,1.3,'#1c3a68','#3a7bd5',sg(lt,.3,1.2))+P.cifra(lt,5,0,1300,'',' CARTAS',170,'#fff',1,1.8)")],
  "Un sobre japonés de Mega Brave (M1L), la colección de Mega Lucario ex, con 5 cartas."),
 cartas2("cartas-sobre-abyss-eye-jp", "noche", PK+"Sobre|abyss eye pack booster (japonés)|JP", "Sobre Abyss Eye (japonés)", "SOBRE<br>ABYSS EYE",
  [("¿Sabías que *Abyss Eye* tiene como estrella a *Mega Darkrai ex*?", "(lt)=>P.estrellas(100)+P.luna(760,560)+P.orbe(540,1000,140+Math.sin(lt*3)*20,'#3a2f5a',lt)+P.destellos(lt,6,'#7fd3ff')"),
   ("Es la *primera vez* que Mega Darkrai sale en el juego de cartas.", "(lt)=>P.estrellas(100)+P.carta(380,760,1.1,'#3a2f5a',lt,-5,'M')+P.flash(lt,.3,'#d6c6ff')"),
   ("Salió en Japón el *22 de mayo* de *2026*, una noche de *luna nueva*.", "(lt)=>P.estrellas(120)+P.calendario(330,620,'MAY','2026',sg(lt,.1,.5),0)"),
   ("Es la *quinta* colección de *Megaevolución*, y cada sobre trae *5* cartas.", f"(lt)=>{FC}+P.sobre(320,700,1.3,'#141a3a','#7a3ad6',sg(lt,.3,1.2))+P.cifra(lt,5,0,1300,'',' CARTAS',170,'#fff',1,1.8)")],
  "Un sobre japonés de Abyss Eye, la colección de Mega Darkrai ex, con 5 cartas."),
 cartas2("cartas-sobre-dominio-delta-miravia", "cartas", PK+"Sobre|dominio delta - originales|?", "Sobre Dominio Delta", "SOBRE<br>DOMINIO DELTA",
  [("¿Sabías que *Dominio Delta* es la *sexta* expansión de *Megaevolución*?", f"(lt)=>{FC}+P.cifra(lt,6,0,700,'','ª',340,PALETA.acento)"),
   ("Su gran protagonista es *Mega-Rayquaza ex*, el dragón que vive en el *cielo*.", "(lt)=>P.estrellas(100)+P.orbe(540,900,200,'#2fb36e',lt)+P.rayo(300,700,1,'#ffe14a',.6+Math.sin(lt*5)*.4)+P.carta(380,1100,.9,'#2fb36e',lt,-6,'ex')"),
   ("La colección trae *141* cartas, y *38* de ellas son *secretas*.", f"(lt)=>{FC}+P.abanico(540,1150,lt,7)+P.cifra(lt,141,0,560,'','',200,'#fff')"),
   ("Y en cualquier sobre te puede salir una carta *rara*.", f"(lt)=>{FC}+P.sobre(320,700,1.3,'#2b4dbf','#7a3ad6',sg(lt,.3,1.2))+P.carta(560,1100,.7,'#f2c94c',lt,6,'★')")],
  "Un sobre de Dominio Delta, la sexta expansión de Megaevolución, con Mega-Rayquaza ex."),
]

if __name__ == "__main__":
    md = ["# Vídeos sueltos\n"]
    for v in VIDEOS:
        d = os.path.join(RAIZ, v["slug"]); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(html(v))
        open(os.path.join(d, "render.sh"), "w").write(f"#!/bin/bash\nset -eu\nbash ../_comun/grabar2.sh {v['slug']}\n")
        md.append(f"\n**{v['slug']}.mp4** — {v['J']['tiendaNombre']} {eur(v['J']['precio'])} €\n\n```\n{descripcion(v)}\n```\n")
    open(os.environ.get("MD", "/tmp/descripciones-extra.md"), "w").write("".join(md))
    for v in VIDEOS: print(v["slug"], v["J"]["tiendaNombre"], v["J"]["precio"])
