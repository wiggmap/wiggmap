// Deliberately finite local vocabulary. Return the original unrecognized
// fragments to the author; never send a sentence or infer legal status.
const patterns=[
  ['style','family',/\b(?:en famille|famille|avec (?:mes |des |nos |deux |un |\d )?enfants?|with (?:my |our |two |a )?(?:kids|children|child)|family|en familia|familia|con (?:mis |dos |un )?hij[oa]s?)\b/g],
  ['style','pair',/\b(?:en couple|a deux|couple|with my partner|en pareja|con mi pareja)\b/g],
  ['style','single',/\b(?:solo|seul[e]?|alone|sola)\b/g],
  ['style','retire',/\b(?:retrait[e]?e?s?|retraite|retire(?:d|ment)?|jubilad[oa]s?|jubilacion)\b/g],
  ['goal','remote',/\b(?:teletravail(?:ler|le|lant|leur|leuse)?|travail(?:ler|le)? a distance|remote(?: work(?:er)?)?|work(?:ing)? (?:from home|remotely)|digital nomad|nomade numerique|teletrabaj(?:o|ar)|trabaj(?:o|ar) (?:remoto|a distancia)|nomada digital)\b/g],
  ['goal','study',/\b(?:etudiant[e]?|etudier|etudes|study(?:ing)?|student|estudiante|estudiar)\b/g],
  ['goal','work',/\b(?:changer (?:de travail|de metier)|(?:trouver|chercher|cherche) un (?:emploi|travail|poste)|(?:de bonnes? )?(?:opportunites?|perspectives?|offres?) (?:professionnelles?|d emploi|de travail)|(?:find|looking for) (?:a job|work)|change jobs|(?:good )?(?:job|career|work|employment|professional) (?:opportunities|prospects)|(?:busco|buscar|encontrar) (?:un )?(?:empleo|trabajo)|cambiar de trabajo|(?:buenas? )?(?:oportunidades|perspectivas|ofertas) (?:profesionales|laborales|de empleo|de trabajo))\b/g],
  ['weight','sea',/\b(?:(?:(?:au |en )?bord de (?:la )?|pres de (?:la )?|proche de (?:la )?|a la )?(?:mer|plage)|littoral|ocean|(?:near (?:the )?|by (?:the )?)?(?:coast|sea|beach)|coastal|(?:cerca del |junto al )?mar|playa|costa)\b/g],
  ['weight','relief',/\b(?:montagnes?|relief|collines?|mountains?|hills?|montanas?|colinas?)\b/g],
  ['weight','air',/\b(?:air pur|air propre|qualite de l air|clean air|air quality|aire limpio|aire puro|calidad del aire)\b/g],
  ['weight','homicide',/\b(?:securite|ville sure|safe(?:ty)?|seguridad|ciudad segura)\b/g],
  ['weight','renewables',/\b(?:energies? renouvelables?|renewable energy|renewables?|energias? renovables?)\b/g],
  ['weight','net',/\b(?:connexion internet|bonne connexion|internet|wi ?fi|good connection|conectividad|buena conexion)\b/g],
  ['weight','near',/\b(?:pres de chez moi|proche de chez moi|close to home|near home|cerca de casa)\b/g],
  ['weight','health',/\b(?:sante|assurance maladie|healthcare|health care|salud|sanidad)\b/g],
  ['weight','school',/\b(?:ecoles?|education|school(?:s)?|colegio(?:s)?|educacion|escuela(?:s)?)\b/g],
  ['relative','same',/\b(?:(?:un )?(?:cout de (?:la )?vie|budget|vie) (?:raisonnable|abordable|modere)|(?:reasonable|affordable|moderate) (?:cost of living|prices)|affordable (?:city|living)|(?:costo|coste) de (?:la )?vida (?:razonable|asequible|moderado)|vida (?:asequible|economica))\b/g],
  ['relative','less',/\b(?:moins (?:cher|chere|couteu[xs]e?)|bon marche|cheaper|less expensive|lower cost of living|mas barat[oa]|mas economic[oa]|menor cost[oe] de vida)\b/g],
  ['comfort',true,/\b(?:climat (?:agreable|tempere)|(?:pleasant|nice|temperate|comfortable) (?:weather|climate)|clima (?:agradable|templado))\b/g],
  ['cold',10,/\b(?:hivers? doux|climat doux|mild winters?|mild climate|inviernos? suaves?|clima suave)\b/g],
  ['cold',16,/\b(?:climat chaud|hivers? chauds?|warm (?:weather|climate|winters?)|clima calido|inviernos? calidos?)\b/g],
  ['hot',26,/\b(?:pas trop chaud|sans canicule|not too hot|no demasiado calor|sin demasiado calor)\b/g],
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
const denominations={'€':'EUR',eur:'EUR',euro:'EUR',euros:'EUR',usd:'USD','£':'GBP',gbp:'GBP',chf:'CHF',jpy:'JPY',cad:'CAD'}
const money=/\b(depenses? actuelles?|je depense|i spend|current spending|gasto actual|gasto|mon budget|budget(?: de| of| is| mensual| mensuel)?|plafond(?: de)?|maximum(?: de)?|max(?: de)?|up to|hasta|presupuesto(?: de)?|avec|with|con)\s*(?:de\s+)?([€£]?)\s*(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d{1,8})(?:[,.](\d{1,2}))?\s*(€|£|euros?\b|eur\b|usd\b|gbp\b|chf\b|cad\b|jpy\b)?(?:\s*(?:par mois|a month|per month|monthly|al mes|por mes|\/\s*(?:mois|mo|mes)))?/g
const isCurrent=/^(?:depenses? actuelles?|je depense|i spend|current spending|gasto actual|gasto)$/
const filler=/\b(?:je|j|veux|voudrais|souhaite|aimerais|vivre|dans|un|une|la|le|les|du|a|et|avec|de|parle|des|ville|i|want|would|like|d like|to|live|in|an|the|and|with|speak|city|quiero|vivir|en|el|y|con|hablo|una|ciudad|me gustaria)\b/g
function negative(text,i){
  const prefix=text.slice(0,i).split(/[,.;!?]|(?:\b(?:mais|but|pero)\b)/).pop()
  return /\b(?:pas|sans|ne|ni|n|aucun|aucune|eviter|sauf|not|never|avoid|except|don t|without|no|sin|evitar)\b/.test(prefix)
}

export function readLife(raw,currency='EUR'){
  const source=raw.slice(0,350).normalize('NFC')
  const text=source.replace(/[’']|-(?=[a-zA-Z])/g,' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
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
  for(const match of text.matchAll(money)){
    const [whole,kind,before,integer,fraction,after]=match
    const unit=denominations[before||after]
    const end=match.index+whole.length
    const next=text.slice(end)
    if(!unit||before&&after||negative(text,match.index)||/^\s*(?:\d|[.,]\d|(?:par an|annuel|per year|annual|al ano|anual|a year|\/(?:an|year)|de loyer|de salaire|income|salary|rent|alquiler|de ingresos|de sueldo)\b)/.test(next))continue
    if(unit!==currency){skipped.push('currency');continue}
    const value=Number(integer.replace(/\s/g,'')+'.'+(fraction||'0'))
    const key=isCurrent.test(kind)?'budget':'max'
    if(value>0&&value<=99999999&&edits[key]===undefined)use(match,key,value)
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
      if(!['lang','weight'].includes(type)&&edits[type]!==undefined)continue
      if(type==='lang'&&/\b(?:je suis|i am|i m|soy)\s*$/.test(text.slice(0,m.index)))continue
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
      const original=source.slice(start,i).replace(/^[\s,.;:/+()!?]+|[\s,.;:/+()!?]+$/g,'')
      if(original)leftovers.push(original)
    }
    start=i+1
  }
  return {edits,weights:[...weights],languages:[...languages],found,leftovers,skipped,clarify:[...clarify]}
}
