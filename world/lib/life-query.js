// Deliberately finite local vocabulary. Return the original unrecognized
// fragments to the author; never send a sentence or infer legal status.
const patterns=[
  ['style','family',/\b(?:nous avons (?:deux |trois |\d )?enfants|avec (?:ma fille|mon fils|mes ados|(?:mes |nos )?(?:deux|trois|\d) enfants)|with (?:(?:our|my) )?(?:(?:two|three|\d) )?(?:kids|children|daughter|son)|con (?:(?:mis|nuestros?) )?(?:(?:dos|tres|\d) )?(?:hij[oa]s?|ninos?)|en famille|famille|pour (?:mes|nos) enfants?|for (?:my|our) (?:kids|children)|para (?:mis|nuestros) hijos|avec (?:mes |des |nos |deux |un |\d )?enfants?|with (?:my |our |two |a )?(?:kids|children|child)|family|en familia|familia|con (?:mis |dos |un )?hij[oa]s?)\b/g],
  ['style','pair',/\b(?:en couple|a deux|couple|avec (?:ma|mon) (?:copain|copine|mari|femme|conjoint[e]?|partenaire)|with my (?:wife|husband|boyfriend|girlfriend)|con mi (?:novi[oa]|marido|espos[oa])|with my partner|en pareja|con mi pareja)\b/g],
  ['style','single',/\b(?:solo|seul[e]?|alone|sola)\b/g],
  ['style','retire',/\b(?:retrait[e]?e?s?|retraite|retire(?:d|ment)?|jubilad[oa]s?|jubilacion)\b/g],
  ['goal','remote',/\b(?:travail(?:ler|le)? (?:en remote|depuis chez moi)|bosse a distance|teletravaillons|trabajo desde casa|teletrabajamos|work(?:ing)? online|teletravail(?:ler|le|lant|leur|leuse)?|travail(?:ler|le)? a distance|remote(?: work(?:er)?)?|work(?:ing)? (?:from home|remotely)|digital nomad|nomade numerique|trabajo en remoto|teletrabaj(?:o|ar)|trabaj(?:o|ar) (?:remoto|a distancia)|nomada digital)\b/g],
  ['goal','study',/\b(?:etudiant[e]?|etudier|etudes|study(?:ing)?|student|estudiante|estudiar)\b/g],
  ['goal','work',/\b(?:je veux travailler|je voudrais travailler|je cherche du travail|trouver du travail|looking for employment|i need a job|quiero trabajar|changer (?:de travail|de metier)|(?:trouver|chercher|cherche) un (?:emploi|travail|poste)|(?:de bonnes? )?(?:opportunites?|perspectives?|offres?) (?:professionnelles?|d emploi|de travail)|(?:find|looking for) (?:a job|work)|change jobs|(?:good )?(?:job|career|work|employment|professional) (?:opportunities|prospects)|(?:busco|buscar|encontrar) (?:un )?(?:empleo|trabajo)|cambiar de trabajo|(?:buenas? )?(?:oportunidades|perspectivas|ofertas) (?:profesionales|laborales|de empleo|de trabajo))\b/g],
  ['weight','sea',/\b(?:(?:(?:au |en )?bord de (?:la )?|pres de (?:la )?|proche de (?:la )?|a la )?(?:mer|plage)|littoral|ocean|(?:near (?:the )?|by (?:the )?)?(?:coast|sea|beach)|coastal|(?:cerca del |junto al )?mar|playa|costa)\b/g],
  ['weight','relief',/\b(?:montagnes?|relief|collines?|mountains?|hills?|montanas?|colinas?)\b/g],
  ['weight','air',/\b(?:air pur|air propre|qualite de l air|clean air|air quality|aire limpio|aire puro|calidad del aire)\b/g],
  ['weight','homicide',/\b(?:(?:en )?securite|(?:ville|villes|pays|endroit|quartier|coin|lieu) (?:tres |plus |vraiment )?surs?|(?:ville|villes) (?:tres |plus |vraiment )?sures?|sans danger|ville sure|(?:un sitio|un lugar|un pais) segur[oa]|safe(?:ty)?|seguridad|ciudad segura)\b/g],
  ['weight','renewables',/\b(?:energies? renouvelables?|renewable energy|renewables?|energias? renovables?)\b/g],
  ['weight','net',/\b(?:fibre|broadband|banda ancha|connexion internet|bonne connexion|internet|wi ?fi|good connection|conectividad|buena conexion)\b/g],
  ['weight','near',/\b(?:pas (?:trop |tres )?loin(?: de (?:chez (?:moi|nous)|ma famille|mes proches|la france))?|not (?:too )?far(?: from (?:home|my family))?|no (?:muy |demasiado )?lejos(?: de (?:casa|mi familia))?|pres de chez moi|proche de chez moi|close to home|near home|cerca de casa)\b/g],
  ['weight','health',/\b(?:sante|assurance maladie|healthcare|health care|salud|sanidad)\b/g],
  ['weight','school',/\b(?:ecoles?|education|school(?:s)?|colegio(?:s)?|educacion|escuela(?:s)?)\b/g],
  ['sun',true,/\b(?:(?:du |le |au |plein de |beaucoup de |en plein )?soleil|ensoleille[e]?s?|sunny|sunshine|(?:in the |the |some |more )?sun|(?:al |el |del |mucho )?sol|solead[oa]s?|(?:marre|fuir|quitter|loin) (?:de |du )?(?:la |le )?(?:gris|grisaille))\b/g],
  ['relative','less',/\b(?:(?:un |des )?loyers? (?:est |sont |tres |assez |plus )*(?:pas (?:trop |tres )?chers?|bas|faibles?|abordables?|raisonnables?|moderes?|accessibles?)|(?:un )?petits? (?:loyers?|budget)|(?:pas|peu) (?:trop |tres )?cher(?:e|s|es)?|(?:cout de la )?vie (?:est )?(?:peu elevee?|basse|faible)|cout de la vie (?:est )?(?:bas|faible|peu eleve)|(?:low|cheap|affordable|reasonable) rents?|rent (?:is |that is |that s )?(?:low|cheap|affordable)|not (?:too |so |very )?expensive|inexpensive|cheap|low cost(?: of living)?|(?:un )?alquiler(?:es)? (?:sea |es |muy )*(?:bajos?|baratos?|asequibles?|economicos?)|no (?:muy |tan |demasiado )?car[oa]s?|barat[oa]s?|(?:coste|costo) de (?:la )?vida bajo)\b/g],
  ['relative','same',/\b(?:(?:un )?(?:cout de (?:la )?vie|budget|vie) (?:raisonnable|abordable|modere)|(?:reasonable|affordable|moderate) (?:cost of living|prices)|affordable (?:city|living)|(?:costo|coste) de (?:la )?vida (?:razonable|asequible|moderado)|vida (?:asequible|economica))\b/g],
  ['relative','less',/\b(?:moins (?:cher|chere|couteu[xs]e?)|bon marche|cheaper|less expensive|lower cost of living|mas barat[oa]|mas economic[oa]|menor cost[oe] de vida)\b/g],
  ['comfort',true,/\b(?:climat (?:agreable|tempere)|(?:pleasant|nice|temperate|comfortable) (?:weather|climate)|clima (?:agradable|templado))\b/g],
  ['cold',10,/\b(?:hivers? doux|climat doux|mild winters?|mild climate|inviernos? suaves?|clima suave)\b/g],
  ['cold',16,/\b(?:climat chaud|hivers? chauds?|warm (?:weather|climate|winters?)|clima calido|inviernos? calidos?)\b/g],
  ['hot',26,/\b(?:pas trop chaud|sans canicule|not too hot|no demasiado calor|sin demasiado calor)\b/g],
  ['cold',14,/\b(?:(?:il |ou il )?(?:fait|fasse) chaud|chaudes?|chauds?|(?:de )?la chaleur|(?:de )?chaleur|warm|hot|heat|calid[oa]s?|calor)\b/g],
  ['cold',10,/\b(?:(?:n aime pas|deteste|crains|fuir|fuis|eviter|marre de|marre du|pas de|sans|hate|avoid|no|without|odio|sin) (?:l |le |les |the |el )?(?:froid|hivers? (?:froids?|rudes?|longs?)|hiver|cold(?: winters?)?|frio|invierno(?: frio)?))\b/g],
  ['abroad',true,/\b(?:a l etranger|changer de pays|abroad|in another country|en el extranjero|cambiar de pais)\b/g],
  ['lang','fr',/\b(?:francais|francophone|french|frances)\b/g],
  ['lang','es',/\b(?:espagnol|spanish|espanol|castellano)\b/g],
  ['lang','en',/\b(?:anglais|anglophone|english|ingles)\b/g],
  ['lang','de',/\b(?:allemand|german|aleman)\b/g],
  ['lang','ja',/\b(?:japonais|japanese|japones)\b/g],
  ['lang','pt',/\b(?:portugais|portuguese|portugues)\b/g],
  ['lang','ar',/\b(?:arabe|arabic)\b/g],
  ['lang','el',/\b(?:grec|greek|griego)\b/g],
  ['lang','tr',/\b(?:turc|turkish|turco)\b/g],
  ['lang','id',/\b(?:indonesien|indonesian|indonesio)\b/g],
  ['lang','vi',/\b(?:vietnamien|vietnamese|vietnamita)\b/g],
  ['lang','ms',/\b(?:malais|malay|malayo)\b/g],
  ['lang','th',/\b(?:thai|tailandes)\b/g],
  ['job',null,/\b(?:robotique|robotics|robotica|informatique|software|informatica|tourisme|tourism|turismo|agriculture|agricultura|ingenierie|engineering|ingenieria|finance|finanzas|biotech|architecture|arquitectura|logistique|logistics|logistica|enseignement|teaching|ensenanza)\b/g],
]
// A trade adds context. It never proves that a job is open or that the
// speaker may work there, so it cannot establish a ranking on its own.
// The second value is an index in `sectors`, in the wording of the guides.
const trades=[
  ['hospitality',/\b(?:serveu(?:r|se)s?|chef de rang|barmans?|barmaids?|cuisini(?:er|ere)s?|chef cuisinier|receptionniste|hotellerie|restauration|waite(?:r|ress)|bartenders?|chefs?|cooks?|hospitality|camarer[oa]s?|cociner[oa]s?|hosteleria|recepcionista)\b/g],
  ['tech',/\b(?:developpeu(?:r|se)s?|informaticien(?:ne)?s?|programmeu(?:r|se)s?|data (?:analyst|scientist)s?|(?:web |software )?developers?|programmers?|software engineers?|desarrollador(?:a|es)?|programador(?:a|es)?|informatic[oa]s?)\b/g],
  ['health',/\b(?:infirmi(?:er|ere)s?|aide soignante?s?|medecins?|kines?|pharmacien(?:ne)?s?|nurses?|doctors?|pharmacists?|enfermer[oa]s?|medic[oa]s?|farmaceutic[oa]s?)\b/g],
  ['build',/\b(?:macons?|electriciens?|plombiers?|menuisiers?|charpentiers?|ouvri(?:er|ere)s?|electricians?|plumbers?|carpenters?|builders?|albaniles?|electricistas?|fontaner[oa]s?|carpinter[oa]s?)\b/g],
  ['teach',/\b(?:professeure?s?|profs?|enseignante?s?|instituteurs?|institutrices?|teachers?|profesor(?:a|es)?|maestr[oa]s?)\b/g],
  ['finance',/\b(?:comptables?|banquiers?|banquieres?|accountants?|bankers?|contables?|banquer[oa]s?)\b/g]
]
const venture=/\b(?:(?:ouvrir|monter|lancer|creer|reprendre|open|start|launch|run|abrir|montar|crear|lanzar) (?:mon |ma |un |une |my |a |an |mi |una )?(?:own |propre |petit |petite |small |propio |propia |pequeno |pequena )?(?:entreprise|business|boite|activite|commerce|boutique|restaurant|resto|cafe|bar|hotel|auberge|gite|salon|societe|company|shop|store|hostel|guest ?house|negocio|empresa|tienda|restaurante|cafeteria)|me mettre a mon compte|devenir entrepreneu(?:r|se)|become self employed|hacerme autonom[oa])\b/g
const venueWords=/\b(?:restaurante?|resto|cafe|cafeteria|bar|hotel|auberge|gite|hostel|guest ?house)\b/
const earns=/\b(?:je gagne|je touche|mon salaire (?:est |net )*(?:de )?|(?:un |mon )?(?:salaire|revenu)s?(?: mensuel| net)*(?: est)? de|i earn|i make|my (?:salary|income) is|(?:a |an )?(?:salary|income) of|gano|cobro|mi (?:sueldo|salario) es de|(?:un )?(?:sueldo|salario) de)\s*(?:environ |about |around |unos )?([€£]?)\s*(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{3,6})\s*(€|£|euros?\b|eur\b|usd\b|gbp\b|chf\b|cad\b)?(?:\s*(?:nets?|net))?(?:\s*(?:par mois|a month|per month|monthly|al mes|por mes|mensuels?|\/\s*(?:mois|mo|mes)))?/g
const rentWord=/\b(?:loyers?|rents?|alquiler(?:es)?)\b/
const denominations={'€':'EUR',eur:'EUR',euro:'EUR',euros:'EUR',usd:'USD','£':'GBP',gbp:'GBP',chf:'CHF',jpy:'JPY',cad:'CAD'}
const money=/\b(depenses? actuelles?|je depense|i spend|current spending|gasto actual|gasto|mes depenses sont de|j ai un budget de|mon budget(?: mensuel)?(?: est de)?|budget(?: de| of| is| mensual| mensuel)?|plafond(?: de)?|maximum(?: de)?|max(?: de)?|up to|hasta|presupuesto(?: mensual)?(?: es de| de)?|avec|with|con)\s*(?:de\s+)?([€£]?)\s*(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d{1,8})(?:[,.](\d{1,2}))?\s*(€|£|euros?\b|eur\b|usd\b|gbp\b|chf\b|cad\b|jpy\b)?(?:\s*(?:par mois|a month|per month|monthly|al mes|por mes|\/\s*(?:mois|mo|mes)))?/g
const isCurrent=/^(?:depenses? actuelles?|je depense|mes depenses sont de|i spend|current spending|gasto actual|gasto)$/
const filler=/\b(?:suis|toute|l annee|annee|veut|vie|all year|year round|todo el ano|ano|cherche|cherchons|cherchant|partir|m installer|installer|s installer|demenager|changer de vie|recommencer|ou|on|nous|mois|par|gagne|endroit|pays|quelque part|ailleurs|plutot|surtout|vraiment|tres|bien|aussi|d|l|m|s|au|en|ce|que|qui|soit|serait|est|il|fait|fasse|n|ne|pas|aime|j aime|am|m|looking|find|move|somewhere|place|country|where|is|it|my|me|of|really|month|per|some|busco|buscamos|mudarme|lugar|sitio|pais|donde|que|sea|sin|muy|mi|al|mes|gano|soy|me|gusta|se|habla|je|j|veux|voudrais|souhaite|aimerais|vivre|essayer|tester|passer|visiter|decouvrir|explorer|tenter|journee|une journee|jai|ai|besoin|budget|mon budget|pour|dans|un|une|la|le|les|du|a|et|avec|de|parle|des|ville|i|want|would|like|d like|to|live|have|try|visit|discover|spend a day|need|reliable|in|an|the|and|with|speak|city|quiero|vivir|probar|tengo|visitar|descubrir|pasar un dia|en|el|y|con|hablo|una|ciudad|me gustaria)\b/g
function negative(text,i){
  // "Pas cher" or "je ne suis pas bien ici" does not refuse what follows.
  const plain=text.slice(0,i).replace(/\b(?:(?:ne|n) (?:suis|est|sommes|me sens|sens) )?(?:pas|not|no) (?:trop |tres |too |so |very |muy |tan )?(?:cher(?:e|s|es)?|loin|bien|heureu(?:x|se)|chaud|expensive|far|happy|well|hot|car[oa]s?|lejos|feliz|bien)\b/g,m=>' '.repeat(m.length))
  const prefix=plain.split(/[,.;!?]|(?:\b(?:mais|but|pero|et je|et nous|and i|and we|y quiero|y busco)\b)/).pop()
  return /\b(?:pas|sans|ne|ni|n|aucun|aucune|eviter|sauf|not|never|avoid|except|don t|without|no|sin|evitar)\b/.test(prefix)
}

// A daily amount needs a stated unit and interval. A national monthly
// basket, a salary or a per-person price cannot become spending money.
const daily=/(?:[¥￥]\s*(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{1,8})|(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{1,8})\s*(?:¥|￥|jpy|yens?|yenes))\s*(?:par (?:jour(?:nee)?|24 h)|pour (?:la|une|ma|cette) journee|pour aujourd hui|(?:per|a|each) day|(?:por|al|cada) dia|para (?:el |un )?dia|\/\s*(?:j|jour|day|dia))\b/g
const dailyLead=/\b(?:budget (?:journalier|quotidien|du jour)|pour (?:la|cette|ma) journee|daily budget|day budget|presupuesto (?:diario|del dia))\s*(?:(?:de|of|is|es de|est de)\s+)?(?:[:=]\s*)?(?:[¥￥]\s*(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{1,8})|(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{1,8})\s*(?:¥|￥|jpy|yens?|yenes))(?![a-z\d]|[,.]\d)/g
const income=/\b(?:gagne|salaire|loyer|revenu|earn|salary|income|rent|gano|salario|sueldo|alquiler|ingresos)\b/
const foreignPeriod=/^\s*(?:pour (?:une|ma|la|cette) journee|for (?:the|a) day|para (?:el|un) dia|par (?:jour(?:nee)?|semaine|nuit|heure)|(?:per|a) (?:day|week|night|hour)|(?:por|al) (?:dia|semana|noche|hora)|\/\s*(?:jour|day|dia|j|sem|noche|week|night|h))\b/
const sourceTag=/\b(?:j habite a|je vis a|nous habitons a|je viens de|je pars de|je demenage depuis|i live in|i m based in|i m moving from|i am from|i m from|vivo en|vengo de|salgo de)\s+/g
const fold=s=>s.replace(/[’']|-(?=[a-zA-Z])/g,' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

// Asking about a place is not a statement of the speaker's preferences.
// Do not turn a visa question into remote work, a tuition question into
// a preference for national spending, or a language question into fluency.
// Interrogatives describing actual needs (e.g. "I work from home, where
// could I live?") still go through the ordinary profile parser.
function asksForFacts(text){
  const q=text.trim().replace(/^[¿¡\s]+/,'')
  const lead=/^(?:comment|combien|pourquoi|ou|quel(?:le)?s?|faut il|peut on|est ce|y a t il|que|dans quel|how|where|why|which|what|is|are|can|should|do|does|would|in which|como|cuant[oa]s?|por que|donde|cual(?:es)?|que|es|hay|puede|se puede|en que)\b/.test(q)
  if(!lead&&!q.includes('?'))return false
  if(/\b(?:visa|visado|permis|permiso|residency|taxation|impuestos?|fiscalite|gratuit[e]?s?|gratuit[ao]s?|free schooling)\b/.test(q))return true
  const personal=/\b(?:je (?:veux|souhaite|cherche|vis|travaille|teletravaille|parle|depense|voudrais)|j (?:ai|aimerais|habite)|nous (?:voulons|cherchons|vivons)|mon budget|ma qualite de vie|i (?:want|need|work|live|am|spend|speak|have)|i m|we (?:want|work|need|live|try)|my budget|my quality of life|quiero|necesito|busco|vivo en|hablo|mi presupuesto|puedo (?:gastar|probar))\b/.test(q)
  return !personal
}

export function readLife(raw,currency='EUR',places=[]){
  const source=raw.slice(0,350).normalize('NFC')
  const text=fold(source)
  if(asksForFacts(text))return {
    edits:{},weights:[],languages:[],found:[],leftovers:[],skipped:['question'],
    clarify:[],origin:null,income:null,trade:null,venture:false,rent:false,dayYen:null,kyoto:/\b(?:kyoto|kioto)\b/.test(text),excludeKyoto:false
  }
  // These fragments invite clarification, never a filter. In particular keep
  // nationality separate from languages spoken, origin and legal rights.
  const background=[
    ['nationality', /\b(?:je suis|j ai la nationalite|i am|i m|soy) (?:francais(?:e)?|french|francesa?|espanol(?:a)?|espagnol(?:e)?|spanish|english|anglais(?:e)?|ingles(?:a)?|japanese|japonais(?:e)?|japones(?:a)?|portuguese|portugais(?:e)?|portugues(?:a)?|allemand(?:e)?|german|aleman(?:a)?|brazilian|bresilien(?:ne)?|brasilen[oa])\b/g],
    ['age', /\b(?:(?:j ai |tengo |i am |i m )?\d{1,3} (?:ans|anos|years? old)|(?:i am|i m) \d{1,3}(?=[,.;]|$))\b/g],
    ['quality', /\b(?:(?:une )?(?:(?:vraie|bonne|meilleure) )?qualite de vie|(?:(?:a )?(?:real|high|good|better|great) )?quality of life|(?:una )?(?:(?:buena|verdadera|mejor|gran) )?calidad de vida)\b/g]
  ]
  const clarify=new Set()
  const mask=Array(text.length).fill(false)
  const edits={},weights=new Set(),languages=new Set(),found=[],skipped=[]
  const covered=(i,n)=>mask.slice(i,i+n).some(Boolean)
  const use=(m,type,value)=>{
    const start=m.index,end=start+m[0].length
    mask.fill(true,start,end)
    found.push({type,value,phrase:source.slice(start,end).trim()})
    if(type==='weight')weights.add(value)
    else if(type==='lang')languages.add(value)
    else edits[type]=value
  }
  for(const [kind,re] of background){
    for(const m of text.matchAll(re)){
      if(negative(text,m.index))continue
      mask.fill(true,m.index,m.index+m[0].length)
      clarify.add(kind)
    }
  }
  let earned=null,trade=null,ventures=false
  let origin=null,kyoto=false,dayYen=null,excludeKyoto=false
  for(const m of text.matchAll(sourceTag)){
    if(negative(text,m.index))continue
    const end=m.index+m[0].length,rest=text.slice(end)
    const match=places.map(p=>({p,name:[p.name,p.id,...p.aliases||[]].map(fold).find(n=>n&&rest.startsWith(n)&&!/[\w]/.test(rest[n.length]||''))})).filter(v=>v.name).sort((a,b)=>b.name.length-a.name.length)[0]
    if(!match)continue
    if(origin&&origin!==match.p.id){skipped.push('origin');origin=null;break}
    origin=match.p.id
    mask.fill(true,m.index,end+match.name.length)
  }
  for(const m of text.matchAll(/\b(?:kyoto|kioto)\b/g)){
    if(covered(m.index,m[0].length))continue
    if(negative(text,m.index)){excludeKyoto=true;continue}
    kyoto=true
    mask.fill(true,m.index,m.index+m[0].length)
  }
  for(const m of [...text.matchAll(daily),...text.matchAll(dailyLead)]){
    if(covered(m.index,m[0].length))continue
    const before=text.slice(0,m.index),clause=before.split(/[,;.!?]/).pop()
    if(/[\d.,+-]$/.test(before)||negative(text,m.index)||income.test(clause)||/^\s*(?:de salaire|de loyer|rent|salary|de salario|de alquiler|par personne|per person|por persona)\b/.test(text.slice(m.index+m[0].length)))continue
    const amount=Number((m[1]||m[2]).replace(/[\s,]/g,''))
    if(amount>0&&amount<=99999999){
      if(dayYen!==null&&amount!==dayYen){dayYen=null;skipped.push('daily');break}
      dayYen=amount
      mask.fill(true,m.index,m.index+m[0].length)
    }
  }
  // Earnings give context to national price levels. They are never read as
  // spending, a rent or a budget limit.
  for(const m of text.matchAll(earns)){
    const [whole,before,integer,after]=m,unit=denominations[before||after],next=text.slice(m.index+whole.length)
    if(!unit||before&&after||negative(text,m.index)||covered(m.index,whole.length)||foreignPeriod.test(next)||/^\s*(?:\d|[.,]\d|par an|annuel|per year|a year|annual|al ano|anual|par jour|per day|\/)/.test(next))continue
    const value=Number(integer.replace(/[\s,]/g,''))
    if(value<100||earned)continue
    earned={value,currency:unit}
    mask.fill(true,m.index,m.index+whole.length)
  }
  for(const m of text.matchAll(venture)){
    if(negative(text,m.index)||covered(m.index,m[0].length))continue
    ventures=true
    if(venueWords.test(m[0]))trade={key:'hospitality',phrase:source.slice(m.index,m.index+m[0].length)}
    mask.fill(true,m.index,m.index+m[0].length)
  }
  for(const [key,re] of trades){
    for(const m of text.matchAll(re)){
      if(negative(text,m.index)||covered(m.index,m[0].length))continue
      trade??={key,phrase:source.slice(m.index,m.index+m[0].length)}
      mask.fill(true,m.index,m.index+m[0].length)
    }
  }
  // "1 500 € de budget" states the same limit as "budget de 1 500 €".
  for(const m of text.matchAll(/([€£]?)\s*\b(\d{1,3}(?:[ \u00a0\u202f,]\d{3})+|\d{3,6})\s*(€|£|euros?\b|eur\b|usd\b|gbp\b|chf\b|cad\b)?\s*(?:de budget|de presupuesto|budget)\b(?!\s*(?:de|of|is|par an|annuel|per year|\d))/g)){
    const unit=denominations[m[1]||m[3]]
    if(!unit||negative(text,m.index)||covered(m.index,m[0].length)||/[\d.,+-]$/.test(text.slice(0,m.index)))continue
    if(unit!==currency){skipped.push('currency');continue}
    if(edits.max===undefined)use(m,'max',Number(m[2].replace(/[\s,]/g,'')))
  }
  for(const match of text.matchAll(money)){
    const [whole,kind,before,integer,fraction,after]=match
    const unit=denominations[before||after]
    const end=match.index+whole.length
    const next=text.slice(end)
    if(!unit||before&&after||negative(text,match.index)||covered(match.index,whole.length)||foreignPeriod.test(next)||/^\s*(?:\d|[.,]\d|(?:par an|annuel|per year|annual|al ano|anual|a year|\/(?:an|year)|de loyer|de salaire|income|salary|rent|de alquiler|alquiler|de ingresos|de sueldo)\b)/.test(next))continue
    if(unit!==currency){skipped.push('currency');continue}
    const value=Number(integer.replace(/\s/g,'')+'.'+(fraction||'0'))
    const key=isCurrent.test(kind)?'budget':'max'
    if(value>0&&value<=99999999){
      if(edits[key]!==undefined&&edits[key]!==value){delete edits[key];skipped.push('money')}
      else if(!skipped.includes('money'))use(match,key,value)
    }
  }
  for(const m of text.matchAll(/\b(hiver|winter|invierno|ete|summer|verano)\s*(?:a|de|at|at least|under|max|min|maximum|minimum|>=|<=|≥|≤)?\s*(-?\d{1,2})\s*°\s*c\b/g)){
    const key=/^(hiver|winter|invierno)$/.test(m[1])?'cold':'hot'
    const v=+m[2]
    if(negative(text,m.index)||edits[key]!==undefined||v< -20||v>(key==='cold'?22:42)||key==='hot'&&v<12)continue
    if(key==='cold'&&/(?:under|max|≤|<=)/.test(m[0])||key==='hot'&&/(?:at least|min|≥|>=)/.test(m[0]))continue
    use(m,key,v)
  }
  for(const [type,value,pattern] of patterns){
    for(const m of text.matchAll(pattern)){
      if(covered(m.index,m[0].length)||negative(text,m.index))continue
      if(type==='style'&&m[0]==='solo'&&/\b(?:quiero|busco|hablo)\b/.test(text))continue
      if(!['lang','weight'].includes(type)&&edits[type]!==undefined){
        if((type==='goal'||type==='style')&&edits[type]!==value&&!skipped.includes(type))skipped.push(type)
        // Repeating the same wish in other words leaves nothing unanswered.
        else if(['cold','sun','relative'].includes(type))mask.fill(true,m.index,m.index+m[0].length)
        continue
      }
      if(type==='lang'){
        const before=text.slice(0,m.index),after=text.slice(m.index+m[0].length)
        // Cuisine, nationality, a course or an intended skill are not fluency.
        if(/\b(?:je suis|i am|i m|soy|apprendre|apprends|etudier|learn|learning|study|aprendo|aprender|estudiar|cours d|restaurant|repas|jardin|marche|barrio|restaurante)\s*(?:le |l |el |du )?$/.test(before)||/^\s*(?:food|cuisine|meal|culture|restaurant|gardens?|market|architecture|class|lessons?)\b/.test(after))continue
      }
      use(m,type,type==='job'?source.slice(m.index,m.index+m[0].length):value)
    }
  }
  if(edits.cold>edits.hot)skipped.push('temperature')
  const leftovers=[]
  let start=0
  for(let i=0;i<=mask.length;i++){
    if(i<mask.length&&!mask[i])continue
    const cleaned=text.slice(start,i).replace(filler,' ').replace(/[\s,.;:/+()!?]/g,'')
    if(cleaned){
      // Show the author the words that carry meaning, not the grammar around them.
      const words=source.slice(start,i).split(/[\s,.;:/+()!?]+/).filter(Boolean)
      const empty=w=>!fold(w).replace(filler,'').trim()
      while(words.length&&empty(words[0]))words.shift()
      while(words.length&&empty(words.at(-1)))words.pop()
      const original=words.join(' ')
      if(original)leftovers.push(original)
    }
    start=i+1
  }
  return {income:earned,trade,venture:ventures,rent:rentWord.test(text)&&edits.relative==='less',edits,weights:[...weights],languages:[...languages],found,leftovers,skipped,clarify:[...clarify],origin,dayYen,kyoto,excludeKyoto}
}

// A detail is not necessarily a criterion. A place name, a salary, a
// passport, or one spending cap cannot establish a ranking on its own.
export function queryIssue({edits,skipped,weights,languages,clarify}){
  if(skipped.length)return skipped[0]
  if(weights.length||languages.length||edits.relative||edits.sun||edits.cold!=null||edits.hot!=null||edits.comfort||edits.job||edits.goal==='remote'||edits.goal==='study'||edits.budget&&edits.max)return null
  if(edits.budget||edits.max)return 'budget'
  if(clarify.includes('quality'))return 'quality'
  if(edits.goal==='work')return 'work'
  return 'unknown'
}
