// Catálogo educacional imutável do NURI. Conteúdo original, IDs estáveis.
// O progresso do usuário referencia estes IDs e nunca duplica o conteúdo.

export interface Phrase {
  id: string
  unitId: string
  ko: string
  roman: string
  pt: string
  context: string
}

export interface Lesson {
  id: string
  unitId: string
  title: string
  goal: string
  phraseIds: string[]
}

export interface Unit {
  id: string
  title: string
  subtitle: string
  hangul: string
  color: string
  lessons: Lesson[]
}

export interface HangulItem {
  id: string
  kind: 'consoante' | 'vogal' | 'silaba'
  char: string
  sound: string
  name: string
  exampleKo: string
  exampleRoman: string
  examplePt: string
  tip: string
}

type RawPhrase = [ko: string, roman: string, pt: string, context: string]

const rawUnits: Array<{
  id: string
  title: string
  subtitle: string
  hangul: string
  color: string
  lessonTitles: [string, string, string]
  phrases: RawPhrase[]
}> = [
  {
    id: 'cumprimentos',
    title: 'Cumprimentos e apresentação',
    subtitle: 'Comece qualquer conversa com confiança',
    hangul: '안녕',
    color: '#C7F36B',
    lessonTitles: ['Primeiros olás', 'Se apresentando', 'Missão de conversa'],
    phrases: [
      ['안녕하세요.', 'annyeonghaseyo', 'Olá.', 'Cumprimento educado para qualquer hora do dia.'],
      ['감사합니다.', 'gamsahamnida', 'Obrigado(a).', 'Forma educada e segura de agradecer.'],
      ['죄송합니다.', 'joesonghamnida', 'Desculpe.', 'Para pedir desculpas com educação.'],
      ['제 이름은 호물루입니다.', 'je ireumeun Homullu-imnida', 'Meu nome é Rômulo.', 'Troque 호물루 pelo seu nome.'],
      ['만나서 반갑습니다.', 'mannaseo bangapseumnida', 'Prazer em conhecer você.', 'Logo depois de se apresentar.'],
      ['잘 지내세요?', 'jal jinaeseyo', 'Como você está?', 'Pergunta educada sobre como a pessoa está.'],
      ['네, 잘 지내요.', 'ne, jal jinaeyo', 'Sim, estou bem.', 'Resposta simples e natural.'],
      ['안녕히 가세요.', 'annyeonghi gaseyo', 'Adeus.', 'Dito para quem está indo embora.'],
    ],
  },
  {
    id: 'numeros',
    title: 'Números, horas e preços',
    subtitle: 'Conte, pergunte o preço e entenda as horas',
    hangul: '숫자',
    color: '#F29A72',
    lessonTitles: ['Contando até dez', 'Preços e horas', 'Missão do relógio'],
    phrases: [
      ['하나, 둘, 셋', 'hana, dul, set', 'Um, dois, três', 'Números nativos coreanos para contar coisas.'],
      ['열 개 주세요.', 'yeol gae juseyo', 'Dez, por favor.', '개 é o contador de objetos em geral.'],
      ['얼마예요?', 'eolmayeyo', 'Quanto custa?', 'Pergunta essencial em qualquer loja.'],
      ['만 원이에요.', 'man wonieyo', 'São dez mil won.', '만 significa dez mil.'],
      ['지금 몇 시예요?', 'jigeum myeot siyeyo', 'Que horas são agora?', '몇 시 pergunta a hora.'],
      ['세 시예요.', 'se siyeyo', 'São três horas.', 'Para horas usa-se o número nativo.'],
      ['오늘은 월요일이에요.', 'oneureun woryoirieyo', 'Hoje é segunda-feira.', '월요일 é segunda-feira.'],
      ['내일 만나요.', 'naeil mannayo', 'Até amanhã.', 'Literalmente: nos vemos amanhã.'],
    ],
  },
  {
    id: 'comida',
    title: 'Comida e restaurante',
    subtitle: 'Peça, elogie e pague sem travar',
    hangul: '맛집',
    color: '#FFD166',
    lessonTitles: ['Chegando ao restaurante', 'Pedindo e elogiando', 'Missão do pedido'],
    phrases: [
      ['메뉴 주세요.', 'menyu juseyo', 'O cardápio, por favor.', '주세요 significa “me dê, por favor”.'],
      ['물 주세요.', 'mul juseyo', 'Água, por favor.', '물 é água.'],
      ['비빔밥 하나 주세요.', 'bibimbap hana juseyo', 'Um bibimbap, por favor.', '하나 é “um” para contar pratos.'],
      ['맵지 않게 해 주세요.', 'maepji anke hae juseyo', 'Sem pimenta, por favor.', 'Pede para não deixar apimentado.'],
      ['맛있어요!', 'masisseoyo', 'Está delicioso!', 'O elogio que todo cozinheiro quer ouvir.'],
      ['계산서 주세요.', 'gyesanseo juseyo', 'A conta, por favor.', '계산서 é a conta/nota.'],
      ['커피 한 잔 주세요.', 'keopi han jan juseyo', 'Um café, por favor.', '잔 é o contador de xícaras e copos.'],
      ['채식주의자예요.', 'chaesikjuuijayeyo', 'Sou vegetariano(a).', 'Útil para explicar sua alimentação.'],
    ],
  },
  {
    id: 'transporte',
    title: 'Transporte e lugares',
    subtitle: 'Se localize na cidade sem medo',
    hangul: '길',
    color: '#8ECAE6',
    lessonTitles: ['Onde fica?', 'Direções básicas', 'Missão na cidade'],
    phrases: [
      ['화장실은 어디예요?', 'hwajangsireun eodiyeyo', 'Onde fica o banheiro?', '어디예요 pergunta onde algo fica.'],
      ['지하철역은 어디예요?', 'jihacheoryeogeun eodiyeyo', 'Onde fica a estação de metrô?', '지하철 é metrô; 역 é estação.'],
      ['여기에서 내려 주세요.', 'yeogieseo naeryeo juseyo', 'Pare aqui, por favor.', 'Para pedir ao motorista para parar aqui.'],
      ['공항에 가요.', 'gonghange gayo', 'Vou ao aeroporto.', '에 marca o destino; 가요 é “vou”.'],
      ['왼쪽으로 가세요.', 'oenjjogeuro gaseyo', 'Vá para a esquerda.', '왼쪽 é esquerda.'],
      ['오른쪽으로 가세요.', 'oreunjjogeuro gaseyo', 'Vá para a direita.', '오른쪽 é direita.'],
      ['곧장 가세요.', 'gotjang gaseyo', 'Vá em frente.', '곧장 significa direto/em frente.'],
      ['가깝나요?', 'gakkapnayo', 'Fica perto?', 'Pergunta se o lugar está perto.'],
    ],
  },
  {
    id: 'rotina',
    title: 'Rotina e verbos essenciais',
    subtitle: 'Fale do seu dia com verbos de verdade',
    hangul: '하루',
    color: '#B8A9E8',
    lessonTitles: ['Manhã ativa', 'Seu dia em coreano', 'Missão da rotina'],
    phrases: [
      ['아침에 일어나요.', 'achime ireonayo', 'Acordo de manhã.', '아침 é manhã; 일어나요 é acordar/levantar.'],
      ['운동해요.', 'undonghaeyo', 'Eu me exercito.', '운동 é exercício físico.'],
      ['한국어를 공부해요.', 'hangugeoreul gongbuhaeyo', 'Estudo coreano.', '한국어 é a língua coreana.'],
      ['일해요.', 'ilhaeyo', 'Trabalho.', '일 é trabalho.'],
      ['밥을 먹어요.', 'babeul meogeoyo', 'Como uma refeição.', '밥 é arroz/refeição; 먹어요 é comer.'],
      ['물을 마셔요.', 'mureul masyeoyo', 'Bebo água.', '마셔요 é beber.'],
      ['책을 읽어요.', 'chaegeul ilgeoyo', 'Leio um livro.', '책 é livro; 읽어요 é ler.'],
      ['밤에 자요.', 'bame jayo', 'Durmo à noite.', '밤 é noite; 자요 é dormir.'],
    ],
  },
  {
    id: 'compras',
    title: 'Compras e pedidos',
    subtitle: 'Compre, experimente e pague com calma',
    hangul: '쇼핑',
    color: '#F4A7C3',
    lessonTitles: ['Olhando a loja', 'Decidindo e pagando', 'Missão de compras'],
    phrases: [
      ['이거 얼마예요?', 'igeo eolmayeyo', 'Quanto custa isto?', '이거 significa “isto”.'],
      ['너무 비싸요.', 'neomu bissayo', 'Está muito caro.', '비싸요 é caro.'],
      ['다른 색깔 있어요?', 'dareun saekkkal isseoyo', 'Tem outra cor?', '색깔 é cor.'],
      ['입어 봐도 돼요?', 'ibeo bwado dwaeyo', 'Posso experimentar?', 'Para provar roupa na loja.'],
      ['카드로 결제할게요.', 'kadeuro gyeoljehalgeyo', 'Vou pagar com cartão.', '카드 é cartão.'],
      ['봉투 주세요.', 'bongtu juseyo', 'Uma sacola, por favor.', '봉투 é sacola/saco.'],
      ['할인해 주세요.', 'harinhae juseyo', 'Faça um desconto, por favor.', '할인 é desconto.'],
      ['이걸로 할게요.', 'igeollo halgeyo', 'Vou ficar com este.', 'Fecha a compra com decisão.'],
    ],
  },
  {
    id: 'conversa',
    title: 'Conversa básica e perguntas',
    subtitle: 'Peça ajuda e mantenha a conversa viva',
    hangul: '대화',
    color: '#7BD3B0',
    lessonTitles: ['Pedindo para repetir', 'Entendendo melhor', 'Missão de sobrevivência'],
    phrases: [
      ['한국어를 조금 해요.', 'hangugeoreul jogeum haeyo', 'Falo um pouco de coreano.', '조금 significa um pouco.'],
      ['천천히 말해 주세요.', 'cheoncheonhi malhae juseyo', 'Fale devagar, por favor.', '천천히 é devagar.'],
      ['다시 말해 주세요.', 'dasi malhae juseyo', 'Repita, por favor.', '다시 significa de novo.'],
      ['무슨 뜻이에요?', 'museun tteusieyo', 'O que significa?', '뜻 é significado.'],
      ['이해했어요.', 'ihaehaesseoyo', 'Entendi.', 'Confirma que você compreendeu.'],
      ['모르겠어요.', 'moreugesseoyo', 'Não sei.', 'Também serve para “não entendi”.'],
      ['도와주세요.', 'dowajuseyo', 'Ajude-me, por favor.', 'Pedido direto de ajuda.'],
      ['괜찮아요.', 'gwaenchanayo', 'Está tudo bem.', 'Também responde “não tem problema”.'],
    ],
  },
]

export const phrases: Phrase[] = rawUnits.flatMap((unit) =>
  unit.phrases.map(([ko, roman, pt, context], index) => ({
    id: `${unit.id}-${index + 1}`,
    unitId: unit.id,
    ko,
    roman,
    pt,
    context,
  })),
)

export const phraseById = new Map(phrases.map((phrase) => [phrase.id, phrase]))

export const units: Unit[] = rawUnits.map((unit) => {
  const ids = unit.phrases.map((_, index) => `${unit.id}-${index + 1}`)
  const lessons: Lesson[] = [
    {
      id: `${unit.id}-l1`,
      unitId: unit.id,
      title: unit.lessonTitles[0],
      goal: 'Reconheça e ouça as primeiras frases',
      phraseIds: ids.slice(0, 4),
    },
    {
      id: `${unit.id}-l2`,
      unitId: unit.id,
      title: unit.lessonTitles[1],
      goal: 'Monte e digite frases novas',
      phraseIds: ids.slice(4, 8),
    },
    {
      id: `${unit.id}-l3`,
      unitId: unit.id,
      title: unit.lessonTitles[2],
      goal: 'Misture tudo numa missão rápida',
      phraseIds: [ids[0], ids[2], ids[5], ids[7]],
    },
  ]
  return {
    id: unit.id,
    title: unit.title,
    subtitle: unit.subtitle,
    hangul: unit.hangul,
    color: unit.color,
    lessons,
  }
})

export const lessons: Lesson[] = units.flatMap((unit) => unit.lessons)
export const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]))
export const unitById = new Map(units.map((unit) => [unit.id, unit]))

type RawHangul = [char: string, sound: string, name: string, exampleKo: string, exampleRoman: string, examplePt: string, tip: string]

const rawConsonants: RawHangul[] = [
  ['ㄱ', 'g / k', 'giyeok', '가족', 'gajok', 'família', 'No começo soa como g suave; no fim, como k curto.'],
  ['ㄴ', 'n', 'nieun', '나라', 'nara', 'país', 'Som de n, como em “nada”.'],
  ['ㄷ', 'd / t', 'digeut', '다리', 'dari', 'ponte / perna', 'No começo soa como d suave; no fim, como t curto.'],
  ['ㄹ', 'r / l', 'rieul', '라면', 'ramyeon', 'lámen', 'Entre vogais soa como r rápido; no fim, como l.'],
  ['ㅁ', 'm', 'mieum', '물', 'mul', 'água', 'Som de m, como em “mar”.'],
  ['ㅂ', 'b / p', 'bieup', '밥', 'bap', 'arroz / refeição', 'No começo soa como b suave; no fim, como p curto.'],
  ['ㅅ', 's', 'siot', '사람', 'saram', 'pessoa', 'Som de s; antes de ㅣ soa parecido com “shi”.'],
  ['ㅇ', 'silencioso / ng', 'ieung', '우유', 'uyu', 'leite', 'No início da sílaba é silencioso; no fim soa ng.'],
  ['ㅈ', 'j', 'jieut', '저', 'jeo', 'eu (formal)', 'Som parecido com o j de “jamais”, mais suave.'],
  ['ㅊ', 'ch', 'chieut', '차', 'cha', 'chá / carro', 'Som de tch, com um sopro de ar.'],
  ['ㅋ', 'k', 'kieuk', '커피', 'keopi', 'café', 'K forte, com sopro de ar.'],
  ['ㅌ', 't', 'tieut', '토마토', 'tomato', 'tomate', 'T forte, com sopro de ar.'],
  ['ㅍ', 'p', 'pieup', '피자', 'pija', 'pizza', 'P forte, com sopro de ar.'],
  ['ㅎ', 'h', 'hieut', '하늘', 'haneul', 'céu', 'Som de h aspirado, como em inglês “house”.'],
]

const rawVowels: RawHangul[] = [
  ['ㅏ', 'a', 'a', '아기', 'agi', 'bebê', 'A aberto, como em “casa”.'],
  ['ㅑ', 'ya', 'ya', '야구', 'yagu', 'beisebol', 'Começa com i rápido: ya.'],
  ['ㅓ', 'eo', 'eo', '어머니', 'eomeoni', 'mãe', 'Som entre ó e â, com a boca relaxada.'],
  ['ㅕ', 'yeo', 'yeo', '여자', 'yeoja', 'mulher', 'I rápido + eo: yeo.'],
  ['ㅗ', 'o', 'o', '오늘', 'oneul', 'hoje', 'O fechado, como em “ovo”.'],
  ['ㅛ', 'yo', 'yo', '요리', 'yori', 'culinária', 'I rápido + o: yo.'],
  ['ㅜ', 'u', 'u', '우유', 'uyu', 'leite', 'U, como em “uva”.'],
  ['ㅠ', 'yu', 'yu', '유학', 'yuhak', 'estudar fora', 'I rápido + u: yu.'],
  ['ㅡ', 'eu', 'eu', '음식', 'eumsik', 'comida', 'Vogal curta com lábios esticados, sem arredondar.'],
  ['ㅣ', 'i', 'i', '이름', 'ireum', 'nome', 'I, como em “ilha”.'],
]

const rawSyllables: RawHangul[] = [
  ['가', 'ga', 'ㄱ + ㅏ', '가방', 'gabang', 'bolsa', 'Consoante à esquerda, vogal à direita.'],
  ['나', 'na', 'ㄴ + ㅏ', '나라', 'nara', 'país', 'Bloco simples: n + a.'],
  ['다', 'da', 'ㄷ + ㅏ', '다리', 'dari', 'ponte / perna', 'Bloco simples: d + a.'],
  ['라', 'ra', 'ㄹ + ㅏ', '라면', 'ramyeon', 'lámen', 'O ㄹ entre vogais soa como r rápido.'],
  ['마', 'ma', 'ㅁ + ㅏ', '마음', 'maeum', 'coração / mente', 'Bloco simples: m + a.'],
  ['바', 'ba', 'ㅂ + ㅏ', '바다', 'bada', 'mar', 'Bloco simples: b + a.'],
  ['사', 'sa', 'ㅅ + ㅏ', '사람', 'saram', 'pessoa', 'Bloco simples: s + a.'],
  ['아', 'a', 'ㅇ + ㅏ', '아기', 'agi', 'bebê', 'O ㅇ inicial é silencioso: só a vogal soa.'],
  ['자', 'ja', 'ㅈ + ㅏ', '자전거', 'jajeongeo', 'bicicleta', 'Bloco simples: j + a.'],
  ['차', 'cha', 'ㅊ + ㅏ', '차', 'cha', 'chá / carro', 'Uma sílaba inteira pode ser uma palavra.'],
  ['카', 'ka', 'ㅋ + ㅏ', '카메라', 'kamera', 'câmera', 'Muito usado em palavras vindas do inglês.'],
  ['타', 'ta', 'ㅌ + ㅏ', '타요', 'tayo', 'pego / ando de', 'Verbo para pegar transporte.'],
  ['파', 'pa', 'ㅍ + ㅏ', '파도', 'pado', 'onda', 'Bloco simples: p + a.'],
  ['하', 'ha', 'ㅎ + ㅏ', '하늘', 'haneul', 'céu', 'Bloco simples: h + a.'],
  ['한', 'han', 'ㅎ + ㅏ + ㄴ', '한국', 'hanguk', 'Coreia', 'A consoante final vai embaixo do bloco.'],
  ['글', 'geul', 'ㄱ + ㅡ + ㄹ', '한글', 'hangeul', 'alfabeto coreano', '한글 é o nome do sistema de escrita.'],
]

function toHangul(kind: HangulItem['kind'], raw: RawHangul[]): HangulItem[] {
  return raw.map(([char, sound, name, exampleKo, exampleRoman, examplePt, tip], index) => ({
    id: `hangul-${kind}-${index + 1}`,
    kind,
    char,
    sound,
    name,
    exampleKo,
    exampleRoman,
    examplePt,
    tip,
  }))
}

export const hangulItems: HangulItem[] = [
  ...toHangul('consoante', rawConsonants),
  ...toHangul('vogal', rawVowels),
  ...toHangul('silaba', rawSyllables),
]

export const hangulById = new Map(hangulItems.map((item) => [item.id, item]))
