import {t,esc,fetchJSON} from './catalog.js'

const notes={
 'rio-transit':{
  place:'rio-de-janeiro',match:/Jardim Oceânico/i,
  title:t('Rio · Le métro dessert Barra da Tijuca',
    'Rio · The metro serves Barra da Tijuca','Río · El metro llega a Barra da Tijuca'),
  text:t('La desserte indiquée dans l’ancienne édition était erronée. MetrôRio place Jardim Oceânico / Barra da Tijuca sur la ligne 4 et indique la correspondance avec le BRT par l’accès C. L’opérateur donne aussi Pavuna comme terminus de la ligne 2. Vérifie le trajet jusqu’à ton adresse précise.',
    'The archived edition gave an incorrect account of metro coverage. MetrôRio lists Jardim Oceânico / Barra da Tijuca on Line 4 and the BRT connection at entrance C. The operator also identifies Pavuna as a terminus of Line 2. Check the last leg to your address.',
    'La cobertura del metro se describía mal en la edición anterior. MetrôRio sitúa Jardim Oceânico / Barra da Tijuca en la línea 4 y señala la conexión con el BRT por el acceso C. También identifica Pavuna como terminal de la línea 2. Comprueba el último tramo hasta tu dirección.')
 },
 'japan-remote':{
   place:'tokyo',match:/Il n'existe pas de visa digital nomad officiel au Japon|There is no official digital nomad visa in Japan|No existe visado específico para nómadas digitales en Japón|10 millions de yens|10 million yen|10 millones de yenes/i,
   title:t('Japon · le visa existe','Japan · this visa exists','Japón · el visado existe'),
   text:t('Le ministère japonais décrit un visa « Digital Nomad » depuis le 31 mars 2024. Séjour de six mois sans prolongation. Pour le demandeur principal, il faut notamment une nationalité éligible, au moins 10 millions de yens de revenus annuels et une assurance couvrant au moins 10 millions de yens de soins. Ces deux montants ont des fonctions distinctes.',
    'Japan’s foreign ministry lists a Digital Nomad visa as of 31 March 2024. Six months with no extension. The main applicant needs an eligible nationality, annual income of at least JPY 10 million and insurance covering at least JPY 10 million in medical expenses, among other conditions. Those two figures serve separate purposes.',
    'El Ministerio de Asuntos Exteriores de Japón describe el visado Digital Nomad desde el 31 de marzo de 2024. Seis meses sin prórroga. El titular necesita, entre otros requisitos, nacionalidad elegible, al menos 10 millones de yenes al año de ingresos y seguro con cobertura médica mínima de 10 millones de yenes. Son dos condiciones distintas.')
 },
 'portugal-base':{
   place:'lisbon',match:/\b760\b/,
   title:t('Portugal · minimum de 2026','Portugal · 2026 minimum','Portugal · mínimo de 2026'),
   text:t('Les 760 € du texte ne correspondent plus au salaire minimum général. La DGERT via PORDATA indique 920 € en 2026, soit 12 880 € sur quatorze versements. Eurostat ramène cette somme à 1 073 € par mois sur douze mois, après arrondi. Le seuil du D7 applicable à ton foyer reste à confirmer au consulat.',
    'The €760 figure is outdated. DGERT via PORDATA reports a general minimum wage of €920 in 2026, or €12,880 across fourteen payments. Eurostat expresses the same total as €1,073 per month over twelve months, rounded. Confirm the D7 requirement for your household with the consulate.',
    'Los 760 € han quedado desfasados. DGERT vía PORDATA indica un salario mínimo general de 920 € en 2026, o 12 880 € en catorce pagas. Eurostat lo expresa como 1 073 € mensuales en doce pagas, redondeando. Confirma con el consulado el umbral D7 aplicable a tu hogar.')
 },
 'portugal-remote':{
   place:'lisbon',match:/3[ ,.]?(?:480|960)/,
   title:t('Portugal · base du calcul D8','Portugal · D8 calculation','Portugal · cálculo del D8'),
   text:t('Le minimum général de 2026 est de 920 €. En appliquant le multiplicateur de quatre de cet article, on obtient 3 680 € par mois. Ce calcul corrige la base arithmétique. Le multiplicateur, la période des justificatifs et le seuil du visa restent à valider au consulat. Écarte les anciennes conversions en dollars.',
    'The general 2026 minimum is €920. Applying the article’s multiplier of four yields €3,680 per month. This updates the arithmetic only. Confirm the multiplier, evidence period and visa threshold with the consulate. Disregard older dollar conversions.',
    'El mínimo general de 2026 es de 920 €. Al aplicar el factor cuatro del artículo se obtienen 3 680 € mensuales. Solo se actualiza la base aritmética. Confirma con el consulado el factor, el periodo de los justificantes y el umbral del visado. Descarta las conversiones antiguas en dólares.')
 },
 'spain-remote':{
   place:'madrid',match:/2[ ,.]?646/,
   title:t('Espagne · vérifier le consulat','Spain · check your consulate','España · consulta tu consulado'),
   text:t('Pour une personne seule, les consulats de Londres et Washington demandent 200 % du salaire minimum interprofessionnel. Washington indique 2 442 € par mois pour 2026, un montant différent des 2 646 € du texte. Vérifie le traitement des versements supplémentaires et des personnes à charge auprès du consulat compétent.',
    'For a single applicant, London and Washington require 200% of the Spanish minimum wage. Washington lists €2,442 per month in 2026, which differs from the €2,646 in the article. Ask your own consulate how it treats extra salary payments and dependants.',
    'Para una persona sola, los consulados de Londres y Washington piden el 200 % del salario mínimo interprofesional. Washington indica 2 442 € mensuales para 2026, una cifra distinta de los 2 646 € del texto. Consulta con tu consulado cómo considera las pagas extra y las personas a cargo.')
 }
}
const updated=t('Note de vérification','Verification note','Nota de verificación')
let ledger
export async function corrections(key){
  ledger??=await fetchJSON('./data/editorial.json')
  const article=key
  const rows=ledger.articles[article]||[]
  const html=rows.map(({key,sources,checked})=>{
    const row=notes[key]
    const related=row.place!==article?row.place:article==='tokyo'?'asia-expat-guide-part2-2026':null
    return `<section class="press-note stack" id="check-${key}" tabindex="-1"><small class="accent">${updated} · ${checked||ledger.checked}</small>
      <h3>${row.title}</h3><p>${row.text}</p>
      <div class="wrap">${sources.map(k=>`<a class="text accent" href="${esc(ledger.docs[k].href)}" rel="noopener noreferrer" target="_blank">${esc(ledger.docs[k].title)} ↗</a>`).join('')}</div>
      <div class="wrap"><button class="chip" data-open="${row.place}">${t('Explorer','Explore','Explorar')} ↗</button>${related?`<button class="text" data-read="${related}">${t('À lire aussi','Related story','Lectura relacionada')} →</button>`:''}</div></section>`
  }).join('')
  function annotate(chapter){
    if(!rows.length)return
    const walker=document.createTreeWalker(chapter,NodeFilter.SHOW_TEXT)
    const matches=[]
    while(walker.nextNode()){
      const node=walker.currentNode
      const found=rows.find(({key})=>notes[key].match.test(node.data))
      if(found&&!node.parentElement.closest('a,button'))matches.push([node,found.key])
    }
    for(const [text,k] of matches){
      const el=document.createElement('button')
      el.className='erratum'
      el.textContent='↥ '+updated
      el.onclick=()=>document.getElementById('check-'+k).focus()
      text.after(el)
    }
  }
  return {html,annotate}
}

// Narrow, reviewed edits to the pilot reader only. The original source, its
// checksum and the searchable evidence record remain available for review.
export function editArchive(key,html){
  switch(key){
    case 'malaga':return html.replace(/, très photographié| and is extensively photographed| y uno de los espacios más fotografiados de Málaga/,'')
    case 'study-abroad-practical-guide-2026':return html
      .replace(/(?:Réserver à distance sans risque|Booking remotely without the risk|Reservar a distancia sin riesgo)[^<]*/,t(
        'Avant de payer, vérifie les conditions de remboursement et la procédure de contestation. Garde une copie du contrat.',
        'Before you pay, check the refund policy and dispute process. Keep a copy of the contract.',
        'Antes de pagar, comprueba las condiciones de reembolso y el procedimiento de reclamación. Guarda una copia del contrato.'))
      .replace(/ (?:sans risque|without risk|sin riesgo)\./,'.')
    case 'george-town':return html.replace(/<p>George Town (?:est très sûre|is one of the safer cities|es una de las ciudades más seguras)[^<]*<\/p>/,t(
      '<p>Pour choisir où vivre à George Town, renseigne-toi sur les trajets du soir. Quel chemin prendrais-tu entre ton arrêt et ton logement une fois les magasins fermés ?</p>',
      '<p>When choosing where to live in George Town, look into evening travel. Which route would you take from your stop to your home after the shops close?</p>',
      '<p>Para elegir dónde vivir en George Town, infórmate sobre los trayectos nocturnos. ¿Por dónde irías de la parada a casa una vez cerradas las tiendas?</p>'))
    case 'miami':return html.replace(/Capitman (?:saved one of the world|a sauvé l&#x27;un des ensembles|salvó uno de los conjuntos)[^<]*?(?:plus photographiés des États-Unis — et|most photographed in America — and|más fotografiados de América — y)/,t(
      'Capitman a défendu le quartier Art déco. Celui-ci',
      'Capitman defended the Art Deco district. The neighbourhood',
      'Capitman defendió el barrio art déco. Hoy el barrio'))
    case 'munich':return html.replace(/[^<.]*?(?:plus photographié de Munich|most photographed spot after Marienplatz|más fotografiado de Múnich)[^<]*/,t(
      ' Vérifie sur le site de la ville si la pratique est autorisée avant de t’y rendre.',
      ' Check with the city whether surfing is permitted before you go.',
      ' Consulta con el ayuntamiento si está permitido surfear antes de ir.'))
    case 'phuket':return html.replace(/(?:Les <strong>îles Phi Phi|The <strong>Phi Phi Islands|Las <strong>islas Phi Phi)<\/strong>[^<]*?(?:pour une bonne raison|for good reason|con razón)\./,t(
      'Pour les îles Phi Phi, demande quel est le quai de départ et si la traversée est maintenue ce jour-là.',
      'For the Phi Phi Islands, check which pier to use and whether boats are running that day.',
      'Para las islas Phi Phi, pregunta por el muelle de salida y confirma que haya servicio ese día.'))
    case 'mexico-city':return html.replace(/(?:Le|The|El) <strong>Museo Soumaya<\/strong>[^<]*?(?:plus photographiés|most photographed|más fotografiados)[^<]*/,t(
      'Pour le Museo Soumaya, vérifie les horaires et les conditions d’entrée auprès du musée.',
      'For the Museo Soumaya, check opening hours and entry conditions with the museum.',
      'Consulta con el Museo Soumaya los horarios y las condiciones de entrada.'))
    case 'hoi-an':return html.replace(/\(Chùa Cầu\) (?:est le symbole|es el símbolo|is Hội An)[^.<]*\./,t(
      '(Chùa Cầu) est un symbole de Hội An.',
      '(Chùa Cầu) is a symbol of Hội An.',
      '(Chùa Cầu) es un símbolo de Hội An.'))
    case 'study-abroad-europe-erasmus-2026':return html.replace(/ \((?:un des plus photographiés|one of the most photographed|uno de los más fotografiados)[^)<]*\)/,'')
    default:return html
  }
}
