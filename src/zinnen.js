// Wie zegt wat: elke figuur heeft enkel zinnen die passen bij waar hij staat en wat hij doet. De opnames zelf staan in volk.js; een zin die daar niet in staat, wordt nooit gekozen
export const WIE = {m: ['champM', 'champM2', 'champM3', 'champM4', 'champNM', 'kchaM', 'kchaM2', 'kchaM3', 'klinkM', 'gluhM2', 'worstM2', 'houtM2', 'wafelM2', 'kbalM', 'kbekM', 'kbroM', 'kworM', 'kworM2', 'ksnoM', 'markM', 'praatM', 'praatM2', 'warmM', 'santeM', 'koudM', 'fboomM', 'fijsM', 'fsleeM', 'selfM', 'tasM', 'gaanM', 'ijsM', 'ijsM2', 'papaM', 'treinM', 'treinM2', 'rijM', 'postM', 'blikM2', 'supM', 'supM2', 'oliM', 'radM', 'hoogM', 'durfM', 'sleeM', 'snelM', 'zweefM', 'bankM', 'bankM2', 'popM', 'waarM', 'knusM', 'houtM', 'blokM', 'gitM', 'gitM2', 'mokM', 'handM', 'rendM', 'aaiM', 'aaiM2', 'koekM', 'koekM2', 'deurM', 'reusM', 'haltM', 'dagM', 'pasM', 'filmM', 'zachtM', 'bankhM', 'bankhM2', 'pasM2', 'remM'], v: ['kchaV', 'kchaV2', 'neusV', 'klinkV', 'balV2', 'snoepV2', 'kbalV', 'kbekV', 'kbroV', 'kworV', 'ksnoV', 'khouV', 'markV', 'zienV', 'praatV', 'praatV2', 'deugdV', 'tasV', 'fijsV', 'fkindV', 'fpoortV', 'selfV', 'pakV', 'ijsV', 'mamaV', 'daarV', 'treinV', 'treinV2', 'rijV', 'rijV2', 'postV', 'eendV2', 'moedV', 'moedV2', 'oliV', 'oliV2', 'hoogV', 'radV', 'snelV', 'zweefV', 'spinV', 'spinV2', 'deelV', 'hapV', 'bankV', 'bankV2', 'puntV', 'vuurV', 'vuurV2', 'zangV', 'zangV2', 'sleeV', 'werkV', 'rendV', 'aaiV', 'aaiV2', 'haardV', 'koekV', 'koekV2', 'hoofdV', 'haltV', 'dagV', 'mikV', 'eenV', 'amaiV', 'mutsV'], k: ['rozeK', 'klinkK', 'kchaK', 'boomK', 'poseK', 'waarK', 'paardK', 'beurtK', 'raamK', 'tsjoeK', 'rijK', 'postK', 'postK2', 'mikK', 'mikK2', 'eendK', 'eendK2', 'wolkK', 'sleeK', 'snelK', 'vliegK', 'spinK', 'spinK2', 'bankK', 'neusK', 'reusK', 'radK', 'draaiK', 'vonkK', 'mokK', 'mokK2', 'ketelK', 'ketelK2', 'mijnK', 'laterK', 'maakK', 'aaiK', 'aaiK2', 'voerK', 'haardK', 'koekK', 'koekK2', 'hapK', 'hapK2', 'ringK', 'woontK', 'vooraK', 'dagK', 'raakK', 'gooiK', 'duwK', 'beurtK2', 'mutsK', 'elfK', 'zachtK', 'teenK', 'katK', 'knetK'], e: ['erbijE', 'vachtE', 'eetE', 'ladderE', 'hangE', 'opzijE', 'zwaarE', 'boordE', 'veegE', 'veegE2', 'bravoE', 'klapE', 'perrE', 'ladenE', 'rendE', 'smakE', 'spiegE', 'machiE', 'hamerE', 'hamerE2', 'verfE2', 'vulE', 'vulE2', 'sluitE', 'sluitE2', 'strikE', 'keurE', 'keurE2', 'geefE', 'breekE', 'zaagE', 'zaagE2', 'karE', 'hooiE', 'hooiE2', 'emmerE', 'emmerE2', 'flesE', 'flesE2', 'sokE', 'sokE2', 'kijkE', 'dansE', 'rondE', 'misE', 'buikE', 'hoedE', 'popE', 'voetE', 'nogE', 'breiE', 'breiE2', 'breiE3', 'wolE', 'panE', 'haardE', 'haardE2', 'staatE', 'spiegelE', 'vrijE', 'kijkniE', 'meetE', 'meetE2', 'naaiE', 'naaiE2', 'wortelE', 'konijE', 'knufE', 'knufE2', 'melkE', 'melkE2', 'hendE', 'lijmE', 'lijstE', 'lijstE2', 'vangE', 'bandE', 'bandkE', 'deegE', 'niesE', 'vormE', 'vormE2', 'ovenE', 'ovenE2', 'glazE']};
export const PAST = {
  'verkoop:kerstbal': ['kerstbal', 'balV2'], // verkoopster, markt, kraam Kerstballen: verkoopt kerstballen
  'verkoop:gluhwein': ['gluhwein', 'gluhM2'], // verkoper, markt, kraam Glühwein: schenkt glühwein
  'verkoop:wafelsM': ['wafelsM', 'wafelM2'], // verkoper, markt, kraam Wafels: bakt wafels
  'verkoop:braadworst': ['braadworst', 'worstM2'], // verkoper, markt, kraam Braadworst: bakt worsten
  'verkoop:zuurstok': ['zuurstok', 'snoepV2'], // verkoopster, markt, kraam Snoepgoed: verkoopt snoep
  'verkoop:handgemaakt': ['handgemaakt', 'houtM2'], // verkoper, markt, kraam Speelgoed: verkoopt houten speelgoed
  'verkoop:bar': ['champM', 'champM2', 'champM3', 'champM4', 'champNM'], // verkoper, markt, kraam Champagne: schenkt champagne en kinderchampagne. champNM enkel rond nieuwjaar
  'bar:komt': ['kchaV', 'kchaM2', 'kchaK', 'markM', 'markV'], // klanten, markt, champagnebar: komen aangewandeld
  'bar:bestelt': ['kchaV', 'kchaV2', 'kchaM2', 'kchaK'], // klanten, champagnebar, aan de toog: bestellen en kijken hoe er ingeschonken wordt
  'bar:bestelt:kind': ['kchaV', 'kchaV2', 'kchaM2', 'kchaM3', 'kchaK'], // hetzelfde, met een kind erbij
  'bar:drinkt': ['kchaV2', 'neusV', 'klinkV', 'kchaM', 'klinkM', 'rozeK', 'klinkK', 'kchaK'], // klanten, naast de champagnebar, met een glas in de hand: klinken en drinken
  'bar:gaat': ['markM', 'markV', 'gezien', 'boomK'], // klanten, champagnebar: brengen hun glas terug en wandelen verder
  'vijver:ijs': ['schaatsen', 'ijsV', 'ijsM', 'ijsM2', 'joehoe'], // schaatsers uit het dorp, op de vijver
  'vijver:rand': ['schaatsen', 'fijsV', 'fijsM', 'zienV', 'brr', 'gezien'], // toeschouwers, rond de vijver: kijken naar de schaatsers
  'vijver:loopt': ['zienV', 'gaanM', 'brr', 'gezien'], // op weg naar of van de vijver
  'koopt:bal': ['kbalV', 'kbalM', 'boom', 'markM'], // klant, markt, kraam Kerstballen: kiest een kerstbal
  'koopt:beker': ['kbekV', 'kbekM', 'markV', 'brr'], // klant, markt, kraam Glühwein: bestelt glühwein
  'koopt:brood': ['wafels', 'kbroV', 'kbroM', 'markM'], // klant, markt, kraam Wafels: bestelt een wafel
  'koopt:worst': ['kworV', 'kworM', 'kworM2', 'markV'], // klant, markt, kraam Braadworst: bestelt een braadworst
  'koopt:snoep': ['ksnoV', 'ksnoM', 'markV', 'markM'], // klant, markt, kraam Snoepgoed: kiest snoep
  'koopt:hout': ['khouV', 'vakwerkM', 'markV', 'markM'], // klant, markt, kraam Speelgoed: bekijkt houten speelgoed
  'praat': ['praatM', 'praatM2', 'praatV', 'markV'], // bezoekers, markt, bij de kramen: staan samen te praten
  'praat:foto': ['praatV2', 'praatV'], // bezoekster, markt, bij de kramen: toont een foto op haar gsm
  'drink': ['deugdV', 'tasV'], // bezoekster, markt, bij de kramen: drinkt iets warms
  'kind': ['gezien', 'boomK'], // kind, markt, rond de kerstboom: kijkt rond met een lampion of zuurstok
  'koud': ['brr', 'koudM'], // bezoeker, markt, bij de kramen: heeft koude handen
  'foto:boom': ['fboomM', 'markM'], // bezoeker, plein, voor de kerstboom: fotografeert de boom
  'foto:vijver': ['fijsM', 'fijsV', 'schaatsen', 'brr'], // bezoekers, aan de vijver: fotograferen de schaatsers
  'foto:slee': ['fsleeM', 'brr'], // bezoeker, bij de kerstslee: fotografeert de slee
  'foto': ['oma', 'fkindV'], // bezoekster, bij het podium en de kinderen: neemt een foto
  'poort': ['fpoortV', 'zienV'], // bezoekster, bij de dorpspoort: fotografeert de poort
  'poseert': ['joepie', 'poseK'], // kinderen, bij de draaimolen: poseren voor een foto
  'selfie': ['selfM', 'markM', 'selfV', 'boom'], // koppel, plein, bij de kerstboom: neemt een selfie
  'kuiert': ['markM', 'brr', 'boom', 'markV', 'gezien', 'boomK', 'kerstM', 'kerstV', 'nieuwM', 'nieuwV'], // wandelaars, markt, rond de kerstboom: kuieren langs de kramen
  'cadeaus': ['tasM', 'gaanM'], // wandelaar, markt en dorpsstraat: draagt cadeautassen
  'pakje': ['pakV', 'boom'], // wandelaarster, markt, rond de kerstboom: draagt een pakje
  'loopt': ['brr', 'gaanM', 'zienV', 'markV', 'gezien', 'waarK', 'kerstM', 'kerstV', 'nieuwM', 'nieuwV'], // wandelaars, dorpsstraten: wandelen door het dorp
  'loopt:vijver': ['schaatsen', 'zienV', 'brr', 'gaanM', 'gezien', 'waarK', 'kerstM', 'kerstV', 'nieuwM', 'nieuwV'], // wandelaars, bij de vijver: wandelen langs het ijs
  'schaats': ['schaatsen', 'ijsV', 'ijsM', 'ijsM2'], // schaatsers, op de vijver: schaatsen
  'rijdt': ['rondje', 'joehoe', 'paardK'], // kinderen, draaimolen: zitten op een paardje
  'ouder': ['vasthouden', 'papaM', 'mamaV', 'daarV'], // ouders, bij de draaimolen: kijken naar hun kind
  'wacht': ['straks', 'beurtK'], // kind, bij de draaimolen: wacht op zijn beurt
  'perron': ['treinV', 'treinV2', 'treinM', 'treinM2', 'raamK', 'tsjoeK'], // reizigers, station: wachten op het perron
  'rij': ['rijV', 'rijV2', 'rijM', 'brr', 'rijK', 'straks'], // gezinnen, in de rij bij het podium: wachten op de foto met de kerstman
  'post': ['postK', 'postK2', 'postV', 'zienV', 'postM', 'gaanM'], // gezinnen, bij de brievenbus: posten een brief
  'blikman': ['ballen', 'blikM2'], // kraamhouder, kermis, blikken gooien: geeft de ballen
  'gooier': ['mikK', 'mikK2'], // kinderen, kermis, blikken gooien: gooien naar de blikken
  'supporter': ['supM', 'supM2'], // bezoeker, kermis, blikken gooien: moedigt aan
  'eendvrouw': ['eend', 'eendV2'], // kraamhoudster, kermis, eendjes vissen: houdt het kraam open
  'visser': ['bijna', 'eendK', 'eendK2'], // kinderen, kermis, eendjes vissen: vissen eendjes op
  'eendmama': ['moedV', 'moedV2'], // mama, kermis, eendjes vissen: helpt haar kind
  'chocoman': ['oliM', 'choco'], // verkoper, kermis, oliebollen en chocomelk: verkoopt
  'chocoklant': ['oliV', 'oliV2'], // klant, kermis, oliebollen en chocomelk: bestelt
  'drinker': ['warmM', 'santeM', 'deugdV', 'tasV'], // bezoekers, kermis, statafels: drinken iets warms
  'bediener': ['instappen', 'radM'], // bediener, kermis, reuzenrad: laat mensen instappen
  'rad:hoog': ['zie', 'wolkK', 'hoogV', 'zienV', 'hoogM', 'vasthouden'], // bezoekers, kermis, hoog in het reuzenrad: draaien rond
  'rad:laag': ['straks', 'radK', 'radV', 'durfM', 'zienV', 'brr'], // bezoekers, kermis, onderaan het reuzenrad: stappen in of wachten
  'slee:snel': ['joehoe', 'snelK', 'vasthouden', 'remM'], // sleeërs, kermis, sleeheuvel: glijden naar beneden
  'slee': ['straks', 'sleeK', 'sleeM', 'snelM'], // sleeërs, kermis, sleeheuvel: klimmen terug naar boven
  'kijker': ['snelV', 'oma', 'straks', 'snelK', 'snelM', 'brr'], // toeschouwers, kermis, sleeheuvel: kijken naar de sleetjes
  'zweef': ['rondje', 'joehoe', 'vliegK'], // kinderen, kermis, zweefmolen: vliegen in het rond
  'zweefouder': ['zweefV', 'mamaV', 'vasthouden', 'zweefM'], // ouders, kermis, zweefmolen: kijken toe
  'suikerman': ['spinV', 'spinV2'], // verkoopster, kermis, suikerspinnen: draait suikerspinnen
  'suikerklant': ['spinK', 'spinK2', 'deelV', 'hapV'], // mama en kind, kermis, suikerspinnen: eten suikerspin
  'bankzit': ['bankV', 'bankV2', 'bankM', 'bankM2', 'bankK', 'gezien'], // bezoekers, kermis, zitbanken: rusten uit
  'prater': ['praatV', 'zienV', 'praatM', 'praatM2'], // bezoekers, kermis: staan te praten
  'popmaker': ['neusK', 'reusK', 'popM', 'koudM'], // kinderen en papa, kermis, bij de sneeuwballen: maken een sneeuwman
  'wandel': ['zienV', 'oliV2', 'waarM', 'brr', 'radK', 'gezien'], // wandelaars, kermis: wandelen langs de attracties
  'wandel:spin': ['spinK', 'spinK2'], // kind, kermis: eet een suikerspin
  'wandel:puntzak': ['puntV', 'zienV'], // wandelaarster, kermis: eet uit een puntzak
  'kvpaar': ['knusM', 'bankM2', 'vuurV', 'vuurV2'], // ouder koppel, kampvuur: zit dicht bij elkaar
  'kvmars': ['marshK', 'draaiK', 'vonkK'], // kinderen, kampvuur: roosteren marshmallows
  'kvhout': ['houtM', 'blokM'], // man, kampvuur: legt hout op het vuur
  'kvgitaar': ['gitM', 'gitM2'], // man, kampvuur: speelt gitaar
  'kvzang': ['zangV', 'zangV2'], // vrouw, kampvuur: zingt mee
  'kvmok': ['mokM', 'warmM', 'mokK', 'mokK2'], // man en kind, kampvuur: drinken chocomelk
  'kvwarm': ['handM', 'brr'], // man, kampvuur: warmt zijn handen
  'kvelf': ['ketelK', 'ketelK2'], // kind met elfenmuts, kampvuur, ketel: roert in de chocomelk
  'edkijk:slee': ['sleeV', 'mooiV', 'hardM', 'vakwerkM', 'mijnK', 'laterK'], // bezoekers, elfendorp, bij de slee en de rolband: kijken naar het inladen
  'edkijk:werk': ['mooiV', 'werkV', 'vakwerkM', 'hardM', 'maakK', 'laterK'], // bezoekers, elfendorp, speelgoedwerkplaats: kijken naar de elfen
  'edkijk:wei': ['rendV', 'aaiV2', 'rendM', 'aaiM'], // bezoekers, elfendorp, rendierwei: bekijken de rendieren
  'edkijk:haard': ['haardV', 'huisjeV', 'haardK', 'woontK'], // bezoekers, elfendorp, bij de haard en de huisjes: kijken binnen
  'edkijk:fort': ['hoofdV', 'mikV', 'gooiK', 'sneeuwbal'], // toeschouwers, elfendorp, sneeuwballengevecht: kijken toe
  'edvoer': ['handK', 'voerK'], // kinderen, elfendorp, rendierwei: voeren de rendieren
  'edaai': ['aaiK', 'aaiK2', 'aaiM', 'aaiM2', 'aaiV', 'aaiV2'], // gezin, elfendorp, rendierwei: aait een rendier
  'edring': ['ringK', 'rondje'], // kinderen, elfendorp, kerstboom: dansen in een kring
  'edwandel': ['huisjeV', 'zienV', 'deurM', 'reusM', 'woontK', 'gezien'], // wandelaars, elfendorp, tussen de huisjes: wandelen
  'edhalte': ['haltM', 'gaanM', 'haltV', 'treinV', 'vooraK', 'tsjoeK'], // reizigers, elfendorp, treinhalte: nemen het treintje
  'edwuift': ['dagV', 'treinV', 'dagK', 'tsjoeK', 'dagM', 'filmM'], // bezoekers, elfendorp, treinhalte: wuiven naar het treintje
  'edfort': ['sneeuwbal', 'elfenK', 'raakK'], // kinderen, elfendorp, sneeuwfort: gooien sneeuwballen
  'edsup': ['gooiK', 'sneeuwbal', 'mikV', 'hoofdV', 'pasM', 'supM'], // toeschouwers, elfendorp, sneeuwballengevecht: moedigen aan
  'edglij': ['eenV', 'amaiV', 'duwK', 'joepie', 'filmM', 'pasM2'], // kijkers, elfendorp, glijbaan: kijken naar wie glijdt
  'edslier': ['beurtK2', 'straks'], // kinderen, elfendorp, glijbaan: schuiven aan en glijden
  'edslier:snel': ['joehoe', 'joepie'], // kinderen, elfendorp, glijbaan: glijden naar beneden
  'edmuts': ['elfK', 'mutsK'], // kinderen, elfendorp, Word een elf: passen elfenkleren
  'edmuts:wacht': ['straks', 'beurtK'], // kinderen, elfendorp, Word een elf: wachten op hun beurt
  'edmuts:ouder': ['mutsV', 'oma'], // mama, elfendorp, Word een elf: neemt een foto
  'edlees': ['verhaalK'], // kinderen en mama, elfendorp, voorleeshoek: luisteren naar opa elf
  'edkonijn': ['konijnK', 'zachtK', 'zachtM', 'rendM'], // kinderen en papa, elfendorp, konijntjes: aaien de konijntjes
  'edvuur': ['bankhM', 'bankhM2', 'teenK', 'katK', 'knetK'], // papa en kinderen, elfendorp, bank bij de haard: warmen zich op
  'edkoek:versier': ['koekK', 'koekK2'], // kinderen, elfendorp, bakkerij: versieren een koekje
  'edkoek:eet': ['hapK', 'hapK2'], // kind, elfendorp, bakkerij: eet een koekje
  'edkoek:choco': ['mokK', 'mokK2'], // kind, elfendorp, terras van de bakkerij: drinkt warme chocomelk
  'edkoek': ['koekV', 'koekV2', 'koekM', 'koekM2'], // bezoekers, elfendorp, bakkerij: kijken naar het bakken
  'e:laadt': ['erbijE', 'sleeE', 'ladenE'], // elf, bij de kerstslee: laadt pakjes in
  'e:borstelt': ['vachtE', 'rendE', 'rendieren'], // elf, bij de kerstslee: borstelt een rendier
  'e:voert': ['eetE', 'smakE', 'rendieren'], // elf, bij de kerstslee: voert een rendier
  'e:ladder': ['hangE', 'spiegE'], // elf, kerstboom op het plein: staat op de ladder
  'e:hangt': ['hangE', 'ladderE'], // elf, kerstboom op het plein: hangt ballen in de boom
  'e:draagt': ['opzijE', 'zwaarE', 'kerstE'], // elf, dorpsstraat: draagt een groot pak
  'e:trein': ['boordE', 'machiE'], // elf, station: werkt bij de trein
  'e:veegt': ['veegE', 'veegE2', 'kerstE'], // elf, dorpsstraat: veegt sneeuw
  'e:klapt': ['bravoE', 'klapE'], // elf, podium: klapt bij de foto
  'e:station': ['perrE', 'boordE'], // elf, station: helpt op het perron
  'e:hamer': ['hamerE', 'hamerE2'], // elf, speelgoedwerkplaats: hamert speelgoed
  'e:schilder': ['verfE', 'verfE2'], // elf, speelgoedwerkplaats: schildert speelgoed
  'e:vul': ['vulE', 'vulE2'], // elf, speelgoedwerkplaats: vult dozen
  'e:sluit': ['sluitE', 'sluitE2'], // elf, speelgoedwerkplaats: sluit dozen
  'e:strik': ['pakjes', 'strikE'], // elf, speelgoedwerkplaats: strikt linten
  'e:keur': ['keurE', 'keurE2'], // elf, speelgoedwerkplaats: keurt pakjes
  'e:drager': ['geefE', 'breekE', 'sleeE'], // elfen, ketting naar de slee: geven pakjes door
  'e:zaag': ['zaagE', 'zaagE2'], // elf, speelgoedwerkplaats: zaagt hout
  'e:kar': ['karE', 'opzijE'], // elf, elfendorp: duwt een kar vol pakjes
  'e:borstel': ['vachtE', 'rendE', 'rendieren'], // elf, rendierwei: borstelt een rendier
  'e:hooi': ['hooiE', 'hooiE2'], // elf, rendierwei: brengt hooi
  'e:emmer': ['emmerE', 'emmerE2'], // elf, rendierwei: draagt een emmer water
  'e:fles': ['flesE', 'flesE2'], // elf, rendierwei: geeft een kalfje de fles
  'e:was': ['sokE', 'sokE2'], // elf, haard: vult de sokken
  'e:gast': ['welkomE', 'kijkE', 'kerstE'], // elf, ingang elfendorp: verwelkomt bezoekers
  'e:ring': ['dansE', 'rondE'], // elfen, kerstboom elfendorp: dansen in een kring
  'e:halte': ['welkomE', 'boordE'], // elf, elfenhalte: ontvangt reizigers
  'e:fort': ['raakE', 'misE'], // elfen, sneeuwfort: gooien sneeuwballen
  'e:smbal': ['buikE', 'popE'], // elf, sneeuwman elfendorp: rolt een sneeuwbal
  'e:smhoed': ['hoedE', 'popE'], // elf, sneeuwman elfendorp: zet de hoed op
  'e:deur': ['binnenE', 'voetE'], // elfen, deur van een elfenhuisje: laat je binnen
  'e:glij': ['glijE', 'nogE'], // elfen, glijbaan: glijden
  'e:haardoma': ['breiE2', 'breiE3'], // oma elf, haard: breit een sjaal
  'e:haardbak': ['panE', 'koekE'], // elf, haard: bakt koekjes in de pan
  'e:haardhout': ['haardE', 'haardE2'], // elf, haard: legt hout op het vuur
  'e:hoed': ['mutsE', 'staatE'], // elf, Word een elf: zet kinderen een muts op
  'e:kiek': ['spiegelE', 'staatE'], // elf, Word een elf: staat bij de spiegel
  'e:meet': ['meetE', 'meetE2'], // elf, Word een elf: meet kinderen
  'e:naai': ['naaiE', 'naaiE2'], // elf, Word een elf: naait elfenkleren
  'e:voer': ['wortelE', 'konijE'], // elf, konijntjes: voert de konijnen
  'e:knuffel': ['knufE', 'knufE2'], // elf, konijntjes: knuffelt een konijn
  'e:melk': ['melkE', 'melkE2'], // elf, voorleeshoek: brengt melk en koekjes rond
  'e:opa': ['leesE'], // opa elf, voorleeshoek: leest voor
  'e:bandhendel': ['hendE', 'bandE'], // elf, rolband, stempel: trekt aan de hendel
  'e:bandlijm': ['lijmE', 'bandE'], // elf, rolband: plakt het papier dicht
  'e:bandlijst': ['lijstE', 'lijstE2'], // elf, rolband, weegschaal: vinkt de lijst af
  'e:bandvang': ['vangE', 'bandE'], // elf, einde van de rolband: vangt de pakjes op
  'e:bandkind': ['bandkE', 'bandE'], // elfenkind, rolband: kijkt naar de pakjes
  'e:koekdeeg': ['deegE', 'niesE'], // elf, bakkerij: rolt deeg
  'e:koekvorm': ['vormE', 'vormE2'], // elf, bakkerij: steekt koekjes uit
  'e:koekoven': ['ovenE', 'ovenE2'], // elf, bakkerij, oven: haalt de bakplaat uit de oven
  'e:koekproef': ['panE', 'koekE'], // elf, terras van de bakkerij: gaat rond met proevertjes
  'e:koekglazuur': ['koekE', 'glazE'], // elf, bakkerij: spuit glazuur en geeft koekjes
};
// Zinnen die enkel mogen als er net dat ene gebeurt: de sjaal is klaar, het pashokje is leeg, een kind wacht nog op zijn beurt
export const SOMS = { 'e:haardoma': ['breiE', 'wolE'], 'e:kiek': ['vrijE', 'kijkniE'], edmuts: ['straks', 'beurtK'] };
// Wat iemand mag zeggen, afgelezen van wie hij is, waar hij staat en wat hij doet. m = een figuur, o = { stem, hoog, snel, vijver, kraam }
export function sleutel(m, o) {
  const t = m.taak || m.soort;
  if (m.rol) return `e:${m.taak || m.rol}`;
  if (m.kraam) return `verkoop:${m.kraam}`;
  if (t === 'koopt') return `koopt:${o.kraam}`;
  if (t === 'praat') return m.tel === 'toont' || m.tel === 'show' ? 'praat:foto' : 'praat';
  if (t === 'kind') return m.wacht ? 'wacht' : 'kind';
  if (t === 'foto') return PAST[`foto:${m.tel}`] ? `foto:${m.tel}` : 'foto';
  if (t === 'posee') return 'poseert';
  if (t === 'loopt' || t === 'kuiert') return m.tel === 'poort' ? 'poort' : m.ding?.includes('tas') && o.stem === 'm' ? 'cadeaus' : m.ding?.includes('cadeau') && o.stem === 'v' ? 'pakje' : t === 'loopt' && o.vijver ? 'loopt:vijver' : t;
  if (t === 'rad') return o.hoog ? 'rad:hoog' : 'rad:laag';
  if (t === 'slee' || t === 'edslier') return o.snel ? `${t}:snel` : t;
  if (t === 'wandel') return m.ding?.includes('spin') ? 'wandel:spin' : m.ding?.includes('puntzak') ? 'wandel:puntzak' : t;
  if (t === 'edkijk') return m.fort || m.nr >= 20 ? 'edkijk:fort' : m.nr < 4 ? 'edkijk:slee' : m.nr < 10 ? 'edkijk:werk' : m.nr < 15 ? 'edkijk:wei' : 'edkijk:haard';
  if (t === 'edmuts') return m.kind ? t : 'edmuts:ouder';
  if (t === 'edkoek') return m.nr < 2 ? 'edkoek:versier' : m.nr === 2 || m.nr === 6 ? 'edkoek:eet' : m.nr === 5 ? 'edkoek:choco' : t;
  return t;
}
