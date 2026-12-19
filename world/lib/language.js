// Display-only localization for the legacy rows with untranslated fields.
// Never change the values in the source files or replace a missing figure.
const titles={
  fr:{jordan:'Jordanie',guyana:'Guyana',vatican:'Cité du Vatican',sudan:'Soudan',somalia:'Somalie',chad:'Tchad','central-african-republic':'République centrafricaine'},
  es:{turkey:'Turquía',sudan:'Sudán',niger:'Níger','central-african-republic':'República Centroafricana'}
}
const captions={
  niger:['Moyennes indicatives, Niamey au-dessus de la moyenne. Brut mensuel sauf indication contraire.','Promedios indicativos, más altos en Niamey. Bruto mensual salvo indicación contraria.'],
  chad:['Moyennes indicatives, N’Djamena au-dessus de la moyenne. Brut mensuel sauf indication contraire.','Promedios indicativos, más altos en Yamena. Bruto mensual salvo indicación contraria.'],
  somalia:['Moyennes indicatives pour Mogadiscio, très variables.','Promedios orientativos de Mogadiscio, muy variables.'],
  sudan:['Données indicatives antérieures au conflit. Situation critique en 2025.','Datos indicativos anteriores al conflicto. Situación crítica en 2025.'],
  'central-african-republic':['Moyennes indicatives à Bangui. Brut mensuel sauf indication contraire.','Promedios orientativos de Bangui. Bruto mensual salvo indicación contraria.']
}
const notes={
  niger:[
    ['Logement simple à Niamey, moins cher en zone rurale','Vivienda básica en Niamey, mucho más barata en zonas rurales'],
    ['Accès limité, approvisionnement irrégulier','Acceso limitado y suministro irregular'],
    ['Forfait mobile de base','Tarifa móvil básica'],['Café simple','Café básico'],['Restaurant local','Restaurante local'],
    ['Taux normal de TVA','Tipo general de IVA'],['Barème progressif','Sistema progresivo'],
    ['Très difficile, problèmes de sécurité','Muy difícil por problemas de seguridad'],
    ['Climat sahélien et saharien','Clima del Sahel y del Sahara'],
    ['Infrastructures sanitaires minimales','Infraestructura sanitaria mínima'],['Terrorisme et banditisme','Terrorismo y bandidaje']
  ],
  chad:[
    ['Logement simple à N’Djamena, moins cher en zone rurale','Alojamiento básico en Yamena, mucho más barato en zonas rurales'],
    ['Accès limité et coupures fréquentes','Acceso limitado y cortes frecuentes'],
    ['Forfait mobile de base','Tarifa móvil básica'],['Café simple','Café básico'],['Repas au restaurant local','Comida en restaurante local'],
    ['Taux normal de TVA','Tipo general de IVA'],['Impôt progressif','Impuesto progresivo'],
    ['Extrêmement difficile, zone de conflit','Extremadamente difícil, zona de conflicto'],
    ['Climat sahélien, très chaud','Clima del Sahel, muy caluroso'],
    ['Infrastructure publique minimale','Infraestructura pública mínima'],['Insécurité élevée, menace terroriste','Alta inseguridad y amenaza terrorista']
  ],
  somalia:[
    ['Mogadiscio, résidences sécurisées coûteuses','Mogadiscio, residencias protegidas caras'],
    ['Générateurs privés, réseau peu fiable','Generadores privados y red inestable'],
    ['Paiement mobile répandu','Pagos móviles extendidos'],['Le thé est plus courant','Es más habitual el té'],['Restaurant local','Restaurante local'],
    ['Application limitée','Aplicación limitada'],['Fiscalité formelle limitée','Fiscalidad formal limitada'],
    ['Extrêmement dangereux, risque terroriste','Peligro extremo, riesgo de terrorismo'],
    ['Climat chaud et aride','Clima cálido y árido'],
    ['Soins limités, dépendance aux ONG','Atención limitada, dependencia de las ONG'],['Piraterie, terrorisme, violences claniques','Piratería, terrorismo y violencia entre clanes']
  ],
  sudan:[
    ['Khartoum avant la guerre, situation actuelle inconnue','Jartum antes de la guerra, situación actual desconocida'],
    ['Infrastructures détruites et pannes fréquentes','Infraestructuras destruidas y cortes frecuentes'],
    ['Réseau perturbé par la guerre','Red afectada por la guerra'],['Le thé est plus courant','Es más habitual el té'],['Repas local si disponible','Comida local si está disponible'],
    ['TVA normale','IVA general'],['Barème progressif, recouvrement effondré','Sistema progresivo, recaudación colapsada'],
    ['Zone de guerre, exode massif','Zona de guerra, éxodo masivo'],
    ['Climat désertique','Clima desértico'],
    ['Système de santé détruit par la guerre','Sistema sanitario destruido por la guerra'],['Guerre civile, violences ethniques, atrocités','Guerra civil, violencia étnica, atrocidades']
  ],
  'central-african-republic':[
    ['Logement simple à Bangui','Alojamiento básico en Bangui'],
    ['Accès très limité et peu fiable','Acceso muy limitado e inestable'],
    ['Forfait de base','Tarifa básica'],['Café simple','Café básico'],['Repas local','Comida local'],
    ['TVA normale','IVA general'],['Barème progressif','Sistema progresivo'],
    ['Extrêmement dangereux, conflit en cours','Peligro extremo, conflicto activo'],
    ['Climat tropical','Clima tropical'],
    ['Système de santé largement hors service','Sistema de salud en gran parte inoperativo'],['Insécurité extrême et groupes armés','Inseguridad extrema y grupos armados']
  ]
}
export function localize(lang,entry){
  if(lang==='en')return
  const i=lang==='fr'?0:1, id=entry.id
  entry.name=titles[lang][id]||entry.name
  if(!captions[id])return
  entry.subtitle=captions[id][i]
  if(!entry.fields)return
  const words={'None':['Aucun','Ninguno'],'Collapsed':['Effondré','Colapsado'],'Very Limited':['Très limité','Muy limitado'],'Minimal':['Minimal','Mínimo']}
  const keys=['rent_studio','electricity','mobile','coffee','dish','vat','income_tax','immigration','sun','health','crime']
  for(const [j,key] of keys.entries()){
    if(entry.fields[key])entry.fields[key].hint=notes[id][j][i]
  }
  for(const f of Object.values(entry.fields)){
    if(typeof f.value==='string')f.value=words[f.value]?.[i]||f.value.replace('days / year',i?'días / año':'jours / an')
  }
}
