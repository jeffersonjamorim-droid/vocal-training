// Vocal Training — Musical Kids
// Conteúdo: 10 capítulos × 3 exercícios. Região fixa Dó4–Dó5, Dó maior.
// Notas escritas pelo nome; "Dó'" é o Dó agudo (Dó5).

const NOTE_MIDI = { "Dó": 60, "Ré": 62, "Mi": 64, "Fá": 65, "Sol": 67, "Lá": 69, "Si": 71, "Dó'": 72 };

const COLORS = ["#90D01A", "#FD6011", "#F22F8B", "#12A8F5"]; // verde, laranja, rosa, azul

const CHAPTERS = [
  { title: "Duas notas vizinhas", subtitle: "Grau conjunto com 2 notas", exercises: [
    { title: "Dó e Ré", notes: "Dó Ré Dó" },
    { title: "Ré e Mi", notes: "Ré Mi Ré" },
    { title: "Sol e Fá", notes: "Sol Fá Sol" },
  ]},
  { title: "Três notas vizinhas", subtitle: "Grau conjunto com 3 notas", exercises: [
    { title: "Subindo", notes: "Dó Ré Mi" },
    { title: "Descendo", notes: "Mi Ré Dó" },
    { title: "Sobe e desce", notes: "Dó Ré Mi Ré Dó" },
  ]},
  { title: "Sol e Mi", subtitle: "O intervalo das cantigas de roda", exercises: [
    { title: "Sol, Mi", notes: "Sol Mi" },
    { title: "Sol, Mi, Sol", notes: "Sol Mi Sol" },
    { title: "Chamando", notes: "Sol Mi Sol Mi" },
  ]},
  { title: "Cinco notas vizinhas", subtitle: "Grau conjunto até o Sol", exercises: [
    { title: "Até o Fá", notes: "Dó Ré Mi Fá" },
    { title: "Até o Sol", notes: "Dó Ré Mi Fá Sol" },
    { title: "Descendo do Sol", notes: "Sol Fá Mi Ré Dó" },
  ]},
  { title: "Notas do acorde", subtitle: "Arpejo maior", exercises: [
    { title: "Dó, Mi, Sol", notes: "Dó Mi Sol" },
    { title: "Sol, Mi, Dó", notes: "Sol Mi Dó" },
    { title: "Fá, Lá, Dó", notes: "Fá Lá Dó'" },
  ]},
  { title: "Acorde com volta", subtitle: "Arpejo subindo e descendo", exercises: [
    { title: "Vai e volta", notes: "Dó Mi Sol Mi Dó" },
    { title: "Volta e vai", notes: "Sol Mi Dó Mi Sol" },
    { title: "Até o Dó agudo", notes: "Dó Mi Sol Dó' Sol Mi Dó" },
  ]},
  { title: "Pulos maiores", subtitle: "Saltos de 4ª e 5ª", exercises: [
    { title: "Dó e Fá", notes: "Dó Fá Dó" },
    { title: "Dó e Sol", notes: "Dó Sol Dó" },
    { title: "Sol e Dó agudo", notes: "Sol Dó' Sol" },
  ]},
  { title: "A escada inteira", subtitle: "Escala de Dó maior", exercises: [
    { title: "Subindo a escada", notes: "Dó Ré Mi Fá Sol Lá Si Dó'" },
    { title: "Descendo a escada", notes: "Dó' Si Lá Sol Fá Mi Ré Dó" },
    { title: "Sobe e desce", notes: "Dó Ré Mi Fá Sol Fá Mi Ré Dó" },
  ]},
  { title: "Passos e pulos", subtitle: "Grau conjunto e salto juntos", exercises: [
    { title: "Pulinho no fim", notes: "Dó Ré Mi Sol" },
    { title: "Em volta do Sol", notes: "Mi Sol Lá Sol Mi" },
    { title: "Zigue-zague", notes: "Dó Mi Ré Fá Mi Sol" },
  ]},
  { title: "Desafio final", subtitle: "Oitava e melodia", exercises: [
    { title: "Oitava", notes: "Dó Dó' Dó" },
    { title: "Cantiga", notes: "Sol Lá Sol Mi Sol Lá Sol Mi" },
    { title: "Dó Ré Mi Fá", notes: "Dó Ré Mi Fá Fá Fá Dó Ré Dó Ré Ré Ré" },
  ]},
];

function parseNotes(str) {
  return str.trim().split(/\s+/).map(name => {
    const midi = NOTE_MIDI[name];
    if (midi === undefined) throw new Error("Nota desconhecida: " + name);
    return { name: name.replace("'", ""), midi };
  });
}

const PITCH_NAMES = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
function midiName(m) { return PITCH_NAMES[((Math.round(m) % 12) + 12) % 12]; }

// Mascotes bônus: um novo a cada 2 capítulos completos (todos os exercícios com 3+ estrelas).
const MASCOTS = [
  { id: "ladygaga", name: "Lady Gaga", kind: "gatinha siamesa", chapter: 2 },
  { id: "jimmy",    name: "Jimmy",     kind: "border collie",   chapter: 4 },
  { id: "branca",   name: "Branca",    kind: "gatinha branca",  chapter: 6 },
  { id: "amora",    name: "Amora",     kind: "pug",             chapter: 8 },
  { id: "ramona",   name: "Ramona",    kind: "american bully",  chapter: 10 },
];
