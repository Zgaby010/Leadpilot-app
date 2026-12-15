# Generátor blogu Mud & Mountains: z POSTS vyrobí stránky článkov a zoznam (index.html).
# Nový článok = pridať položku do POSTS a spustiť: python3 tools/mm-blog.py
import html, os
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mudandmountains', 'blog')

LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#c07a3e"/><path d="M5 29 L15 15 L20 22 L25 14 L35 29 Z" fill="#16120d"/><path d="M23 17 L25 14 L27 17 Z" fill="#f3ebdd"/></svg>'

def page(title, desc, body, canonical_img=None):
    return f'''<!DOCTYPE html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)} – Mud &amp; Mountains</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#16120d">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
{f'<meta property="og:image" content="../img/{canonical_img}">' if canonical_img else ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="blog.css">
</head>
<body>
<header class="top"><div class="wrap">
  <a class="logo" href="../">{LOGO} Mud &amp; Mountains</a>
  <nav><a href="./">Z cesty</a><a class="cta" href="../#prihlaska">Chcem ísť</a></nav>
</div></header>
{body}
<footer><div class="wrap">Mud &amp; Mountains · off-road výjazdy na štvorkolkách · Karpaty, východné Slovensko · <a href="tel:+421915801717">+421 915 801 717</a> · <a href="../../sukromie.html?w=mm">Ochrana osobných údajov</a></div></footer>
</body>
</html>
'''

END = '''<div class="end">
  <h2>Ideš s nami?</h2>
  <p>Pilotný víkend v Karpatoch chystáme na jar 2027. Zapíš sa a termín ti pošleme medzi prvými.</p>
  <a class="btn" href="../#prihlaska">Zapísať sa</a>
</div>'''

POSTS = [
  {
    'slug': 'kde-jazdit-legalne',
    'title': 'Kde sa dá na štvorkolke legálne jazdiť na Slovensku',
    'kicker': 'Pravidlá',
    'date': 'december 2026',
    'img': 'vyhlad.jpg',
    'desc': 'Les, lúka, chránené územie či súkromný pozemok – kde smieš jazdiť na štvorkolke, kde nie a ako si vybaviť povolenie.',
    'body': '''
<p>Najčastejšia otázka, ktorú dostávame: „Kde si môžem na štvorke poriadne zajazdiť a nemať problém?“ Krátka odpoveď je, že tam, kde ti to dovolí vlastník pozemku a kde to nezakazuje ochrana prírody. Dlhšia odpoveď je nižšie.</p>

<div class="box warn"><p><b>Nie je to právna rada.</b> Článok je praktické zhrnutie pre jazdcov. Pred jazdou si vždy over konkrétne miesto u vlastníka alebo správcu pozemku a na okresnom úrade.</p></div>

<h2>1. Les nie je verejná cesta</h2>
<p>Na lesných pozemkoch zákon o lesoch zakazuje jazdiť a stáť motorovým vozidlom vrátane štvorkolky. Platí to aj pre lesné cesty, ktoré slúžia na hospodárenie v lese, nie na rekreačnú jazdu. Výnimku môže dať vlastník alebo správca lesa, napríklad písomným povolením na konkrétny deň a trasu.</p>

<h2>2. Chránené územia: tu sa nevyjednáva</h2>
<p>V územiach s druhým a vyšším stupňom ochrany, teda napríklad v chránenej krajinnej oblasti alebo v ochrannom pásme národného parku, je vjazd motorovým vozidlom a štvorkolkou mimo ciest zakázaný. V národných parkoch a rezerváciách sú pravidlá ešte prísnejšie.</p>
<p>Neoprávnená jazda štvorkolkou v lese alebo na poli v rozpore s týmito predpismi nie je len priestupok. Trestný zákon ju rieši ako trestný čin a polícia v takých prípadoch zaisťuje aj samotný stroj.</p>

<h2>3. Kde teda áno</h2>
<ul>
  <li><b>Súkromný pozemok s písomným súhlasom vlastníka</b> – a mimo chránených území. Najčistejšia cesta.</li>
  <li><b>Off-road a motokrosové areály</b> – vyhradené trate, kde sa platí vstupné a jazdí legálne.</li>
  <li><b>Organizované výjazdy</b> – organizátor vybaví povolenia od vlastníkov a správcov a vedie trasu mimo chránených území. Presne toto robíme my.</li>
  <li><b>Verejné cesty</b> – len so štvorkolkou, ktorá má evidenčné číslo a technický preukaz na cestnú premávku, a s platným vodičským oprávnením.</li>
</ul>

<h2>4. Ako si vybaviť povolenie</h2>
<ol>
  <li>Zisti, komu pozemok patrí. Pomôže katastrálna mapa (ZBGIS) a obecný úrad.</li>
  <li>Over, či pozemok neleží v chránenom území. Mapa chránených území je na stránke Štátnej ochrany prírody.</li>
  <li>Napíš vlastníkovi alebo správcovi lesa: kto, kedy, koľko strojov, akou trasou a že po sebe všetko upracete.</li>
  <li>Povolenie maj pri sebe písomne, aj keď je to len e-mail v mobile.</li>
</ol>

<div class="box"><p><b>Ako to robíme na výjazdoch:</b> trasy vedieme len tam, kde máme súhlas vlastníkov, a vyhýbame sa chráneným územiam. Ty sa staráš o jazdu, my o papiere.</p></div>
'''
  },
  {
    'slug': 'co-si-zbalit',
    'title': 'Čo si zbaliť na off-road víkend na štvorkolke',
    'kicker': 'Príprava',
    'date': 'december 2026',
    'img': 'stroje.jpg',
    'desc': 'Praktický zoznam: výbava na seba, na stroj, do batohu a na noc pri ohni. Aby si na nič nezabudol.',
    'body': '''
<p>Víkend v teréne je super, kým ti nepríde zima, nepraskne remienok na prilbe alebo nezistíš, že nabíjačka ostala doma. Tu je zoznam, ktorý sami používame. Odfajkni si ho večer pred odchodom.</p>

<h2>Na teba</h2>
<ul class="check">
  <li>Prilba (ideálne enduro/cross) a okuliare alebo štít</li>
  <li>Rukavice – jedny na jazdu a jedny náhradné suché</li>
  <li>Nepremokavá bunda a nohavice, alebo kombinéza</li>
  <li>Pevná vysoká obuv (moto čižmy alebo pracovná obuv s tvrdou špičkou)</li>
  <li>Chrániče kolien a chrbta, ak ich máš</li>
  <li>Termo vrstva a niečo teplé na večer – v Karpatoch býva v noci chladno aj v lete</li>
</ul>

<h2>Na stroj</h2>
<ul class="check">
  <li>Plná nádrž a kanister navyše (podľa trasy)</li>
  <li>Doklady k stroju a povinné zmluvné poistenie, ak ideš aj po ceste</li>
  <li>Základné náradie, sťahovacie pásky, lepiaca páska</li>
  <li>Sada na opravu pneumatík a kompresor</li>
  <li>Ťažné lano alebo popruh; navijak, ak ho máš</li>
  <li>Skontrolované brzdy, reťaz alebo kardan, svetlá</li>
</ul>

<h2>Do batohu</h2>
<ul class="check">
  <li>Voda (aspoň 1,5 litra) a niečo pod zub</li>
  <li>Malá lekárnička a čelovka</li>
  <li>Nabitý mobil a powerbanka, v nepremokavom obale</li>
  <li>Offline mapa stiahnutá dopredu – v horách často nie je signál</li>
  <li>Doklady, kartička poistenca a hotovosť</li>
</ul>

<h2>Na noc</h2>
<ul class="check">
  <li>Spacák do chladu a karimatka (ak spíme pod stanom)</li>
  <li>Suché oblečenie na prezlečenie</li>
  <li>Šľapky alebo ľahké topánky k ohňu</li>
  <li>Dobrá nálada – tú vraciame nepoškodenú</li>
</ul>

<div class="box"><p><b>Na našich výjazdoch</b> ti pred odchodom pošleme presný zoznam podľa trasy a počasia, aj s miestom stretnutia na mape.</p></div>
'''
  },
  {
    'slug': 'pilotny-vikend-karpaty',
    'title': 'Prečo začíname víkendom v Karpatoch',
    'kicker': 'Príbeh',
    'date': 'december 2026',
    'img': 'snina.jpg',
    'desc': 'Lesy pri Snine, oheň, partia a prvé kilometre Mud & Mountains. Čo chystáme na pilotný víkend 2027 a pre koho je.',
    'body': '''
<p>Pred Bosnou, Rumunskom a dlhými expedíciami chceme začať doma. Na východe Slovenska, v lesoch okolo Sniny, kde sme vyrastali a kde poznáme každý kopec.</p>

<h2>Prečo práve tu</h2>
<p>Karpaty na východe sú divoké, tiché a pre väčšinu ľudí stále neobjavené. Žiadne davy, veľa lesa, výhľady, pri ktorých zastavíš motor. A pre nás je to domáci terén – vieme, komu ktorý pozemok patrí, a vieme sa dohodnúť.</p>

<h2>Ako bude víkend vyzerať</h2>
<ul>
  <li><b>Sobota:</b> zraz, krátke zoznámenie so strojmi a bezpečnosťou, potom celý deň v teréne.</li>
  <li><b>Večer:</b> oheň, jedlo, prespanie v prírode.</li>
  <li><b>Nedeľa:</b> ranná jazda a spoločný záver.</li>
</ul>
<p>Presný program, trasu a cenu pošleme prihláseným, keď budú hotové. Cieľom je jar 2027.</p>

<h2>Pre koho to je</h2>
<p>Pre majiteľov štvoriek, ktorí sa nemajú kde poriadne vyjazdiť, aj pre tých, čo stroj nemajú a chcú to skúsiť ako spolujazdci alebo na požičanom stroji. Netreba byť pretekár – treba chcieť ísť von.</p>

<h2>Čo z toho bude ďalej</h2>
<p>Z víkendu natočíme video a fotky, aby sa ostatní mohli pozrieť, ako to vyzerá. Potom prídu dlhšie výjazdy, teambuildingy pre firmy a víkendy pre celé rodiny.</p>

<div class="box"><p><b>Jazdíme len tam, kde sa smie.</b> Trasy vedieme mimo chránených území a so súhlasom vlastníkov pozemkov.</p></div>
'''
  },
]

for p in POSTS:
    body = f'''<main class="wrap">
  <h1>{html.escape(p['title'])}</h1>
  <p class="meta">{p['kicker']} · {p['date']}</p>
  <div class="hero"><img src="../img/{p['img']}" alt="" loading="eager"></div>
  {p['body']}
  {END}
</main>'''
    open(os.path.join(HERE, p['slug'] + '.html'), 'w', encoding='utf-8').write(page(p['title'], p['desc'], body, p['img']))

cards = '\n'.join(f'''  <a class="post" href="{p['slug']}.html"><img src="../img/{p['img'].replace('.jpg', '-s.jpg')}" alt="" loading="lazy"><div><small>{p['kicker']}</small><h2>{html.escape(p['title'])}</h2><p>{html.escape(p['desc'])}</p></div></a>''' for p in POSTS)
idx = f'''<main class="wrap" style="max-width:900px">
  <h1>Z cesty</h1>
  <p class="meta">Príbehy z výjazdov, tipy na jazdu a všetko, čo by mal vedieť každý, kto chce ísť von na štvorkolke.</p>
  <div class="list">
{cards}
  </div>
</main>'''
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(page('Z cesty – blog', 'Príbehy z výjazdov a tipy pre jazdcov na štvorkolkách.', idx))
print('hotovo:', len(POSTS), 'článkov')
