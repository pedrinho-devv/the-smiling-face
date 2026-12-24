import type { Poem } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";

type SeedPoem = Pick<Poem, "id" | "text" | "author" | "emotion" | "createdAt" | "whispers"> & {
  prompt?: string;
};

export function seedPoemToPoem(poem: SeedPoem): Poem {
  const isAnonymous = poem.author === VOCAB.anonimo;
  return {
    ...poem,
    authorHandle: isAnonymous ? null : poem.author.replace(/^@/, ""),
    isMine: false,
    isPublic: true,
    isAnonymous,
    smilesCount: 0,
    myReactions: [],
  };
}

const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

export const SEED_POEMS: SeedPoem[] = [
  {
    id: "seed-01",
    text: "o café esfriou\nmas a manhã ainda\ncabe na xícara",
    author: "@lia.verso",
    emotion: "leve",
    createdAt: hoursAgo(2),
    prompt: "Qual detalhe bobo fez o dia valer a pena?",
    whispers: { "me-tocou": 18, "senti-igual": 9, guardei: 6 },
  },
  {
    id: "seed-02",
    text: "deixei a janela aberta\npro vento terminar\na frase que eu não tive coragem",
    author: "Anônimo",
    emotion: "sonhador",
    createdAt: hoursAgo(4),
    prompt: "O que você não disse hoje, mas ficou sorrindo por dentro?",
    whispers: { "me-tocou": 27, "senti-igual": 14, guardei: 11 },
  },
  {
    id: "seed-03",
    text: "sorri no ônibus\ncomo quem guarda um segredo\nque ninguém pediu",
    author: "@caio.em.voz.baixa",
    emotion: "leve",
    createdAt: hoursAgo(5),
    whispers: { "me-tocou": 12, "senti-igual": 21, guardei: 4 },
  },
  {
    id: "seed-04",
    text: "a cidade finge pressa\neu finjo que não vi\no pôr do sol pedindo desculpa",
    author: "@nina.atrasada",
    emotion: "ironico",
    createdAt: hoursAgo(7),
    prompt: "Se o dia tivesse uma cor, qual seria — e por quê?",
    whispers: { "me-tocou": 16, "senti-igual": 8, guardei: 7 },
  },
  {
    id: "seed-05",
    text: "não era amor\nera o elevador parando\nno andar errado do peito",
    author: "Anônimo",
    emotion: "intenso",
    createdAt: hoursAgo(9),
    whispers: { "me-tocou": 33, "senti-igual": 19, guardei: 15 },
  },
  {
    id: "seed-06",
    text: "teu nome ainda mora\nna gaveta da camisa\nque eu não uso mais",
    author: "@mare.baixa",
    emotion: "saudade",
    createdAt: hoursAgo(11),
    prompt: "Qual lembrança voltou sem pedir licença?",
    whispers: { "me-tocou": 41, "senti-igual": 22, guardei: 18 },
  },
  {
    id: "seed-07",
    text: "hoje eu não corri atrás\nde nada\ne o nada veio sentar comigo",
    author: "@joana.depois",
    emotion: "em-paz",
    createdAt: hoursAgo(13),
    prompt: "Qual foi o instante em que o mundo ficou mais leve?",
    whispers: { "me-tocou": 24, "senti-igual": 17, guardei: 13 },
  },
  {
    id: "seed-08",
    text: "comprei flor pra mim\no florista perguntou se era presente\neu disse que sim",
    author: "@rui.domingo",
    emotion: "leve",
    createdAt: hoursAgo(16),
    whispers: { "me-tocou": 29, "senti-igual": 11, guardei: 20 },
  },
  {
    id: "seed-09",
    text: "o algoritmo me conhece\nmas não sabe\nque eu ainda escrevo à mão",
    author: "Anônimo",
    emotion: "ironico",
    createdAt: hoursAgo(18),
    whispers: { "me-tocou": 14, "senti-igual": 26, guardei: 5 },
  },
  {
    id: "seed-10",
    text: "se eu gritasse agora\na rua inteira ouviria\ne mesmo assim ninguém entenderia",
    author: "@brasa.quieta",
    emotion: "intenso",
    createdAt: hoursAgo(21),
    prompt: "O que você diria se ninguém estivesse ouvindo?",
    whispers: { "me-tocou": 22, "senti-igual": 10, guardei: 9 },
  },
  {
    id: "seed-11",
    text: "a chuva no telhado\né a única visita\nque ainda sabe o caminho",
    author: "@casa.antiga",
    emotion: "saudade",
    createdAt: hoursAgo(26),
    whispers: { "me-tocou": 36, "senti-igual": 18, guardei: 16 },
  },
  {
    id: "seed-12",
    text: "sonhei que o mar\ncabia num copo d'água\ne acordei com sede de longe",
    author: "@lua.de.bolso",
    emotion: "sonhador",
    createdAt: hoursAgo(30),
    whispers: { "me-tocou": 19, "senti-igual": 13, guardei: 12 },
  },
  {
    id: "seed-13",
    text: "apaguei a luz\ne o quarto ficou\ndo tamanho da minha respiração",
    author: "Anônimo",
    emotion: "em-paz",
    createdAt: hoursAgo(34),
    whispers: { "me-tocou": 15, "senti-igual": 20, guardei: 8 },
  },
  {
    id: "seed-14",
    text: "guardei o bilhete\nmesmo sem saber\nse ainda era pra mim",
    author: "@papel.dobrado",
    emotion: "saudade",
    createdAt: hoursAgo(40),
    prompt: "O que você guardou no bolso e não mostrou a ninguém?",
    whispers: { "me-tocou": 31, "senti-igual": 16, guardei: 21 },
  },
  {
    id: "seed-15",
    text: "o mundo pediu urgência\neu respondi com um verso\nem letra de forma",
    author: "@verso.lento",
    emotion: "ironico",
    createdAt: hoursAgo(46),
    whispers: { "me-tocou": 11, "senti-igual": 7, guardei: 10 },
  },
];
