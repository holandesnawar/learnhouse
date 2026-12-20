/* ─────────────────────────────────────────────────────────────────────────────
   AUDIO
───────────────────────────────────────────────────────────────────────────── */

export interface AudioTrack {
  url: string;
  duration?: number;
  label?: string;
}

/* ─────────────────────────────────────────────────────────────────────────────
   VOCABULARY
───────────────────────────────────────────────────────────────────────────── */

export type Article = 'de' | 'het' | null;
export type Difficulty = 'A0' | 'A1' | 'A2';

export interface VocabularyItem {
  id: string;
  dutch: string;
  spanish: string;
  article: Article;
  emoji: string;
  color: string;
  image?: string;
  audio?: AudioTrack;
  exampleNl: string;
  exampleEs: string;
  category: string;
  difficulty: Difficulty;
}

export interface PhraseItem {
  id: string;
  dutch: string;
  spanish: string;
  audio?: AudioTrack;
  context?: string;
}

/* ─────────────────────────────────────────────────────────────────────────────
   EXERCISES
───────────────────────────────────────────────────────────────────────────── */

export type ExerciseType =
  | 'multiple_choice'
  | 'listen_and_choose'
  | 'order_sentence'
  | 'write_answer'
  | 'fill_blank'
  | 'word_scramble'
  | 'match_pairs'
  | 'true_false'   // declaración V/F con 2 botones grandes
  | 'emoji_choice' // elegir el emoji correcto entre 4
  | 'odd_one_out'  // 4 palabras, una no pertenece
  | 'letter_dash'    // palabra con letras faltantes (k_ff_e → koffie)
  | 'pair_memory'    // memory cards: emparejar NL↔ES girando cartas
  | 'listen_translate' // escucha frase NL, compone traducción ES con chips
  | 'spreken_choose'   // situación + 3 respuestas que SOLO suenan (sin texto)
  | 'listen_choose_image'; // suena una palabra NL → se toca el dibujo (sin texto)

export interface ExerciseItem {
  id: string;
  type: ExerciseType;
  prompt: string;
  /**
   * La misma consigna en neerlandés, para poder escucharla además de leerla.
   * En Spreken, cuando está, el enunciado también se practica de oído (módulos
   * avanzados); si falta, la situación se lee en español y ya.
   */
  promptNl?: string;
  options?: string[];
  correctAnswer: string;
  /**
   * Otras respuestas que también valen, además de `correctAnswer` (p. ej. la
   * traducción con "una Z" y con "Z" a secas). La miran
   * "Escucha y traduce", escribir, rellenar el hueco y ordenar la frase.
   */
  alsoAccept?: string[];
  audio?: AudioTrack;
  /**
   * Palabras neerlandesas que se pueden escuchar junto al enunciado (un botón
   * por palabra). Para las preguntas que hablan de un SONIDO: sin oírlo, el
   * alumno no sabe de qué sonido se trata.
   */
  oir?: string[];
  hint?: string;
  explanation?: string;
  pairs?: { left: string; right: string }[];  // for match_pairs
  /**
   * Los dibujos de `listen_choose_image`, en el mismo orden que `options`.
   *
   * Van aparte de `options` a propósito: `options` sigue siendo la palabra
   * neerlandesa, que es lo que se guarda como respuesta, lo que aparece al
   * contestar y lo que se apunta en "fallaste en…". Si el dibujo fuera la
   * opción, el intento guardado diría que el alumno falló en «🧀» y no habría
   * forma de saber qué palabra le costó.
   */
  optionImages?: string[];
}

/* ─────────────────────────────────────────────────────────────────────────────
   DIALOGUE
───────────────────────────────────────────────────────────────────────────── */

export interface DialogueLine {
  id: string;
  speaker: string;
  dutch: string;
  spanish: string;
  audio?: AudioTrack;
}

export interface Dialogue {
  id: string;
  title: string;
  context: string;
  audio?: AudioTrack;
  slowAudio?: AudioTrack;
  lines: DialogueLine[];
}

/* ─────────────────────────────────────────────────────────────────────────────
   LESSON BLOCKS — discriminated union
───────────────────────────────────────────────────────────────────────────── */

export interface LezenBlock {
  type: 'lezen';
  title?: string;
  textNl: string;
  textEs: string;
  exercises: ExerciseItem[];
}

export interface SummarySectionData {
  heading: string;
  body?: string;          // texto libre en markdown ligero (negritas **texto**)
  items?: Array<{ nl?: string; es: string }>; // vocabulario/frases clave de la sección
}

export interface SummaryBlock {
  type: 'summary';
  title?: string;
  intro?: string;
  objectives?: string[];
  sections: SummarySectionData[];
  tip?: string;
}

/**
 * Spreken — "¿qué dices en esta situación?".
 *
 * Se lee (o se escucha) la situación y se eligen entre respuestas que SOLO
 * suenan: no hay texto hasta que se contesta. Así se practica reconocer la
 * frase de oído, que es lo que pasa en la calle, en vez de leerla.
 */
export interface SprekenBlock {
  type: 'spreken';
  title?: string;
  intro?: string;
  exercises: ExerciseItem[];
}

/**
 * Uitspraak — decir frases en voz alta (20/12/2026, en pruebas en la lección 1
 * del módulo 6). Cada frase: el español, el alumno la dice en neerlandés, se
 * graba y se oye al lado de la versión correcta («Dilo tú»). `consejo`: qué
 * mirar al decirla (un sonido difícil).
 */
export interface UitspraakBlock {
  type: 'uitspraak';
  title?: string;
  intro?: string;
  frases: { id: string; es: string; nl: string; consejo?: string }[];
}

export type LessonBlock =
  | SummaryBlock
  | UitspraakBlock
  | { type: 'vocabulary'; title?: string; items: VocabularyItem[] }
  | { type: 'phrases';    title?: string; items: PhraseItem[] }
  | { type: 'practice';   title?: string; exercises: ExerciseItem[] }
  // `exercises`: preguntas SOBRE lo que se dice en el diálogo. Sin ellas, la
  // sección cae en los ejercicios generales de la lección, que son de
  // gramática y no tienen nada que ver con lo que se acaba de escuchar.
  | { type: 'dialogue';   title?: string; dialogue: Dialogue; exercises?: ExerciseItem[] }
  | LezenBlock
  | SprekenBlock
  | { type: 'review' };

/* ─────────────────────────────────────────────────────────────────────────────
   LESSON & MODULE
───────────────────────────────────────────────────────────────────────────── */

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  subtitle: string;
  order: number;
  isExtra?: boolean;
  learningObjective: string;
  estimatedMinutes: number;
  blocks: LessonBlock[];
}

export interface CourseModule {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  order: number;
  emoji: string;
  level: string;
  color: string;
}

/* ─────────────────────────────────────────────────────────────────────────────
   PROGRESS
───────────────────────────────────────────────────────────────────────────── */

export type LessonStatus = 'pending' | 'in_progress' | 'completed';

export interface LessonProgress {
  lessonId: string;
  moduleId: string;
  status: LessonStatus;
  score?: number;
  total?: number;
  completedAt?: string;
  errorIds: string[];
}

export interface CourseProgress {
  lessons: Record<string, LessonProgress>;
}
