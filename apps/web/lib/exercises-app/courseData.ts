import type { CourseModule, Lesson } from './types';

/* ─────────────────────────────────────────────────────────────────────────────
   MODULES
───────────────────────────────────────────────────────────────────────────── */

export const MODULES: CourseModule[] = [
  {
    id: 'over-jou',
    title: 'Over jou',
    subtitle: 'Sobre ti',
    description: 'Preséntate, habla de ti mismo y aprende el vocabulario esencial para las primeras conversaciones.',
    order: 1,
    emoji: '🙋',
    level: 'Módulo 1',
    color: '#1D0084',
  },
  {
    id: 'familie-vrienden',
    title: 'Familie & vrienden',
    subtitle: 'Familia y amigos',
    description: 'Habla de tu familia, tus relaciones y organiza tu tiempo con el vocabulario del día a día.',
    order: 2,
    emoji: '👪',
    level: 'Módulo 2',
    color: '#025dc7',
  },
  {
    id: 'boodschappen',
    title: 'Boodschappen',
    subtitle: 'Compras y comida',
    description: 'Aprende a moverte en el supermercado, pedir en un restaurante y hablar de comida y bebida.',
    order: 3,
    emoji: '🛒',
    level: 'Módulo 3',
    color: '#0b7a4d',
  },
  {
    id: 'het-werk',
    title: 'Het werk',
    subtitle: 'El trabajo',
    description: 'Habla de tu profesión, tu sector y los contratos laborales. Vocabulario para entrevistas y vida laboral en NL.',
    order: 4,
    emoji: '💼',
    level: 'Módulo 4',
    color: '#b91c1c',
  },
  {
    id: 'vrije-tijd',
    title: "Hobby's & vrije tijd",
    subtitle: 'Hobbies y tiempo libre',
    description: 'Cuenta qué haces en tu tiempo libre, señala, describe y compara: el plural, los demostrativos, los adjetivos y los comparativos.',
    order: 5,
    emoji: '🎨',
    level: 'Módulo 5',
    color: '#6d28d9',
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 1: OVER JOU
───────────────────────────────────────────────────────────────────────────── */

const m1_les1: Lesson = {
  id: 'les-1-voorstellen',
  moduleId: 'over-jou',
  title: 'Les 1 — Jezelf voorstellen',
  subtitle: 'Presentarte: saludos, nombre, edad, nacionalidad y residencia',
  order: 1,
  learningObjective: 'Saludar, despedirte y presentarte: nombre, edad, nacionalidad y lugar de residencia',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Jezelf voorstellen',
      intro: '¡Bienvenido/a a tu primera lección! Hoy aprendes lo primero que necesitas en neerlandés: saludar, despedirte y presentarte: decir tu nombre, tu edad, tu nacionalidad y dónde vives.',
      objectives: [
        'Saludar y despedirte en cualquier momento del día',
        'Presentarte: nombre, edad, nacionalidad y lugar de residencia',
        'Contar algo sobre ti y entender a alguien que se presenta',
      ],
      sections: [
        {
          heading: '👋 Saludar · Groeten',
          body: 'El saludo cambia según la hora del día. **Hallo** vale siempre y en todas las ocasiones; **hoi** es informal (como "hey").',
          items: [
            { nl: 'hallo', es: 'hola (vale siempre)' },
            { nl: 'hoi', es: 'hola (informal)' },
            { nl: 'goedemorgen', es: 'buenos días (hasta las 12:00)' },
            { nl: 'goedemiddag', es: 'buenas tardes (12:00–18:00)' },
            { nl: 'goedenavond', es: 'buenas tardes/noches (después de las 18:00)' },
            { nl: 'goedenacht', es: 'buenas noches (al final del día)' },
            { nl: 'dag', es: 'hola / adiós (neutral, sirve para las dos cosas)' },
          ],
        },
        {
          heading: '🚪 Despedirse · Afscheid nemen',
          body: 'Casi todas las despedidas empiezan con **tot** (= hasta).',
          items: [
            { nl: 'tot ziens', es: 'hasta la vista (formal)' },
            { nl: 'doei!', es: '¡adiós! (informal)' },
            { nl: 'tot straks', es: 'hasta luego (si os veis más tarde el mismo día)' },
            { nl: 'tot later', es: 'hasta más tarde' },
            { nl: 'tot morgen', es: 'hasta mañana' },
            { nl: 'tot volgende week', es: 'hasta la semana que viene' },
            { nl: 'Fijne dag!', es: '¡Que tengas un buen día!' },
          ],
        },
        {
          heading: '🪪 Tus datos · Over jou',
          body: 'Los cuatro datos básicos para presentarte:',
          items: [
            { nl: 'de naam', es: 'el nombre' },
            { nl: 'de leeftijd', es: 'la edad' },
            { nl: 'de nationaliteit', es: 'la nacionalidad' },
            { nl: 'de woonplaats', es: 'el lugar de residencia' },
          ],
        },
        {
          heading: '💬 Frases modelo',
          body: 'Con estas cinco frases ya puedes presentarte por completo:',
          items: [
            { nl: 'Mijn naam is Maria', es: 'Mi nombre es María' },
            { nl: 'Ik ben 35 jaar', es: 'Tengo 35 años' },
            { nl: 'Ik ben Spaans', es: 'Soy español/a' },
            { nl: 'Ik woon in Groningen', es: 'Vivo en Groninga' },
            { nl: 'Ik kom uit Colombia', es: 'Vengo de Colombia / Soy de Colombia' },
          ],
        },
        {
          heading: '🇳🇱 Dos palabras muy neerlandesas',
          body: '**Gezellig** no tiene traducción exacta al español: es una mezcla de acogedor, agradable, divertido y cálido. Un lugar, un plan o una persona pueden ser *gezellig*. **Lekker** significa literalmente rico o delicioso, pero es una palabra comodín: comida, ambiente, bienestar, planes… ¡casi todo puede ser *lekker*!',
        },
      ],
      tip: 'En neerlandés la edad no se "tiene", se "es": **Ik ben 35 jaar** (nunca "Ik heb 35 jaar"). Es uno de los errores más típicos de los hispanohablantes: si lo clavas desde hoy, ya empiezas con ventaja.',
    },
    {
      type: 'vocabulary',
      items: [
        // Saludos
        { id: 'm1l1v-hallo',       dutch: 'hallo',             spanish: 'hola',                          article: null, emoji: '👋', color: '#1D0084', exampleNl: 'Hallo, ik ben David.',              exampleEs: 'Hola, soy David.',                        category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-hoi',         dutch: 'hoi',               spanish: 'hola (informal)',               article: null, emoji: '😊', color: '#025dc7', exampleNl: 'Hoi Anna, hoe is het?',             exampleEs: 'Hola Anna, ¿qué tal?',                    category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-goedemorgen', dutch: 'goedemorgen',       spanish: 'buenos días (hasta las 12:00)', article: null, emoji: '🌅', color: '#0b4db5', exampleNl: 'Goedemorgen! Koffie?',              exampleEs: '¡Buenos días! ¿Café?',                    category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-goedemiddag', dutch: 'goedemiddag',       spanish: 'buenas tardes (12:00–18:00)',   article: null, emoji: '☀️', color: '#0a3d9e', exampleNl: 'Goedemiddag, meneer De Vries.',     exampleEs: 'Buenas tardes, señor De Vries.',          category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-goedenavond', dutch: 'goedenavond',       spanish: 'buenas noches (desde las 18:00)', article: null, emoji: '🌆', color: '#1440a0', exampleNl: 'Goedenavond, welkom!',            exampleEs: 'Buenas noches, ¡bienvenido/a!',           category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-goedenacht',  dutch: 'goedenacht',        spanish: 'buenas noches (para dormir)',   article: null, emoji: '🌙', color: '#0d5bbf', exampleNl: 'Goedenacht, slaap lekker!',         exampleEs: 'Buenas noches, ¡que duermas bien!',       category: 'groeten', difficulty: 'A0' },
        { id: 'm1l1v-dag',         dutch: 'dag',               spanish: 'hola / adiós (neutral)',        article: null, emoji: '🙋', color: '#1D0084', exampleNl: 'Dag mevrouw!',                      exampleEs: '¡Buenas, señora!',                        category: 'groeten', difficulty: 'A0' },
        // Despedidas
        { id: 'm1l1v-totziens',    dutch: 'tot ziens',         spanish: 'hasta la vista (formal)',       article: null, emoji: '🤝', color: '#025dc7', exampleNl: 'Tot ziens en bedankt!',             exampleEs: '¡Hasta la vista y gracias!',              category: 'afscheid', difficulty: 'A0' },
        { id: 'm1l1v-doei',        dutch: 'doei',              spanish: 'adiós (informal)',              article: null, emoji: '👋', color: '#0b4db5', exampleNl: 'Doei! Tot morgen!',                 exampleEs: '¡Adiós! ¡Hasta mañana!',                  category: 'afscheid', difficulty: 'A0' },
        { id: 'm1l1v-totstraks',   dutch: 'tot straks',        spanish: 'hasta luego (mismo día)',       article: null, emoji: '⏰', color: '#0a3d9e', exampleNl: 'Ik ga nu, tot straks!',             exampleEs: 'Me voy ahora, ¡hasta luego!',             category: 'afscheid', difficulty: 'A0' },
        { id: 'm1l1v-totmorgen',   dutch: 'tot morgen',        spanish: 'hasta mañana',                  article: null, emoji: '📅', color: '#1440a0', exampleNl: 'Fijne avond en tot morgen!',        exampleEs: '¡Buena tarde y hasta mañana!',            category: 'afscheid', difficulty: 'A0' },
        { id: 'm1l1v-totvolgende', dutch: 'tot volgende week', spanish: 'hasta la semana que viene',     article: null, emoji: '🗓️', color: '#0d5bbf', exampleNl: 'De les is klaar. Tot volgende week!', exampleEs: 'La clase terminó. ¡Hasta la semana que viene!', category: 'afscheid', difficulty: 'A0' },
        { id: 'm1l1v-fijnedag',    dutch: 'fijne dag',         spanish: '¡que tengas un buen día!',      article: null, emoji: '🌞', color: '#1D0084', exampleNl: 'Tot ziens, fijne dag!',             exampleEs: '¡Hasta la vista, que tengas un buen día!', category: 'afscheid', difficulty: 'A0' },
        // Datos personales
        { id: 'm1l1v-naam',        dutch: 'de naam',           spanish: 'el nombre',                     article: 'de', emoji: '🏷️', color: '#025dc7', exampleNl: 'Mijn naam is Maria.',               exampleEs: 'Mi nombre es María.',                     category: 'voorstellen', difficulty: 'A0' },
        { id: 'm1l1v-leeftijd',    dutch: 'de leeftijd',       spanish: 'la edad',                       article: 'de', emoji: '🎂', color: '#0b4db5', exampleNl: 'Wat is jouw leeftijd?',             exampleEs: '¿Cuál es tu edad?',                       category: 'voorstellen', difficulty: 'A0' },
        { id: 'm1l1v-nationaliteit', dutch: 'de nationaliteit', spanish: 'la nacionalidad',              article: 'de', emoji: '🛂', color: '#0a3d9e', exampleNl: 'Mijn nationaliteit is Spaans.',     exampleEs: 'Mi nacionalidad es española.',            category: 'voorstellen', difficulty: 'A0' },
        { id: 'm1l1v-woonplaats',  dutch: 'de woonplaats',     spanish: 'el lugar de residencia',        article: 'de', emoji: '🏠', color: '#1440a0', exampleNl: 'Mijn woonplaats is Groningen.',     exampleEs: 'Mi lugar de residencia es Groninga.',     category: 'voorstellen', difficulty: 'A0' },
        // Verbos clave
        { id: 'm1l1v-heten',       dutch: 'heten',             spanish: 'llamarse',                      article: null, emoji: '🗣️', color: '#0d5bbf', exampleNl: 'Hoe heet jij?',                     exampleEs: '¿Cómo te llamas?',                        category: 'voorstellen', difficulty: 'A0' },
        { id: 'm1l1v-wonen',       dutch: 'wonen',             spanish: 'vivir / residir',               article: null, emoji: '🏡', color: '#1D0084', exampleNl: 'Ik woon in Amsterdam.',             exampleEs: 'Vivo en Ámsterdam.',                      category: 'voorstellen', difficulty: 'A0' },
        { id: 'm1l1v-komenuit',    dutch: 'komen uit',         spanish: 'venir de / ser de',             article: null, emoji: '✈️', color: '#025dc7', exampleNl: 'Ik kom uit Colombia.',              exampleEs: 'Vengo de Colombia.',                      category: 'voorstellen', difficulty: 'A0' },
        // Muy neerlandesas
        { id: 'm1l1v-gezellig',    dutch: 'gezellig',          spanish: 'agradable / acogedor (sin traducción exacta)', article: null, emoji: '🤗', color: '#0b4db5', exampleNl: 'Het was gezellig!',      exampleEs: '¡Fue muy agradable!',                     category: 'typisch-nederlands', difficulty: 'A0' },
        { id: 'm1l1v-lekker',      dutch: 'lekker',            spanish: 'rico / genial (palabra comodín)', article: null, emoji: '😋', color: '#0a3d9e', exampleNl: 'Kom lekker zitten.',              exampleEs: 'Ven, siéntate cómodamente.',              category: 'typisch-nederlands', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l1p-1',  dutch: 'Ik heet David.',                   spanish: 'Me llamo David.',                            context: 'Presentarse' },
        { id: 'm1l1p-2',  dutch: 'Mijn naam is Maria.',              spanish: 'Mi nombre es María.',                        context: 'Presentarse' },
        { id: 'm1l1p-3',  dutch: 'Ik ben Ana.',                      spanish: 'Yo soy Ana.',                                context: 'Presentarse' },
        { id: 'm1l1p-4',  dutch: 'Hoe heet jij?',                    spanish: '¿Cómo te llamas? (informal)',                context: 'Preguntar' },
        { id: 'm1l1p-5',  dutch: 'Hoe heet u?',                      spanish: '¿Cómo se llama usted? (formal)',             context: 'Preguntar' },
        { id: 'm1l1p-6',  dutch: 'Hoe is het met je?',               spanish: '¿Cómo estás?',                               context: 'Preguntar' },
        { id: 'm1l1p-7',  dutch: 'Ik ben 35 jaar.',                  spanish: 'Tengo 35 años.',                             context: 'Sobre ti' },
        { id: 'm1l1p-8',  dutch: 'Ik ben Spaans.',                   spanish: 'Soy español/a.',                             context: 'Sobre ti' },
        { id: 'm1l1p-9',  dutch: 'Ik woon in Groningen.',            spanish: 'Vivo en Groninga.',                          context: 'Sobre ti' },
        { id: 'm1l1p-10', dutch: 'Ik kom uit Colombia.',             spanish: 'Vengo de Colombia.',                         context: 'Sobre ti' },
        { id: 'm1l1p-11', dutch: 'Prettig kennis te maken.',         spanish: 'Encantado/a de conocerte.',                  context: 'Cortesía' },
        { id: 'm1l1p-12', dutch: 'Leuk je ontmoet te hebben.',       spanish: 'Encantado/a de haberte conocido.',           context: 'Despedida' },
        { id: 'm1l1p-13', dutch: 'Het was gezellig!',                spanish: '¡Fue muy agradable!',                        context: 'Despedida' },
        { id: 'm1l1p-14', dutch: 'Ik spreek graag nog eens met je af.', spanish: 'Me gustaría volver a quedar contigo.',    context: 'Despedida' },
      ],
    },
    {
      // Texto informativo al estilo del examen (modelo: los Leesteksten A1 de
      // NT2taalmenu). El anterior contaba la anécdota de David yendo al
      // taalcafé: se leía bien, pero no había casi nada que LOCALIZAR, que es
      // justo lo único que el examen pide. Ahora es el anuncio del taalcafé,
      // con día, horas, precio, cuánta gente y dirección. Los saludos de la
      // lección salen porque un anuncio así los pide, no al revés.
      type: 'lezen',
      title: 'Het taalcafé in de bibliotheek',
      textNl: `Elke woensdag is er een taalcafé in de bibliotheek van Utrecht.

Het taalcafé is voor mensen die Nederlands leren. Het is gratis. Aanmelden is niet nodig.

Wie komt er?
Elke week komen ongeveer twintig mensen. Ze komen uit veel landen: Spanje, Syrië, Polen, Turkije en Argentinië. Aan elke tafel zitten vier of vijf mensen en een Nederlandse vrijwilliger.

Wat doe je daar?
Je vertelt hoe je heet en waar je vandaan komt. Je praat over de stad, over het weer en over werk. Je maakt fouten, en dat is niet erg.

Praktische informatie
Waar: bibliotheek Utrecht, Neude 11
Wanneer: elke woensdag van 14.00 tot 16.00 uur
Prijs: gratis
Koffie of thee: 1 euro`,
      textEs: `Todos los miércoles hay un taalcafé en la biblioteca de Utrecht.

El taalcafé es para gente que aprende neerlandés. Es gratis. No hace falta apuntarse.

¿Quién va?
Cada semana vienen unas veinte personas. Vienen de muchos países: España, Siria, Polonia, Turquía y Argentina. En cada mesa se sientan cuatro o cinco personas y un voluntario neerlandés.

¿Qué se hace allí?
Cuentas cómo te llamas y de dónde eres. Hablas de la ciudad, del tiempo y del trabajo. Cometes errores, y no pasa nada.

Información práctica
Dónde: biblioteca de Utrecht, Neude 11
Cuándo: todos los miércoles de 14.00 a 16.00
Precio: gratis
Café o té: 1 euro`,
      exercises: [
        { id: 'm1l1lz-1', type: 'multiple_choice', prompt: '¿Qué día es el taalcafé?', options: ['El miércoles', 'El lunes', 'El sábado', 'Todos los días'], correctAnswer: 'El miércoles', explanation: '"Elke woensdag": woensdag = miércoles.' },
        { id: 'm1l1lz-2', type: 'multiple_choice', prompt: '¿A qué hora empieza?', options: ['A las dos', 'A las cuatro', 'A las once', 'A las nueve'], correctAnswer: 'A las dos', explanation: '"van 14.00 tot 16.00 uur": las 14.00 son las dos de la tarde.' },
        { id: 'm1l1lz-3', type: 'multiple_choice', prompt: '¿A qué hora termina?', options: ['A las cuatro', 'A las dos', 'A las seis', 'A las cinco'], correctAnswer: 'A las cuatro', explanation: '"tot 16.00 uur".' },
        { id: 'm1l1lz-4', type: 'multiple_choice', prompt: '¿Cuánto cuesta ir?', options: ['Nada, es gratis', 'Un euro', 'Cinco euros', 'No lo dice'], correctAnswer: 'Nada, es gratis', explanation: '"Het is gratis."' },
        { id: 'm1l1lz-5', type: 'multiple_choice', prompt: '¿Y cuánto cuesta un café?', options: ['Un euro', 'Es gratis', 'Dos euros', 'Cuatro euros'], correctAnswer: 'Un euro', explanation: '"Koffie of thee: 1 euro." Ojo: la entrada es gratis, el café no.' },
        { id: 'm1l1lz-6', type: 'multiple_choice', prompt: '¿Cuánta gente viene cada semana?', options: ['Unas veinte personas', 'Cuatro personas', 'Cien personas', 'No lo dice'], correctAnswer: 'Unas veinte personas', explanation: '"ongeveer twintig mensen": ongeveer = aproximadamente.' },
        { id: 'm1l1lz-7', type: 'true_false', prompt: 'Hay que apuntarse antes de ir.', correctAnswer: 'falso', explanation: '"Aanmelden is niet nodig": no hace falta apuntarse. Ojo: el verbo entero es "zich aanmelden", con pronombre reflexivo, así que se dice "ik meld me aan" y no "ik meld aan". En los carteles el reflexivo se cae, por eso aquí pone "Aanmelden is niet nodig".' },
        { id: 'm1l1lz-8', type: 'multiple_choice', prompt: '¿Cuánta gente se sienta en cada mesa?', options: ['Cuatro o cinco', 'Veinte', 'Dos', 'Diez'], correctAnswer: 'Cuatro o cinco', explanation: '"Aan elke tafel zitten vier of vijf mensen."' },
        { id: 'm1l1lz-9', type: 'multiple_choice', prompt: '¿En qué calle está la biblioteca?', options: ['Neude 11', 'Kerkstraat 12', 'Neude 14', 'No lo dice'], correctAnswer: 'Neude 11', explanation: '"bibliotheek Utrecht, Neude 11". La dirección es un dato típico de examen.' },
        { id: 'm1l1lz-10', type: 'fill_blank', prompt: 'Je vertelt hoe je ___. (te llamas)', correctAnswer: 'heet', hint: 'del verbo heten', explanation: '"Je vertelt hoe je heet en waar je vandaan komt."' },
        { id: 'm1l1lz-11', type: 'fill_blank', prompt: 'Waar kom je ___? (¿de dónde eres?)', correctAnswer: 'vandaan', hint: 'va al final', explanation: 'La pregunta que te van a hacer mil veces.' },
        { id: 'm1l1lz-12', type: 'true_false', prompt: 'Todos los que van al taalcafé son neerlandeses.', correctAnswer: 'falso', explanation: 'Vienen de España, Siria, Polonia, Turquía y Argentina; el neerlandés es el voluntario de cada mesa.' },
        { id: 'm1l1lz-13', type: 'multiple_choice', prompt: 'Según el texto, ¿qué pasa si cometes un error hablando?', options: ['No pasa nada', 'Te corrigen delante de todos', 'Tienes que empezar otra vez', 'No lo dice'], correctAnswer: 'No pasa nada', explanation: '"Je maakt fouten, en dat is niet erg."' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm1d1',
        title: 'Kennismaken in het café',
        context: 'David en Anna zien elkaar voor het eerst. Ze zijn taalbuddy’s: elke week praten ze samen Nederlands.',
        lines: [
          { id: 'm1d1-1', speaker: 'Anna', dutch: 'Hallo! Ben jij David?', spanish: '¡Hola! ¿Eres tú David?' },
          { id: 'm1d1-2', speaker: 'David', dutch: 'Ja, dat ben ik. Hoi!', spanish: 'Sí, soy yo. ¡Hola!' },
          { id: 'm1d1-3', speaker: 'Anna', dutch: 'Ik ben Anna. Leuk je te ontmoeten.', spanish: 'Soy Anna. Encantada de conocerte.' },
          { id: 'm1d1-4', speaker: 'David', dutch: 'Leuk je te ontmoeten. Wil je koffie of thee?', spanish: 'Encantado de conocerte. ¿Quieres café o té?' },
          { id: 'm1d1-5', speaker: 'Anna', dutch: 'Een koffie, graag. Waar kom je vandaan?', spanish: 'Un café, por favor. ¿De dónde eres?' },
          { id: 'm1d1-6', speaker: 'David', dutch: 'Ik kom uit Argentinië, uit Buenos Aires.', spanish: 'Soy de Argentina, de Buenos Aires.' },
          { id: 'm1d1-7', speaker: 'Anna', dutch: 'Wat leuk! En waar woon je nu?', spanish: '¡Qué bien! ¿Y dónde vives ahora?' },
          { id: 'm1d1-8', speaker: 'David', dutch: 'Ik woon in Amsterdam. En jij?', spanish: 'Vivo en Ámsterdam. ¿Y tú?' },
          // La edad ya no se pregunta aquí: sale en la 4.5 (la de los números),
          // donde David cumple años. Preguntarla dos veces parecía copia.
          { id: 'm1d1-9', speaker: 'Anna', dutch: 'Ik woon in Haarlem. Je spreekt al goed Nederlands!', spanish: 'Yo vivo en Haarlem. ¡Ya hablas bien neerlandés!' },
          { id: 'm1d1-12', speaker: 'David', dutch: 'Dank je. Ik leer elke dag.', spanish: 'Gracias. Aprendo todos los días.' },
          { id: 'm1d1-13', speaker: 'Anna', dutch: 'Het is gezellig hier, hè?', spanish: 'Se está a gusto aquí, ¿eh?' },
          { id: 'm1d1-14', speaker: 'David', dutch: 'Ja, heel gezellig. Ik hoor dat woord elke dag.', spanish: 'Sí, muy a gusto. Oigo esa palabra todos los días.' },
          { id: 'm1d1-15', speaker: 'Anna', dutch: 'Ik moet gaan. Tot volgende week?', spanish: 'Me tengo que ir. ¿Hasta la semana que viene?' },
          { id: 'm1d1-16', speaker: 'David', dutch: 'Ja, tot volgende week. Doei!', spanish: 'Sí, hasta la semana que viene. ¡Adiós!' },
          { id: 'm1d1-17', speaker: 'Anna', dutch: 'Doei David, fijne dag!', spanish: '¡Adiós David, que tengas un buen día!' },
        ],
      },
      exercises: [
        { id: 'm1d1q-1', type: 'multiple_choice', prompt: '¿De dónde es David?', options: ['De Argentina', 'De España', 'De Italia', 'De Colombia'], correctAnswer: 'De Argentina', explanation: '"Ik kom uit Argentinië, uit Buenos Aires".' },
        { id: 'm1d1q-2', type: 'multiple_choice', prompt: '¿Dónde vive David?', options: ['En Ámsterdam', 'En Haarlem', 'En Madrid', 'En Eindhoven'], correctAnswer: 'En Ámsterdam', explanation: '"Ik woon in Amsterdam".' },
        { id: 'm1d1q-3', type: 'multiple_choice', prompt: '¿Dónde vive Anna?', options: ['En Haarlem', 'En Ámsterdam', 'En Groninga', 'En Utrecht'], correctAnswer: 'En Haarlem', explanation: '"Ik woon in Haarlem".' },
        { id: 'm1d1q-4', type: 'multiple_choice', prompt: '¿Qué palabra dice David que oye todos los días?', options: ['Gezellig', 'Doei', 'Koffie', 'Haarlem'], correctAnswer: 'Gezellig', explanation: '"Ik hoor dat woord elke dag": gezellig.' },
        { id: 'm1d1q-5', type: 'true_false', prompt: 'David y Anna se van a ver otra vez la semana que viene.', correctAnswer: 'verdadero', explanation: 'Se despiden con "Tot volgende week": hasta la semana que viene.' },
        { id: 'm1d1q-6', type: 'multiple_choice', prompt: '¿Qué pide Anna para beber?', options: ['Un café', 'Un té', 'Un agua', 'Nada'], correctAnswer: 'Un café', explanation: '"Een koffie, graag".' },
        { id: 'm1d1q-7', type: 'true_false', prompt: 'Anna dice que David ya habla bien neerlandés.', correctAnswer: 'verdadero', explanation: '"Je spreekt al goed Nederlands!"' },
        { id: 'm1d1q-8', type: 'fill_blank', prompt: 'Waar kom je ___? (¿de dónde eres?)', correctAnswer: 'vandaan', hint: 'va al final de la pregunta', explanation: '"Waar kom je vandaan?" es LA pregunta que te van a hacer mil veces.' },
      ],
    },
    {
      // Spreken: situaciones reales. Las tres respuestas SOLO suenan; el texto
      // aparece al contestar. Todas las frases salen del material de esta
      // misma lección, para que sea un repaso de oído y no contenido nuevo.
      type: 'spreken',
      title: 'Wat zeg je?',
      intro: 'Situaciones normales del día a día. Escucha las tres respuestas y elige la que dirías tú. El texto no aparece hasta que contestas.',
      exercises: [
        { id: 'm1l1sp-1', type: 'spreken_choose', prompt: 'Son las 9 de la mañana y entras en la panadería. ¿Qué dices?', options: ['Goedemorgen!', 'Goedenavond!', 'Tot morgen!'], correctAnswer: 'Goedemorgen!', explanation: '"Goedemorgen" hasta las 12:00. Ojo: "tot morgen" es "hasta mañana", no un saludo.' },
        { id: 'm1l1sp-2', type: 'spreken_choose', prompt: 'Alguien te pregunta: "Hoe heet je?". ¿Qué contestas?', options: ['Ik heet David.', 'Ik ben 35 jaar.', 'Ik woon in Utrecht.'], correctAnswer: 'Ik heet David.', explanation: '"Hoe heet je?" pregunta el nombre. La edad y el lugar contestan a otras preguntas.' },
        { id: 'm1l1sp-3', type: 'spreken_choose', prompt: 'Te despides de un amigo y os veis mañana. ¿Qué dices?', options: ['Tot morgen!', 'Tot straks!', 'Goedemiddag!'], correctAnswer: 'Tot morgen!', explanation: '"Tot straks" es el mismo día; "tot morgen", mañana. "Goedemiddag" es un saludo, no una despedida.' },
        { id: 'm1l1sp-4', type: 'spreken_choose', prompt: 'Te preguntan "Hoe is het met je?". ¿Qué contestas?', options: ['Goed, dank je!', 'Ik kom uit Spanje.', 'Alsjeblieft.'], correctAnswer: 'Goed, dank je!', explanation: 'Cuidado con la pareja "alsjeblieft" (por favor / aquí tienes) y "dank je" (gracias).' },
        { id: 'm1l1sp-5', type: 'spreken_choose', prompt: 'Quieres preguntarle el nombre a una señora mayor, de forma formal.', options: ['Hoe heet u?', 'Hoe heet jij?', 'Wie ben jij?'], correctAnswer: 'Hoe heet u?', explanation: 'Con "u" tratas de usted. "Jij" es tú, e "wie ben jij?" suena brusco.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l1e-1',  type: 'multiple_choice', prompt: '¿Qué saludo usas antes de las 12:00?', options: ['Goedemorgen', 'Goedemiddag', 'Goedenavond', 'Goedenacht'], correctAnswer: 'Goedemorgen', explanation: '"Goedemorgen" hasta las 12:00; "goedemiddag" de 12:00 a 18:00; "goedenavond" después de las 18:00.' },
        { id: 'm1l1e-2',  type: 'multiple_choice', prompt: '¿Qué significa "de woonplaats"?', options: ['El lugar de residencia', 'La nacionalidad', 'La edad', 'El nombre'], correctAnswer: 'El lugar de residencia', explanation: '"Wonen" = vivir, "de plaats" = el lugar → el lugar donde vives.' },
        { id: 'm1l1e-3',  type: 'multiple_choice', prompt: '¿Cómo preguntas el nombre de manera FORMAL?', options: ['Hoe heet u?', 'Hoe heet jij?', 'Hoe is het met je?', 'Wie ben jij?'], correctAnswer: 'Hoe heet u?', explanation: '"U" = usted (formal). "Jij" = tú (informal).' },
        { id: 'm1l1e-4',  type: 'multiple_choice', prompt: 'Alguien te dice "Hoe is het met je?". ¿Qué contestas?', options: ['Goed, dank je!', 'Ik heet Anna.', 'Tot morgen!', 'Ik woon in Utrecht.'], correctAnswer: 'Goed, dank je!', explanation: '"Hoe is het met je?" = ¿cómo estás? → "Goed, dank je!" = ¡bien, gracias!' },
        { id: 'm1l1e-5',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta de decir tu edad?', options: ['Ik ben 35 jaar.', 'Ik heb 35 jaar.', 'Ik ben 35 jaren.', 'Ik heet 35 jaar.'], correctAnswer: 'Ik ben 35 jaar.', explanation: 'En neerlandés los años se "son", no se "tienen": Ik BEN 35 jaar.' },
        { id: 'm1l1e-6',  type: 'multiple_choice', prompt: '"Tot straks" se usa cuando…', options: ['os volvéis a ver el mismo día', 'os veis mañana', 'os veis la semana que viene', 'no os vais a ver más'], correctAnswer: 'os volvéis a ver el mismo día', explanation: '"Tot straks" = hasta luego, si os volvéis a ver más tarde ese mismo día.' },
        // ── Verdadero / Falso ──
        { id: 'm1l1e-7',  type: 'true_false', prompt: '"Doei" es una despedida informal.', correctAnswer: 'verdadero', explanation: '"Doei!" (o "doeiiii") es la despedida informal típica entre amigos.' },
        { id: 'm1l1e-8',  type: 'true_false', prompt: '"Goedenavond" se usa por la mañana.', correctAnswer: 'falso', explanation: '"Goedenavond" se usa después de las 18:00. Por la mañana: "goedemorgen".' },
        { id: 'm1l1e-9',  type: 'true_false', prompt: '"Gezellig" tiene una traducción exacta al español.', correctAnswer: 'falso', explanation: 'No la tiene: es una mezcla de acogedor, agradable, divertido y cálido.' },
        // ── Completar ──
        { id: 'm1l1e-10', type: 'fill_blank', prompt: 'Ik ___ David. (llamarse)', correctAnswer: 'heet', hint: 'heten → con ik va la raíz' },
        { id: 'm1l1e-11', type: 'fill_blank', prompt: 'Ik ___ 35 jaar. (ser)', correctAnswer: 'ben', hint: 'el verbo zijn (ser) es irregular: yo soy = ik …', explanation: 'La edad en neerlandés va con el verbo "zijn" (ser): Ik ben 35 jaar.' },
        { id: 'm1l1e-12', type: 'fill_blank', prompt: 'Ik ___ in Groningen. (vivir)', correctAnswer: 'woon', hint: 'wonen → con ik va la raíz' },
        { id: 'm1l1e-13', type: 'fill_blank', prompt: 'Ik kom ___ Colombia. (venir de)', correctAnswer: 'uit', hint: 'el verbo komen pide una preposición' },
        // ── Ordenar frases ──
        { id: 'm1l1e-14', type: 'order_sentence', prompt: 'Ordena: "Me llamo María y vengo de Colombia."', options: ['Ik', 'heet', 'Maria', 'en', 'ik', 'kom', 'uit', 'Colombia'], correctAnswer: 'Ik heet Maria en ik kom uit Colombia' },
        { id: 'm1l1e-15', type: 'order_sentence', prompt: 'Ordena: "¿Cómo te llamas?"', options: ['Hoe', 'heet', 'jij?'], correctAnswer: 'Hoe heet jij?' },
        { id: 'm1l1e-16', type: 'order_sentence', prompt: 'Ordena: "Ahora vivo en Ámsterdam."', options: ['Ik', 'woon', 'nu', 'in', 'Amsterdam'], correctAnswer: 'Ik woon nu in Amsterdam' },
        // ── Sopa de letras ──
        { id: 'm1l1e-17', type: 'word_scramble', prompt: '¿Cómo se dice "vivir"?', correctAnswer: 'wonen' },
        { id: 'm1l1e-18', type: 'word_scramble', prompt: '¿Cómo se dice "la edad"?', correctAnswer: 'leeftijd' },
        // ── Letras que faltan ──
        { id: 'm1l1e-19', type: 'letter_dash', prompt: 'Completa el saludo de la mañana', correctAnswer: 'goedemorgen', hint: 'buenos días (hasta las 12:00)' },
        { id: 'm1l1e-20', type: 'letter_dash', prompt: 'Completa la palabra neerlandesa para "acogedor/agradable"', correctAnswer: 'gezellig', hint: 'No tiene traducción exacta al español' },
        // ── Unir parejas ──
        { id: 'm1l1e-21', type: 'match_pairs', prompt: 'Une cada saludo o despedida con su traducción', correctAnswer: '', pairs: [
          { left: 'hallo', right: 'hola' },
          { left: 'doei', right: 'adiós (informal)' },
          { left: 'tot morgen', right: 'hasta mañana' },
          { left: 'goedenacht', right: 'buenas noches' },
          { left: 'tot ziens', right: 'hasta la vista' },
          { left: 'fijne dag!', right: '¡buen día!' },
        ] },
        { id: 'm1l1e-22', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de naam', right: 'el nombre' },
          { left: 'de leeftijd', right: 'la edad' },
          { left: 'de nationaliteit', right: 'la nacionalidad' },
          { left: 'de woonplaats', right: 'el lugar de residencia' },
          { left: 'heten', right: 'llamarse' },
          { left: 'wonen', right: 'vivir' },
        ] },
        // ── Emoji ──
        { id: 'm1l1e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "goedemorgen"?', options: ['🌅', '🌙', '🍟', '🚗'], correctAnswer: '🌅', explanation: '"Goedemorgen" = buenos días → el amanecer.' },
        { id: 'm1l1e-24', type: 'emoji_choice', prompt: '¿Qué emoji representa "de leeftijd"?', options: ['🎂', '🏠', '☕', '📖'], correctAnswer: '🎂', explanation: '"De leeftijd" = la edad → la tarta de cumpleaños.' },
        // ── El intruso ──
        { id: 'm1l1e-25', type: 'odd_one_out', prompt: '¿Cuál NO es un saludo?', options: ['goedemorgen', 'goedemiddag', 'goedenavond', 'tot ziens'], correctAnswer: 'tot ziens', explanation: '"Tot ziens" es una despedida; las otras tres son saludos según la hora.' },
        { id: 'm1l1e-26', type: 'odd_one_out', prompt: '¿Cuál NO es un dato personal?', options: ['de naam', 'de leeftijd', 'doei', 'de woonplaats'], correctAnswer: 'doei', explanation: '"Doei" es una despedida; los otros tres son datos para presentarte.' },
        // ── Escribir ──
        { id: 'm1l1e-27', type: 'write_answer', prompt: 'Escribe en neerlandés: "Me llamo Ana"', correctAnswer: 'Ik heet Ana', hint: 'Empieza con "Ik…"' },
        { id: 'm1l1e-28', type: 'write_answer', prompt: 'Escribe en neerlandés: "Vivo en Amsterdam"', correctAnswer: 'Ik woon in Amsterdam', hint: 'wonen → ik woon' },
        // ── Escuchar ──
        { id: 'm1l1e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Tot morgen"', options: ['Tot morgen', 'Tot ziens', 'Tot straks', 'Tot later'], correctAnswer: 'Tot morgen' },
        { id: 'm1l1e-30', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Hoe heet jij?"', options: ['Hoe heet jij?', 'Hoe is het met je?', 'Hoe heet u?', 'Waar woon jij?'], correctAnswer: 'Hoe heet jij?' },
        { id: 'm1l1e-31', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik kom uit Spanje"', options: ['Vengo', 'de', 'España', 'Vivo', 'en', 'Ámsterdam'], correctAnswer: 'Vengo de España' },
        { id: 'm1l1e-32', type: 'listen_translate', prompt: 'Escucha y traduce: "Het was gezellig"', options: ['Fue', 'muy', 'agradable', 'Hasta', 'mañana', 'rico'], correctAnswer: 'Fue muy agradable', alsoAccept: ['Fue agradable'] },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l1e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik woon in Groningen"', options: ['Vivo', 'en', 'Groninga', 'Vengo', 'de', 'Ámsterdam'], correctAnswer: 'Vivo en Groninga' },
        { id: 'm1l1e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik ben achtentwintig jaar"', options: ['Tengo', 'veintiocho', 'años', 'Soy', 'treinta', 'ocho'], correctAnswer: 'Tengo veintiocho años' },
        { id: 'm1l1e-39', type: 'listen_translate', prompt: 'Escucha y traduce: "Tot volgende week"', options: ['Hasta', 'la', 'semana', 'que', 'viene', 'mañana', 'luego', 'pasada'], correctAnswer: 'Hasta la semana que viene' },
        { id: 'm1l1e-40', type: 'listen_translate', prompt: 'Escucha y traduce: "Prettig kennis te maken"', options: ['Encantado', 'de', 'conocerte', 'Fue', 'agradable', 'verte'], correctAnswer: 'Encantado de conocerte' },
      ],
    },
    { type: 'review' },
  ],
};

const m1_les2: Lesson = {
  id: 'les-2-voornaamwoorden',
  moduleId: 'over-jou',
  title: 'Les 2 — Grammatica | Persoonlijke voornaamwoorden',
  subtitle: 'Pronombres personales',
  order: 2,
  learningObjective: 'Usar ik, jij, u, hij, zij, het, wij, jullie y zij, y distinguir las formas fuertes y débiles',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Persoonlijke voornaamwoorden',
      intro: 'En neerlandés los pronombres se usan mucho más que en español: mientras en español basta con la forma del verbo (hablo, comes, vivimos), en neerlandés casi siempre se dice el sujeto. Hoy los aprendes todos.',
      objectives: [
        'Usar ik, jij, u, hij, zij, het, wij, jullie y zij',
        'Distinguir las formas fuertes y débiles (jij/je, wij/we, zij/ze)',
        'Entender los casos especiales: u, het y el doble "zij"',
      ],
      sections: [
        {
          heading: '👤 Los pronombres',
          body: 'En neerlandés casi siempre se expresa el sujeto, igual que en inglés: **Ik ben docent** (soy profesor), **Wij wonen in Utrecht** (vivimos en Utrecht).',
          items: [
            { nl: 'ik', es: 'yo' },
            { nl: 'jij / je', es: 'tú' },
            { nl: 'u', es: 'usted (y también "ustedes")' },
            { nl: 'hij', es: 'él' },
            { nl: 'zij / ze', es: 'ella' },
            { nl: 'het', es: '"ello" (impersonal)' },
            { nl: 'wij / we', es: 'nosotros/as' },
            { nl: 'jullie', es: 'vosotros/as' },
            { nl: 'zij / ze', es: 'ellos / ellas' },
          ],
        },
        {
          heading: '💪 Formas fuertes y débiles',
          body: 'Algo muy característico del neerlandés: algunos pronombres tienen dos formas. La **débil** (je, we, ze) es la normal en la conversación de cada día; la **fuerte** (jij, wij, zij) se usa para dar énfasis o hacer contraste. **Je bent welkom** (eres bienvenido, neutro) vs. **Jij bent welkom** (TÚ eres bienvenido, énfasis).',
          items: [
            { nl: 'jij → je', es: 'tú' },
            { nl: 'wij → we', es: 'nosotros/as' },
            { nl: 'zij → ze', es: 'ella · ellos/ellas' },
          ],
        },
        {
          heading: '⚠️ Los tres casos especiales',
          body: '**1) "Zij" es doble**: significa "ella" Y "ellos/ellas": el verbo te dice cuál es: *Zij is ingenieur* (ella es) / *Zij zijn broer en zus* (ellos son). **2) No existe "ustedes"**: para dirigirte a varias personas de forma formal usas **u**. **3) "Het" impersonal**: en neerlandés la frase casi siempre necesita sujeto; cuando en español no hay, aparece *het*: **Het regent** (llueve), **Het is laat** (es tarde).',
        },
      ],
      tip: 'En español dices "hablo" y ya está; en neerlandés casi SIEMPRE necesitas el pronombre: **Ik spreek**. Y si dudas entre jij/je, wij/we o zij/ze: la forma corta (débil) es la normal; la larga es para dar énfasis.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm1l2v-ik',      dutch: 'ik',       spanish: 'yo',                                article: null, emoji: '🙋', color: '#1D0084', exampleNl: 'Ik ben docent.',            exampleEs: 'Yo soy profesor/a.',            category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-jij',     dutch: 'jij',      spanish: 'tú (forma fuerte)',                 article: null, emoji: '👉', color: '#025dc7', exampleNl: 'Jij bent musicus.',         exampleEs: 'Tú eres músico.',               category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-je',      dutch: 'je',       spanish: 'tú (forma débil, la normal)',       article: null, emoji: '👈', color: '#0b4db5', exampleNl: 'Je bent welkom.',           exampleEs: 'Eres bienvenido/a.',            category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-u',       dutch: 'u',        spanish: 'usted / ustedes (formal)',          article: null, emoji: '🎩', color: '#0a3d9e', exampleNl: 'Hoe heet u?',               exampleEs: '¿Cómo se llama usted?',         category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-hij',     dutch: 'hij',      spanish: 'él',                                article: null, emoji: '👨', color: '#1440a0', exampleNl: 'Hij is arts.',              exampleEs: 'Él es médico.',                 category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-zij',     dutch: 'zij',      spanish: 'ella · ellos/ellas (según el verbo)', article: null, emoji: '👩', color: '#0d5bbf', exampleNl: 'Zij is ingenieur. / Zij zijn broer en zus.', exampleEs: 'Ella es ingeniera. / Ellos son hermanos.', category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-ze',      dutch: 'ze',       spanish: 'ella / ellos (forma débil)',        article: null, emoji: '💬', color: '#1D0084', exampleNl: 'Ze werkt vandaag.',         exampleEs: 'Ella trabaja hoy.',             category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-het',     dutch: 'het',      spanish: '"ello" (impersonal)',               article: null, emoji: '🌧️', color: '#025dc7', exampleNl: 'Het regent.',               exampleEs: 'Llueve.',                       category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-wij',     dutch: 'wij',      spanish: 'nosotros/as (forma fuerte)',        article: null, emoji: '👥', color: '#0b4db5', exampleNl: 'Wij wonen in Utrecht.',     exampleEs: 'Nosotros vivimos en Utrecht.',  category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-we',      dutch: 'we',       spanish: 'nosotros/as (forma débil)',         article: null, emoji: '🤝', color: '#0a3d9e', exampleNl: 'We gaan naar huis.',        exampleEs: 'Vamos a casa.',                 category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-jullie',  dutch: 'jullie',   spanish: 'vosotros/as',                       article: null, emoji: '👋', color: '#1440a0', exampleNl: 'Jullie zijn hier.',         exampleEs: 'Vosotros estáis aquí.',         category: 'voornaamwoorden', difficulty: 'A0' },
        { id: 'm1l2v-arts',    dutch: 'de arts',  spanish: 'el médico / la médica',             article: 'de', emoji: '🩺', color: '#0d5bbf', exampleNl: 'Zij is arts.',              exampleEs: 'Ella es médica.',               category: 'beroepen', difficulty: 'A0' },
        { id: 'm1l2v-schilder', dutch: 'de schilder', spanish: 'el pintor / la pintora',        article: 'de', emoji: '🎨', color: '#1D0084', exampleNl: 'Zij zijn schilders.',       exampleEs: 'Ellos son pintores.',           category: 'beroepen', difficulty: 'A0' },
        { id: 'm1l2v-thuis',   dutch: 'thuis',    spanish: 'en casa',                           article: null, emoji: '🏠', color: '#025dc7', exampleNl: 'Ben je thuis?',             exampleEs: '¿Estás en casa?',               category: 'algemeen', difficulty: 'A0' },
        { id: 'm1l2v-vandaag', dutch: 'vandaag',  spanish: 'hoy',                               article: null, emoji: '📆', color: '#0b4db5', exampleNl: 'Ze werkt vandaag.',         exampleEs: 'Ella trabaja hoy.',             category: 'algemeen', difficulty: 'A0' },
        { id: 'm1l2v-griep',   dutch: 'de griep', spanish: 'la gripe',                          article: 'de', emoji: '🤒', color: '#0a3d9e', exampleNl: 'Heeft hij griep?',          exampleEs: '¿Tiene él gripe?',              category: 'algemeen', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l2p-1',  dutch: 'Zijn jullie klaar?',      spanish: '¿Estáis listos/as?',            context: 'Preguntar' },
        { id: 'm1l2p-2',  dutch: 'Zij is arts.',            spanish: 'Ella es médica.',               context: 'Sobre otros' },
        { id: 'm1l2p-3',  dutch: 'Zij zijn schilders.',     spanish: 'Ellos son pintores.',           context: 'Sobre otros' },
        { id: 'm1l2p-4',  dutch: 'Ben je thuis?',           spanish: '¿Estás en casa?',               context: 'Preguntar' },
        { id: 'm1l2p-5',  dutch: 'Jij spreekt Nederlands.', spanish: 'Tú hablas neerlandés.',         context: 'Sobre ti' },
        { id: 'm1l2p-6',  dutch: 'Ik leer Nederlands.',     spanish: 'Estoy aprendiendo neerlandés.', context: 'Sobre ti' },
        { id: 'm1l2p-7',  dutch: 'Heeft hij griep?',        spanish: '¿Tiene (él) gripe?',            context: 'Preguntar' },
        { id: 'm1l2p-8',  dutch: 'Ze werkt vandaag.',       spanish: 'Ella trabaja hoy.',             context: 'Sobre otros' },
        { id: 'm1l2p-9',  dutch: 'Ik heb een kat.',         spanish: 'Tengo un gato.',                context: 'Sobre ti' },
        { id: 'm1l2p-10', dutch: 'We gaan naar huis.',      spanish: 'Vamos a casa.',                 context: 'Cotidiano' },
        { id: 'm1l2p-11', dutch: 'Drinken jullie koffie?',  spanish: '¿Tomáis café?',                 context: 'Preguntar' },
        { id: 'm1l2p-12', dutch: 'Wij gaan naar Antwerpen.', spanish: 'Nosotras vamos a Amberes.',    context: 'Cotidiano' },
      ],
    },
    {
      type: 'lezen',
      // Una nota en el tablón del portal: género real y, sobre todo, un sitio
      // donde los pronombres salen solos.
      //
      // El texto anterior era una tabla de conjugación disfrazada de cuento
      // ("Zij zijn schilders. Hij werkt thuis. Zij kijkt naar de regen"), y
      // encima hablaba al lector, que es el registro que ya tiene el Luisteren
      // de esta misma lección. Aquí wij / ik / hij / zij / u / ons / haar
      // aparecen porque un cartel de vecinos se escribe así.
      title: 'Een briefje op het prikbord',
      textNl: `Hallo buren,

Wij zijn Sofia en Pablo. Wij wonen sinds januari in de Kerkstraat op nummer 12. Ik kom uit Chili en Pablo komt uit Spanje.

Wij hebben een kat. Zij heet Luna en zij is helemaal zwart. Luna loopt graag buiten en zij komt vaak in andere tuinen. Ziet u haar? Belt u dan even aan.

Pablo werkt thuis. Hij is overdag altijd binnen, dus u kunt pakketjes altijd bij ons afgeven.

Wij leren Nederlands. Praat u langzaam met ons? Dan begrijpen wij u beter.

Groeten,
Sofia en Pablo`,
      textEs: `Hola, vecinos:

Somos Sofía y Pablo. Vivimos desde enero en la Kerkstraat, en el número 12. Yo soy de Chile y Pablo es de España.

Tenemos una gata. Se llama Luna y es toda negra. A Luna le gusta salir y se mete a menudo en otros jardines. ¿La ve usted? Llame al timbre.

Pablo trabaja en casa. Está siempre dentro durante el día, así que puede dejarnos los paquetes a nosotros.

Estamos aprendiendo neerlandés. ¿Nos habla despacio? Así le entendemos mejor.

Un saludo,
Sofía y Pablo`,
      exercises: [
        { id: 'm1l2lz-1', type: 'multiple_choice', prompt: '¿Qué es este texto?', options: ['Una nota en el tablón para los vecinos', 'Una carta del ayuntamiento', 'Un anuncio de una tienda', 'Un mensaje de la escuela'], correctAnswer: 'Una nota en el tablón para los vecinos', explanation: 'Empieza con "Hallo buren" (hola, vecinos) y acaba firmada.' },
        { id: 'm1l2lz-2', type: 'multiple_choice', prompt: '¿Desde cuándo viven Sofía y Pablo en la calle?', options: ['Desde enero', 'Desde el verano', 'Desde hace cinco años', 'No lo dice'], correctAnswer: 'Desde enero', explanation: '"Wij wonen sinds januari…"' },
        { id: 'm1l2lz-3', type: 'multiple_choice', prompt: '¿En qué número viven?', options: ['En el 12', 'En el 2', 'En el 20', 'En el 21'], correctAnswer: 'En el 12', explanation: '"Op nummer 12." Los números sueltos caen siempre en el examen.' },
        { id: 'm1l2lz-4', type: 'multiple_choice', prompt: '¿De dónde es Sofía?', options: ['De Chile', 'De España', 'De Colombia', 'De Argentina'], correctAnswer: 'De Chile', explanation: '"Ik kom uit Chili": quien escribe esa frase es Sofía. Pablo es el español.' },
        { id: 'm1l2lz-5', type: 'multiple_choice', prompt: '¿Cómo es Luna?', options: ['Una gata toda negra', 'Un perro negro', 'Una gata blanca', 'Un gato con manchas'], correctAnswer: 'Una gata toda negra', explanation: '"Wij hebben een kat. Zij heet Luna en zij is helemaal zwart."' },
        { id: 'm1l2lz-6', type: 'fill_blank', prompt: 'Luna loopt graag buiten. Ziet u ___?', correctAnswer: 'haar', hint: 'A ella', explanation: 'Zij (ella) se convierte en haar cuando es el complemento: la ve a ELLA.' },
        { id: 'm1l2lz-7', type: 'multiple_choice', prompt: '¿Qué hay que hacer si ves a Luna en tu jardín?', options: ['Llamar al timbre', 'Llamar por teléfono', 'Darle de comer', 'Dejarla ahí'], correctAnswer: 'Llamar al timbre', explanation: '"Belt u dan even aan." Aanbellen = llamar al timbre.' },
        { id: 'm1l2lz-8', type: 'multiple_choice', prompt: '¿Por qué se les pueden dejar los paquetes?', options: ['Porque Pablo está en casa todo el día', 'Porque tienen un buzón grande', 'Porque Sofía no trabaja', 'Porque el cartero los conoce'], correctAnswer: 'Porque Pablo está en casa todo el día', explanation: '"Pablo werkt thuis. Hij is overdag altijd binnen."' },
        { id: 'm1l2lz-9', type: 'fill_blank', prompt: '___ leren Nederlands. (nosotros)', correctAnswer: 'Wij', alsoAccept: ['We'], hint: 'El pronombre de "nosotros"', explanation: 'Wij (o "we" en el día a día) = nosotros.' },
        { id: 'm1l2lz-10', type: 'multiple_choice', prompt: '¿Qué les piden a los vecinos al final?', options: ['Que les hablen despacio', 'Que no hagan ruido', 'Que les enseñen neerlandés', 'Que cuiden a la gata'], correctAnswer: 'Que les hablen despacio', explanation: '"Praat u langzaam met ons? Dan begrijpen wij u beter."' },
        { id: 'm1l2lz-11', type: 'true_false', prompt: 'Sofía y Pablo ya hablan bien neerlandés.', correctAnswer: 'falso', explanation: 'Dicen "wij leren Nederlands" y piden que les hablen despacio.' },
        { id: 'm1l2lz-12', type: 'fill_blank', prompt: 'Pablo ___ thuis. (trabajar, él)', correctAnswer: 'werkt', hint: 'werken → con hij, raíz + t', explanation: 'Con hij / zij / het el verbo lleva -t.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm1d2',
        title: 'Wie is wie?',
        context: 'De tweede afspraak. Anna en David praten over Diego, een vriend van David, en over hun werk. Let op de woordjes ik, jij, hij, zij, wij en jullie.',
        lines: [
          { id: 'm1d2-1', speaker: 'Anna', dutch: 'Hoi David! Hoe is het met je?', spanish: '¡Hola David! ¿Cómo estás?' },
          { id: 'm1d2-2', speaker: 'David', dutch: 'Met mij gaat het goed. En met jou?', spanish: 'Yo estoy bien. ¿Y tú?' },
          { id: 'm1d2-3', speaker: 'Anna', dutch: 'Ook goed. Ben je alleen?', spanish: 'Yo también bien. ¿Estás solo?' },
          // "mijn vriend" en boca de un hombre hablando de otro hombre se lee
          // como "mi novio" la mitad de las veces. "Een vriend van mij" no
          // tiene esa lectura, y es justo el matiz que la lección 1 del módulo
          // 2 explica con "mijn vriendin" / "een vriendin".
          { id: 'm1d2-4', speaker: 'David', dutch: 'Nee, een vriend van mij komt ook. Hij heet Diego en hij is er zo.', spanish: 'No, viene también un amigo mío. Se llama Diego y llega enseguida.' },
          { id: 'm1d2-5', speaker: 'Anna', dutch: 'Wat voor werk doet hij?', spanish: '¿En qué trabaja él?' },
          { id: 'm1d2-6', speaker: 'David', dutch: 'Hij is schilder. En jij? Wat voor werk doe je?', spanish: 'Es pintor. ¿Y tú? ¿En qué trabajas?' },
          { id: 'm1d2-7', speaker: 'Anna', dutch: 'Ik ben arts.', spanish: 'Soy médica.' },
          { id: 'm1d2-8', speaker: 'David', dutch: 'Werk je vandaag?', spanish: '¿Trabajas hoy?' },
          { id: 'm1d2-9', speaker: 'Anna', dutch: 'Nee, vandaag niet. Mijn zus werkt wel.', spanish: 'No, hoy no. Mi hermana sí trabaja.' },
          { id: 'm1d2-10', speaker: 'David', dutch: 'Is zij ook arts?', spanish: '¿Ella también es médica?' },
          { id: 'm1d2-11', speaker: 'Anna', dutch: 'Nee, zij is lerares. Maar ze is nu thuis. Ze heeft griep.', spanish: 'No, ella es profesora. Pero ahora está en casa. Tiene gripe.' },
          { id: 'm1d2-12', speaker: 'David', dutch: 'O, wat jammer.', spanish: 'Ay, qué pena.' },
          // Aquí había un camarero: una tercera voz en un diálogo de dos, que
          // el reproductor leía con la voz de David (solo hay dos voces, A y
          // B). El "u" formal, que era lo que el camarero venía a enseñar, se
          // queda: ahora lo pregunta David y lo explica Anna.
          { id: 'm1d2-13', speaker: 'David', dutch: 'De ober komt eraan. Wat neem jij?', spanish: 'Ya viene el camarero. ¿Tú qué tomas?' },
          { id: 'm1d2-14', speaker: 'Anna', dutch: 'Vraag jij het maar. Jij oefent, ik luister.', spanish: 'Pregunta tú. Tú practicas, yo escucho.' },
          { id: 'm1d2-15', speaker: 'David', dutch: 'Oké. Voor mij een koffie. En voor jou?', spanish: 'Vale. Para mí un café. ¿Y para ti?' },
          { id: 'm1d2-16', speaker: 'Anna', dutch: 'Voor mij een thee, graag.', spanish: 'Para mí un té, por favor.' },
          { id: 'm1d2-17', speaker: 'David', dutch: 'Wij drinken hier elke week koffie en thee.', spanish: 'Nosotros tomamos aquí café y té todas las semanas.' },
          { id: 'm1d2-18', speaker: 'Anna', dutch: 'Ja, gezellig!', spanish: '¡Sí, qué bien!' },
        ],
      },
      exercises: [
        { id: 'm1d2q-1', type: 'multiple_choice', prompt: '¿Quién viene con David?', options: ['Su amigo Diego', 'Su hermana', 'Su vecino', 'Nadie'], correctAnswer: 'Su amigo Diego', explanation: '"een vriend van mij komt ook. Hij heet Diego".' },
        { id: 'm1d2q-2', type: 'multiple_choice', prompt: '¿A qué se dedica Diego?', options: ['Es pintor', 'Es médico', 'Es profesor', 'Es camarero'], correctAnswer: 'Es pintor', explanation: '"Hij is schilder".' },
        { id: 'm1d2q-3', type: 'multiple_choice', prompt: '¿A qué se dedica Anna?', options: ['Es médica', 'Es profesora', 'Es pintora', 'Es camarera'], correctAnswer: 'Es médica', explanation: '"Ik ben arts".' },
        { id: 'm1d2q-4', type: 'multiple_choice', prompt: '¿A qué se dedica la hermana de Anna?', options: ['Es profesora', 'Es médica', 'Es pintora', 'No trabaja'], correctAnswer: 'Es profesora', explanation: '"zij is lerares".' },
        { id: 'm1d2q-5', type: 'multiple_choice', prompt: '¿Por qué está en casa la hermana?', options: ['Tiene gripe', 'Está de vacaciones', 'No tiene trabajo', 'Espera a alguien'], correctAnswer: 'Tiene gripe', explanation: '"Ze heeft griep".' },
        { id: 'm1d2q-6', type: 'true_false', prompt: 'Anna trabaja hoy.', correctAnswer: 'falso', explanation: '"Nee, vandaag niet".' },
        { id: 'm1d2q-7', type: 'multiple_choice', prompt: '¿Quién va a pedir?', options: ['David', 'Anna', 'Los dos a la vez', 'Nadie, ya han pedido'], correctAnswer: 'David', explanation: '"Vraag jij het maar. Jij oefent, ik luister."' },
        { id: 'm1d2q-8', type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre "jij" y "u"?', options: ['u es la forma formal', 'Son lo mismo', 'u es plural', 'jij solo se usa por escrito'], correctAnswer: 'u es la forma formal', explanation: '"U" es el trato formal, con quien no conoces; entre amigos, "jij" o "je".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l2e-1',  type: 'multiple_choice', prompt: '¿Qué pronombre usas para "usted"?', options: ['u', 'jij', 'je', 'jullie'], correctAnswer: 'u', explanation: '"U" es el tratamiento formal, en singular y en plural.' },
        { id: 'm1l2e-2',  type: 'multiple_choice', prompt: '"Zij zijn broer en zus.": ¿quiénes son "zij"?', options: ['Ellos', 'Ella', 'Nosotros', 'Vosotros'], correctAnswer: 'Ellos', explanation: 'El verbo en plural (zijn) te dice que "zij" = ellos, no ella.' },
        { id: 'm1l2e-3',  type: 'multiple_choice', prompt: '¿Cuál es la forma DÉBIL de "wij"?', options: ['we', 'wij', 'ze', 'je'], correctAnswer: 'we', explanation: 'wij → we. La débil es la normal en conversación.' },
        { id: 'm1l2e-4',  type: 'multiple_choice', prompt: '¿Cómo te diriges a VARIAS personas de manera formal?', options: ['u', 'jullie', 'zij', 'wij'], correctAnswer: 'u', explanation: 'No existe un "ustedes": se usa "u" también en plural.' },
        // ── Verdadero / Falso ──
        { id: 'm1l2e-5',  type: 'true_false', prompt: 'En neerlandés casi siempre hay que decir el pronombre (el sujeto).', correctAnswer: 'verdadero', explanation: 'A diferencia del español, el sujeto casi nunca se omite: Ik ben docent.' },
        { id: 'm1l2e-6',  type: 'true_false', prompt: '"Het regent" significa "él llueve".', correctAnswer: 'falso', explanation: '"Het" es impersonal: Het regent = llueve. La frase neerlandesa necesita un sujeto.' },
        { id: 'm1l2e-7',  type: 'true_false', prompt: 'La forma débil (je, we, ze) es la más frecuente al hablar.', correctAnswer: 'verdadero', explanation: 'La fuerte (jij, wij, zij) se reserva para énfasis o contraste.' },
        // ── Completar ──
        { id: 'm1l2e-8',  type: 'fill_blank', prompt: '___ bent musicus. (tú, con énfasis)', correctAnswer: 'Jij', hint: 'Forma fuerte de "tú"' },
        { id: 'm1l2e-9',  type: 'fill_blank', prompt: '___ regent vandaag. (impersonal)', correctAnswer: 'Het', hint: 'El pronombre del clima' },
        { id: 'm1l2e-10', type: 'fill_blank', prompt: 'Kijk! ___ zijn schilders. (ellos)', correctAnswer: 'zij', alsoAccept: ['ze'], hint: 'El mismo pronombre que "ella", pero con verbo en plural' },
        { id: 'm1l2e-11', type: 'fill_blank', prompt: 'Drinken ___ koffie? (vosotros)', correctAnswer: 'jullie', hint: 'Segunda persona del plural' },
        // ── Ordenar frases ──
        { id: 'm1l2e-12', type: 'order_sentence', prompt: 'Ordena: "Ella es médica."', options: ['Zij', 'is', 'arts'], correctAnswer: 'Zij is arts' },
        { id: 'm1l2e-13', type: 'order_sentence', prompt: 'Ordena: "¿Estáis listos?"', options: ['Zijn', 'jullie', 'klaar?'], correctAnswer: 'Zijn jullie klaar?' },
        { id: 'm1l2e-14', type: 'order_sentence', prompt: 'Ordena: "Nosotras vamos a Amberes."', options: ['Wij', 'gaan', 'naar', 'Antwerpen'], correctAnswer: 'Wij gaan naar Antwerpen' },
        // ── Sopa de letras ──
        { id: 'm1l2e-15', type: 'word_scramble', prompt: '¿Cómo se dice "vosotros"?', correctAnswer: 'jullie', hint: 'vosotros / vosotras' },
        // ── Letras que faltan ──
        { id: 'm1l2e-16', type: 'letter_dash', prompt: 'Completa: "en casa"', correctAnswer: 'thuis', hint: 'Ben je …?' },
        { id: 'm1l2e-17', type: 'letter_dash', prompt: 'Completa: "hoy"', correctAnswer: 'vandaag', hint: 'Ze werkt … (hoy)' },
        // ── Unir parejas ──
        { id: 'm1l2e-18', type: 'match_pairs', prompt: 'Une cada pronombre con su traducción', correctAnswer: '', pairs: [
          { left: 'ik', right: 'yo' },
          { left: 'jij', right: 'tú' },
          { left: 'u', right: 'usted' },
          { left: 'hij', right: 'él' },
          { left: 'wij', right: 'nosotros' },
          { left: 'jullie', right: 'vosotros' },
        ] },
        { id: 'm1l2e-19', type: 'match_pairs', prompt: 'Une cada frase con su traducción', correctAnswer: '', pairs: [
          { left: 'Ben je thuis?', right: '¿Estás en casa?' },
          { left: 'Ik heb een kat', right: 'Tengo un gato' },
          { left: 'We gaan naar huis', right: 'Vamos a casa' },
          { left: 'Ze werkt vandaag', right: 'Ella trabaja hoy' },
          { left: 'Heeft hij griep?', right: '¿Tiene él gripe?' },
        ] },
        // ── Emoji ──
        { id: 'm1l2e-20', type: 'emoji_choice', prompt: '"Ik ben thuis" = estoy en casa. ¿Qué emoji va con "thuis"?', options: ['🏠', '🚗', '🏖️', '🏢'], correctAnswer: '🏠', explanation: 'Ojo: la casa en sí es "het huis". "Thuis" es estar EN casa: "Ik ben thuis" (estoy en casa), "Ben je thuis?" (¿estás en casa?).' },
        { id: 'm1l2e-21', type: 'emoji_choice', prompt: '¿Qué emoji representa "de griep"?', options: ['🤒', '😀', '🎉', '🍎'], correctAnswer: '🤒', explanation: '"De griep" = la gripe.' },
        // ── El intruso ──
        { id: 'm1l2e-22', type: 'odd_one_out', prompt: '¿Cuál NO es un pronombre?', options: ['ik', 'jij', 'hij', 'arts'], correctAnswer: 'arts', explanation: '"De arts" (el médico) es una profesión, no un pronombre.' },
        { id: 'm1l2e-23', type: 'odd_one_out', prompt: '¿Cuál es la forma FUERTE (las otras son débiles)?', options: ['je', 'we', 'ze', 'wij'], correctAnswer: 'wij', explanation: '"Wij" es la forma fuerte; je, we y ze son débiles.' },
        // ── Escribir ──
        { id: 'm1l2e-24', type: 'write_answer', prompt: 'Escribe la forma débil de "jij"', correctAnswer: 'je', hint: 'Dos letras' },
        { id: 'm1l2e-25', type: 'write_answer', prompt: 'Escribe en neerlandés: "Ella es médica" (forma fuerte)', correctAnswer: 'Zij is arts', hint: 'Empieza con la forma fuerte' },
        // ── Escuchar ──
        { id: 'm1l2e-26', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Zij is ingenieur"', options: ['Zij is ingenieur', 'Zij zijn ingenieurs', 'Hij is ingenieur', 'Wij zijn ingenieurs'], correctAnswer: 'Zij is ingenieur' },
        { id: 'm1l2e-27', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Ben je thuis?"', options: ['Ben je thuis?', 'Ben jij thuis?', 'Is ze thuis?', 'Zijn ze thuis?'], correctAnswer: 'Ben je thuis?' },
        { id: 'm1l2e-28', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij gaan naar Antwerpen"', options: ['Nosotras', 'vamos', 'a', 'Amberes', 'casa', 'Ellos'], correctAnswer: 'Nosotras vamos a Amberes' },
        { id: 'm1l2e-29', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik heb een kat"', options: ['Tengo', 'un', 'gato', 'perro', 'Ella', 'tiene'], correctAnswer: 'Tengo un gato' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l2e-33', type: 'listen_translate', prompt: 'Escucha y traduce: "Zij is arts"', options: ['Ella', 'es', 'médica', 'Él', 'pintor', 'está'], correctAnswer: 'Ella es médica' },
        { id: 'm1l2e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "Jullie drinken koffie"', options: ['Vosotros', 'tomáis', 'café', 'Nosotros', 'bebemos', 'té'], correctAnswer: 'Vosotros tomáis café' },
        { id: 'm1l2e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Ze werkt vandaag"', options: ['Ella', 'trabaja', 'hoy', 'Ellos', 'mañana', 'estudian'], correctAnswer: 'Ella trabaja hoy' },
        { id: 'm1l2e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij gaan naar huis"', options: ['Nosotros', 'vamos', 'a', 'casa', 'Ellas', 'vienen', 'trabajo'], correctAnswer: 'Nosotros vamos a casa' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────── */

const m1_les3: Lesson = {
  id: 'les-3-werkwoorden',
  moduleId: 'over-jou',
  title: 'Les 3 — Grammatica | De werkwoorden',
  subtitle: 'Los verbos regulares en presente',
  order: 3,
  learningObjective: 'Conjugar verbos regulares en presente: encontrar la raíz y aplicar raíz / raíz+t / infinitivo',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'De werkwoorden',
      intro: 'En español los verbos tienen muchas formas (hablo, hablas, habla, hablamos…). En neerlandés es mucho más fácil: hoy aprendes UN patrón que sirve para casi todos los verbos regulares.',
      objectives: [
        'Encontrar la raíz de un verbo (infinitivo − "-en")',
        'Conjugar en presente: raíz / raíz + t / infinitivo',
        'Aplicar la regla de doblar la vocal (wonen → woon)',
      ],
      sections: [
        {
          heading: '🔍 Paso 1: la raíz',
          body: 'El infinitivo (la forma del diccionario) casi siempre termina en **-en**: *werken* (trabajar), *wonen* (vivir), *leren* (aprender). Para conjugar, primero quitamos ese **-en** y nos queda la raíz. La fórmula: **infinitivo − en = raíz**.',
          items: [
            { nl: 'werken → werk', es: 'trabajar' },
            { nl: 'denken → denk', es: 'pensar' },
            { nl: 'helpen → help', es: 'ayudar' },
          ],
        },
        {
          heading: '📐 Paso 2: solo tres formas',
          body: 'En presente solo existen TRES formas:',
          items: [
            { nl: 'ik werk', es: 'raíz (yo)' },
            { nl: 'jij / hij / zij werkt', es: 'raíz + t (tú, él, ella)' },
            { nl: 'wij / jullie / zij werken', es: 'infinitivo (todo el plural)' },
          ],
        },
        {
          heading: '✍️ La regla ortográfica: doblar la vocal',
          body: 'Con algunos verbos, la vocal de la raíz se escribe doble para mantener la misma pronunciación:',
          items: [
            { nl: 'wonen → ik woon', es: 'vivir' },
            { nl: 'leren → ik leer', es: 'aprender' },
            { nl: 'koken → ik kook', es: 'cocinar' },
            { nl: 'maken → ik maak', es: 'hacer' },
            { nl: 'vragen → ik vraag', es: 'preguntar' },
          ],
        },
        {
          heading: '❓ En preguntas: la -t desaparece con je/jij',
          body: 'Cuando el verbo va DELANTE de je/jij (en preguntas), pierde la -t: *Jij belt mij* pero **Bel je mij?** (¿me llamas?).',
        },
      ],
      tip: 'La fórmula mágica: **infinitivo − en = raíz**. Luego: ik = raíz · jij/hij/zij = raíz + t · plural = infinitivo. Y en preguntas con "je/jij" la -t desaparece: **Bel je mij?**',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm1l3v-werken',   dutch: 'werken',   spanish: 'trabajar',            article: null, emoji: '💼', color: '#1D0084', exampleNl: 'Hij werkt veel.',            exampleEs: 'Él trabaja mucho.',              category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-leren',    dutch: 'leren',    spanish: 'aprender',            article: null, emoji: '📖', color: '#025dc7', exampleNl: 'Jij leert snel!',            exampleEs: '¡Tú aprendes rápido!',           category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-spreken',  dutch: 'spreken',  spanish: 'hablar',              article: null, emoji: '🗣️', color: '#0b4db5', exampleNl: 'Ik spreek een beetje Nederlands.', exampleEs: 'Hablo un poco de neerlandés.', category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-studeren', dutch: 'studeren', spanish: 'estudiar',            article: null, emoji: '🎓', color: '#0a3d9e', exampleNl: 'Zij studeert in Leiden.',    exampleEs: 'Ella estudia en Leiden.',        category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-denken',   dutch: 'denken',   spanish: 'pensar',              article: null, emoji: '💭', color: '#1440a0', exampleNl: 'Ik denk aan mijn familie.',  exampleEs: 'Pienso en mi familia.',          category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-helpen',   dutch: 'helpen',   spanish: 'ayudar',              article: null, emoji: '🤲', color: '#0d5bbf', exampleNl: 'Je helpt een vriend.',       exampleEs: 'Ayudas a un amigo.',             category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-wachten',  dutch: 'wachten',  spanish: 'esperar',             article: null, emoji: '⏳', color: '#1D0084', exampleNl: 'Ik wacht op de bus.',        exampleEs: 'Estoy esperando el autobús.',    category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-bellen',   dutch: 'bellen',   spanish: 'llamar (por teléfono)', article: null, emoji: '📞', color: '#025dc7', exampleNl: 'Ze bellen morgen.',        exampleEs: 'Llaman mañana.',                 category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-maken',    dutch: 'maken',    spanish: 'hacer',               article: null, emoji: '🛠️', color: '#0b4db5', exampleNl: 'Ik maak een foto.',          exampleEs: 'Hago una foto.',                 category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm1l3v-vragen',   dutch: 'vragen',   spanish: 'preguntar',           article: null, emoji: '❓', color: '#0a3d9e', exampleNl: 'Ik vraag het aan Anna.',     exampleEs: 'Se lo pregunto a Anna.',         category: 'werkwoorden', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l3p-1',  dutch: 'Je werkt morgen.',         spanish: 'Trabajas mañana.',               context: 'Trabajo' },
        { id: 'm1l3p-2',  dutch: 'Hij werkt veel.',          spanish: 'Él trabaja mucho.',              context: 'Trabajo' },
        { id: 'm1l3p-3',  dutch: 'We werken samen.',         spanish: 'Trabajamos juntos.',             context: 'Trabajo' },
        { id: 'm1l3p-4',  dutch: 'Ze werkt in een kantoor.', spanish: 'Ella trabaja en una oficina.',   context: 'Trabajo' },
        { id: 'm1l3p-5',  dutch: 'Jij leert snel!',          spanish: '¡Tú aprendes rápido!',           context: 'Aprender' },
        { id: 'm1l3p-6',  dutch: 'Hij leert thuis.',         spanish: 'Él aprende en casa.',            context: 'Aprender' },
        { id: 'm1l3p-7',  dutch: 'Jullie leren samen.',      spanish: 'Vosotros aprendéis juntos.',     context: 'Aprender' },
        { id: 'm1l3p-8',  dutch: 'Je helpt een vriend.',     spanish: 'Ayudas a un amigo.',             context: 'Ayudar' },
        { id: 'm1l3p-9',  dutch: 'Hij helpt op school.',     spanish: 'Él ayuda en la escuela.',        context: 'Ayudar' },
        { id: 'm1l3p-10', dutch: 'We helpen samen.',         spanish: 'Ayudamos juntos.',               context: 'Ayudar' },
        { id: 'm1l3p-11', dutch: 'Ik wacht op de bus.',      spanish: 'Estoy esperando el autobús.',    context: 'Cotidiano' },
        { id: 'm1l3p-12', dutch: 'We wachten buiten.',       spanish: 'Esperamos fuera.',               context: 'Cotidiano' },
        { id: 'm1l3p-13', dutch: 'Ze bellen morgen.',        spanish: 'Llaman mañana.',                 context: 'Teléfono' },
        { id: 'm1l3p-14', dutch: 'Bel je mij?',              spanish: '¿Me llamas?',                    context: 'Teléfono' },
      ],
    },
    {
      // Texto informativo, no la anécdota de antes. El anterior ("Een dag vol
      // werkwoorden") terminaba diciendo en voz alta "zo oefent David alle
      // werkwoorden van deze les": el texto se delataba como ejercicio. Aquí
      // los verbos regulares en tercera persona salen solos, porque un texto
      // sobre quién trabaja dónde y a qué hora no se puede escribir sin ellos.
      type: 'lezen',
      title: 'Werken in Nederland',
      textNl: `In Nederland werken meer dan negen miljoen mensen.

De meeste mensen werken van maandag tot vrijdag. Ze beginnen om negen uur en ze stoppen om vijf uur.

Maar niet iedereen werkt zo. In een ziekenhuis werken mensen ook 's nachts. In een winkel werken mensen ook op zaterdag. In een restaurant werken mensen 's avonds.

Thuis werken
Steeds meer mensen werken thuis. Ze werken met een computer. Ze reizen niet met de trein of met de auto. Thuis werken kost minder tijd en minder geld.

Vier dagen per week
Veel mensen in Nederland werken niet vijf dagen, maar vier dagen. In andere landen doen weinig mensen dat. Nederland is nummer één in Europa.`,
      textEs: `En Países Bajos trabajan más de nueve millones de personas.

La mayoría trabaja de lunes a viernes. Empiezan a las nueve y paran a las cinco.

Pero no todo el mundo trabaja así. En un hospital la gente trabaja también de noche. En una tienda la gente trabaja también el sábado. En un restaurante la gente trabaja por la noche.

Trabajar en casa
Cada vez más gente trabaja en casa. Trabajan con un ordenador. No viajan ni en tren ni en coche. Trabajar en casa cuesta menos tiempo y menos dinero.

Cuatro días por semana
Mucha gente en Países Bajos no trabaja cinco días, sino cuatro. En otros países eso lo hace poca gente. Países Bajos es el número uno de Europa.`,
      exercises: [
        { id: 'm1l3lz-1', type: 'multiple_choice', prompt: '¿Cuánta gente trabaja en Países Bajos?', options: ['Más de nueve millones', 'Nueve mil', 'Cinco millones', 'No lo dice'], correctAnswer: 'Más de nueve millones', explanation: '"meer dan negen miljoen mensen".' },
        { id: 'm1l3lz-2', type: 'multiple_choice', prompt: '¿A qué hora empieza a trabajar la mayoría?', options: ['A las nueve', 'A las cinco', 'A las once', 'A las ocho'], correctAnswer: 'A las nueve', explanation: '"Ze beginnen om negen uur."' },
        { id: 'm1l3lz-3', type: 'multiple_choice', prompt: '¿A qué hora paran?', options: ['A las cinco', 'A las nueve', 'A las seis', 'A las cuatro'], correctAnswer: 'A las cinco', explanation: '"ze stoppen om vijf uur".' },
        { id: 'm1l3lz-4', type: 'multiple_choice', prompt: '¿Dónde se trabaja también de noche?', options: ['En un hospital', 'En una tienda', 'En una escuela', 'En una oficina'], correctAnswer: 'En un hospital', explanation: '"In een ziekenhuis werken mensen ook \'s nachts."' },
        { id: 'm1l3lz-5', type: 'multiple_choice', prompt: '¿Dónde se trabaja también el sábado?', options: ['En una tienda', 'En un hospital', 'En un banco', 'En una escuela'], correctAnswer: 'En una tienda', explanation: '"In een winkel werken mensen ook op zaterdag."' },
        { id: 'm1l3lz-6', type: 'true_false', prompt: 'Cada vez menos gente trabaja en casa.', correctAnswer: 'falso', explanation: '"Steeds meer mensen werken thuis": steeds meer = cada vez más, no cada vez menos.' },
        { id: 'm1l3lz-7', type: 'multiple_choice', prompt: '¿Por qué trabajar en casa cuesta menos?', options: ['Porque no hay que viajar', 'Porque se trabaja menos', 'Porque el ordenador es gratis', 'Porque se empieza más tarde'], correctAnswer: 'Porque no hay que viajar', explanation: 'No usan tren ni coche: "Thuis werken kost minder tijd en minder geld."' },
        { id: 'm1l3lz-8', type: 'multiple_choice', prompt: '¿Cuántos días por semana trabaja mucha gente en Países Bajos?', options: ['Cuatro', 'Cinco', 'Seis', 'Tres'], correctAnswer: 'Cuatro', explanation: '"niet vijf dagen, maar vier dagen". Es de las cosas más neerlandesas que hay.' },
        { id: 'm1l3lz-9', type: 'fill_blank', prompt: 'Ze ___ met een computer. (trabajar, ellos)', correctAnswer: 'werken', hint: 'plural: el verbo va entero', explanation: 'Con zij / wij / jullie el verbo va en infinitivo: werken.' },
        { id: 'm1l3lz-10', type: 'fill_blank', prompt: 'Steeds meer mensen ___ thuis. (trabajar)', correctAnswer: 'werken', hint: '"mensen" es plural' },
        { id: 'm1l3lz-11', type: 'fill_blank', prompt: 'Ze ___ om negen uur. (empezar)', correctAnswer: 'beginnen', hint: 'plural, verbo entero' },
        { id: 'm1l3lz-12', type: 'true_false', prompt: 'En otros países también hay mucha gente que trabaja cuatro días.', correctAnswer: 'falso', explanation: '"In andere landen doen weinig mensen dat."' },
      ],
    },
    {
      // Diálogo basado en el del profe (presentación de la lección 3), bajado
      // a A0. La versión anterior era Anna recitando "ik werk, jij werkt, hij
      // werkt" a alguien que ya conjugaba en cada frase: no sonaba a nadie.
      type: 'dialogue',
      dialogue: {
        id: 'm1d3',
        title: 'Samen leren is leuker',
        context: 'David zit in het café met zijn huiswerk. Anna komt binnen. Let op de werkwoorden: studeren, leren, helpen en bellen.',
        lines: [
          { id: 'm1d3-1', speaker: 'Anna', dutch: 'Hoi David!', spanish: '¡Hola David!' },
          { id: 'm1d3-2', speaker: 'David', dutch: 'Hé, hoi Anna!', spanish: '¡Ey, hola Anna!' },
          { id: 'm1d3-3', speaker: 'Anna', dutch: 'Ben je hier al lang?', spanish: '¿Llevas mucho aquí?' },
          { id: 'm1d3-4', speaker: 'David', dutch: 'Nee, ik ben er net. Wil je koffie?', spanish: 'No, acabo de llegar. ¿Quieres café?' },
          { id: 'm1d3-5', speaker: 'Anna', dutch: 'Ik wil graag een groene thee. Wat ben je aan het doen?', spanish: 'Yo quiero un té verde. ¿Qué estás haciendo?' },
          { id: 'm1d3-6', speaker: 'David', dutch: 'Ik studeer. Ik leer elke dag.', spanish: 'Estudio. Aprendo todos los días.' },
          { id: 'm1d3-7', speaker: 'Anna', dutch: 'Wat goed! Heb je hulp nodig met je huiswerk?', spanish: '¡Qué bien! ¿Necesitas ayuda con los deberes?' },
          { id: 'm1d3-8', speaker: 'David', dutch: 'Ja, graag. In de les gaat het soms zo snel.', spanish: 'Sí, por favor. En clase a veces va muy rápido.' },
          { id: 'm1d3-9', speaker: 'Anna', dutch: 'Dat snap ik. Wat moet je deze week leren?', spanish: 'Lo entiendo. ¿Qué tienes que aprender esta semana?' },
          { id: 'm1d3-10', speaker: 'David', dutch: 'De werkwoorden. Ik maak nog veel fouten.', spanish: 'Los verbos. Todavía cometo muchos errores.' },
          { id: 'm1d3-11', speaker: 'Anna', dutch: 'Oké, ik help je. Dan leren we samen, dat is leuker.', spanish: 'Vale, te ayudo. Así aprendemos juntos, que es más divertido.' },
          { id: 'm1d3-12', speaker: 'David', dutch: 'Veel leuker! Fijn dat je me helpt.', spanish: '¡Mucho más! Qué bien que me ayudes.' },
          { id: 'm1d3-13', speaker: 'Anna', dutch: 'Graag gedaan. Ik geef graag les.', spanish: 'De nada. Me gusta dar clase.' },
          { id: 'm1d3-14', speaker: 'David', dutch: 'Haha! Ik heb geluk met jou.', spanish: '¡Jaja! Tengo suerte contigo.' },
          { id: 'm1d3-15', speaker: 'Anna', dutch: 'Zo, dat was een uur hard werken!', spanish: '¡Hala, una hora de trabajo duro!' },
          { id: 'm1d3-16', speaker: 'David', dutch: 'Ja, ik ben moe. Ik ga naar huis. Ik bel je morgen.', spanish: 'Sí, estoy cansado. Me voy a casa. Te llamo mañana.' },
          { id: 'm1d3-17', speaker: 'Anna', dutch: 'Dat is goed. Tot morgen!', spanish: 'Vale. ¡Hasta mañana!' },
        ],
      },
      exercises: [
        { id: 'm1d3q-1', type: 'multiple_choice', prompt: '¿Lleva David mucho tiempo en el café?', options: ['No, acaba de llegar', 'Sí, una hora', 'Sí, media hora', 'No lo dice'], correctAnswer: 'No, acaba de llegar', explanation: '"Ik ben er net" = acabo de llegar.' },
        { id: 'm1d3q-2', type: 'multiple_choice', prompt: '¿Qué quiere tomar Anna?', options: ['Un té verde', 'Un café', 'Un agua', 'Nada'], correctAnswer: 'Un té verde', explanation: '"Ik wil graag een groene thee".' },
        { id: 'm1d3q-3', type: 'multiple_choice', prompt: '¿Qué está haciendo David?', options: ['Estudiar', 'Trabajar', 'Leer el periódico', 'Esperar a Diego'], correctAnswer: 'Estudiar', explanation: '"Ik studeer. Ik leer elke dag".' },
        { id: 'm1d3q-4', type: 'multiple_choice', prompt: '¿Qué tiene que aprender David esta semana?', options: ['Los verbos', 'Los números', 'El alfabeto', 'Los colores'], correctAnswer: 'Los verbos', explanation: '"De werkwoorden. Ik maak nog veel fouten".' },
        { id: 'm1d3q-5', type: 'multiple_choice', prompt: '¿Por qué le cuesta la clase a David?', options: ['Va muy rápido', 'Es muy larga', 'Es en inglés', 'Hay mucha gente'], correctAnswer: 'Va muy rápido', explanation: '"In de les gaat het soms zo snel".' },
        { id: 'm1d3q-6', type: 'true_false', prompt: 'A Anna no le gusta dar clase.', correctAnswer: 'falso', explanation: '"Ik geef graag les": le gusta.' },
        { id: 'm1d3q-7', type: 'fill_blank', prompt: 'Heb je hulp ___? (¿necesitas ayuda?)', correctAnswer: 'nodig', hint: 'va al final de la pregunta', explanation: '"Hulp nodig hebben" = necesitar ayuda. El "nodig" se va al final.' },
        { id: 'm1d3q-8', type: 'multiple_choice', prompt: 'Anna pregunta "Wat ben je aan het doen?". ¿Cómo dirías "estoy estudiando" con esa misma estructura?', options: ['Ik ben aan het studeren', 'Ik studeer aan', 'Ik ben studeren', 'Ik aan het studeer'], correctAnswer: 'Ik ben aan het studeren', explanation: 'zijn + aan het + infinitivo: lo que estás haciendo ahora mismo.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l3e-1',  type: 'multiple_choice', prompt: '¿Cuál es la raíz de "werken"?', options: ['werk', 'werken', 'werkt', 'wer'], correctAnswer: 'werk', explanation: 'Infinitivo − en = raíz: werken − en = werk.' },
        { id: 'm1l3e-2',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta con "hij"?', options: ['hij werkt', 'hij werk', 'hij werken', 'hij werkent'], correctAnswer: 'hij werkt', explanation: 'jij/hij/zij = raíz + t → werkt.' },
        { id: 'm1l3e-3',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta con "jullie"?', options: ['jullie werken', 'jullie werkt', 'jullie werk', 'jullie werkens'], correctAnswer: 'jullie werken', explanation: 'Todo el plural usa el infinitivo: werken.' },
        { id: 'm1l3e-4',  type: 'multiple_choice', prompt: '¿Cuál es la pregunta correcta?', options: ['Bel je mij?', 'Belt je mij?', 'Bellen je mij?', 'Belt jij mij?'], correctAnswer: 'Bel je mij?', explanation: 'Cuando el verbo va delante de je/jij, pierde la -t.' },
        // ── Verdadero / Falso ──
        { id: 'm1l3e-5',  type: 'true_false', prompt: 'Con "wij" se usa el infinitivo del verbo.', correctAnswer: 'verdadero', explanation: 'Wij/jullie/zij (plural) → infinitivo: wij werken.' },
        { id: 'm1l3e-6',  type: 'true_false', prompt: '"Ik werkt" es correcto.', correctAnswer: 'falso', explanation: 'Con "ik" va la raíz sin -t: ik werk.' },
        { id: 'm1l3e-7',  type: 'true_false', prompt: 'La raíz de "wonen" es "won".', correctAnswer: 'falso', explanation: 'La vocal se dobla para mantener la pronunciación: wonen → woon.' },
        // ── Completar ──
        { id: 'm1l3e-8',  type: 'fill_blank', prompt: 'Hij ___ veel. (trabajar)', correctAnswer: 'werkt', hint: 'raíz + t' },
        { id: 'm1l3e-9',  type: 'fill_blank', prompt: 'Jullie ___ samen. (aprender)', correctAnswer: 'leren', hint: 'Plural → infinitivo' },
        { id: 'm1l3e-10', type: 'fill_blank', prompt: 'Ik ___ op de bus. (esperar)', correctAnswer: 'wacht', hint: 'wachten → raíz' },
        { id: 'm1l3e-11', type: 'fill_blank', prompt: 'Ze ___ morgen. (llamar, ellos)', correctAnswer: 'bellen', hint: 'Plural → infinitivo' },
        { id: 'm1l3e-12', type: 'fill_blank', prompt: 'Zij ___ in een kantoor. (trabajar, ella)', correctAnswer: 'werkt', hint: 'raíz + t' },
        // ── Ordenar frases ──
        { id: 'm1l3e-13', type: 'order_sentence', prompt: 'Ordena: "Trabajamos juntos."', options: ['We', 'werken', 'samen'], correctAnswer: 'We werken samen' },
        { id: 'm1l3e-14', type: 'order_sentence', prompt: 'Ordena: "Él ayuda en la escuela."', options: ['Hij', 'helpt', 'op', 'school'], correctAnswer: 'Hij helpt op school' },
        // ── Sopa de letras ──
        { id: 'm1l3e-15', type: 'word_scramble', prompt: '¿Cómo se dice "pensar"?', correctAnswer: 'denken' },
        { id: 'm1l3e-16', type: 'word_scramble', prompt: '¿Cómo se dice "esperar"?', correctAnswer: 'wachten' },
        // ── Letras que faltan ──
        { id: 'm1l3e-17', type: 'letter_dash', prompt: 'Completa: "ayudar"', correctAnswer: 'helpen', hint: 'Je … een vriend' },
        { id: 'm1l3e-18', type: 'letter_dash', prompt: 'Completa: "preguntar"', correctAnswer: 'vragen', hint: 'raíz: vraag' },
        // ── Unir parejas ──
        { id: 'm1l3e-19', type: 'match_pairs', prompt: 'Une cada verbo con su traducción', correctAnswer: '', pairs: [
          { left: 'denken', right: 'pensar' },
          { left: 'helpen', right: 'ayudar' },
          { left: 'wachten', right: 'esperar' },
          { left: 'bellen', right: 'llamar' },
          { left: 'maken', right: 'hacer' },
          { left: 'vragen', right: 'preguntar' },
        ] },
        { id: 'm1l3e-20', type: 'match_pairs', prompt: 'Une cada forma del verbo con su traducción', correctAnswer: '', pairs: [
          { left: 'ik help', right: 'ayudo' },
          { left: 'jij denkt', right: 'piensas' },
          { left: 'hij kookt', right: 'él cocina' },
          { left: 'wij wachten', right: 'esperamos' },
          { left: 'jullie bellen', right: 'llamáis' },
          { left: 'zij vragen', right: 'ellos preguntan' },
        ] },
        // ── Emoji ──
        { id: 'm1l3e-21', type: 'emoji_choice', prompt: '¿Qué emoji representa "bellen"?', options: ['📞', '🍳', '📖', '⏳'], correctAnswer: '📞', explanation: '"Bellen" = llamar por teléfono.' },
        { id: 'm1l3e-22', type: 'emoji_choice', prompt: '¿Qué emoji representa "denken"?', options: ['💭', '💼', '🤲', '❓'], correctAnswer: '💭', explanation: '"Denken" = pensar.' },
        // ── El intruso ──
        { id: 'm1l3e-23', type: 'odd_one_out', prompt: '¿Cuál es un INFINITIVO (las otras son raíces)?', options: ['werk', 'woon', 'leer', 'werken'], correctAnswer: 'werken', explanation: '"Werken" termina en -en: es el infinitivo. Las otras son raíces.' },
        { id: 'm1l3e-24', type: 'odd_one_out', prompt: '¿Cuál NO es un verbo?', options: ['denken', 'helpen', 'morgen', 'wachten'], correctAnswer: 'morgen', explanation: '"Morgen" significa mañana: no es un verbo aunque termine en -en.' },
        // ── Escribir ──
        { id: 'm1l3e-25', type: 'write_answer', prompt: 'Escribe la raíz de "vragen"', correctAnswer: 'vraag', hint: 'Recuerda doblar la vocal' },
        { id: 'm1l3e-26', type: 'write_answer', prompt: 'Escribe en neerlandés: "Él aprende en casa"', correctAnswer: 'Hij leert thuis', hint: 'raíz + t' },
        // ── Escuchar ──
        { id: 'm1l3e-27', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Jij leert snel"', options: ['Jij leert snel', 'Jij leert veel', 'Wij leren snel', 'Hij leert snel'], correctAnswer: 'Jij leert snel' },
        { id: 'm1l3e-28', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "We wachten buiten"', options: ['We wachten buiten', 'We werken buiten', 'Ze wachten buiten', 'We wachten binnen'], correctAnswer: 'We wachten buiten' },
        { id: 'm1l3e-29', type: 'listen_translate', prompt: 'Escucha y traduce: "Hij werkt veel"', options: ['Él', 'trabaja', 'mucho', 'poco', 'Ella', 'ayuda'], correctAnswer: 'Él trabaja mucho' },
        { id: 'm1l3e-30', type: 'listen_translate', prompt: 'Escucha y traduce: "Je helpt een vriend"', options: ['Ayudas', 'a', 'un', 'amigo', 'Llamas', 'niño'], correctAnswer: 'Ayudas a un amigo' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l3e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "We werken samen"', options: ['Trabajamos', 'juntos', 'Aprendemos', 'solos', 'Esperan'], correctAnswer: 'Trabajamos juntos' },
        { id: 'm1l3e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik wacht op de bus"', options: ['Estoy', 'esperando', 'el', 'autobús', 'Llamando', 'un', 'tren'], correctAnswer: 'Estoy esperando el autobús' },
        { id: 'm1l3e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Ze bellen morgen"', options: ['Llaman', 'mañana', 'Esperan', 'hoy', 'Llamo'], correctAnswer: 'Llaman mañana' },
        { id: 'm1l3e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Ze werkt in een kantoor"', options: ['Ella', 'trabaja', 'en', 'una', 'oficina', 'estudia', 'tienda', 'Él'], correctAnswer: 'Ella trabaja en una oficina' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────── */

const m1_les4: Lesson = {
  id: 'les-4-nummers',
  moduleId: 'over-jou',
  title: 'Les 4 — Grammatica | De nummers',
  subtitle: 'Los números del 0 al 100',
  order: 4,
  learningObjective: 'Contar del 0 al 100, usar los números en la vida diaria y hacer cálculos sencillos',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'De nummers',
      intro: 'Los números están en todas partes: tu edad, tu número de casa, tu teléfono, los precios. Hoy aprendes a contar del 0 al 100, y el truco más importante: en neerlandés se piensa "al revés".',
      objectives: [
        'Contar del 0 al 100',
        'Formar números compuestos: unidades ANTES de decenas (vierentwintig)',
        'Hacer cálculos sencillos con plus, min, keer e is',
      ],
      sections: [
        {
          heading: '🔢 Del 0 al 10',
          items: [
            { nl: 'nul, één, twee, drie, vier', es: '0, 1, 2, 3, 4' },
            { nl: 'vijf, zes, zeven, acht, negen, tien', es: '5, 6, 7, 8, 9, 10' },
          ],
        },
        {
          heading: '1️⃣1️⃣ Del 11 al 20',
          body: 'Del 13 al 19 se forman con **-tien** (como "trece = tres-diez"). Ojo con los irregulares **elf** (11), **twaalf** (12), **veertien** (14, no "viertien") y **achttien** (con dos t).',
          items: [
            { nl: 'elf, twaalf, dertien, veertien, vijftien', es: '11, 12, 13, 14, 15' },
            { nl: 'zestien, zeventien, achttien, negentien, twintig', es: '16, 17, 18, 19, 20' },
          ],
        },
        {
          heading: '🔟 Las decenas',
          items: [
            { nl: 'twintig, dertig, veertig, vijftig', es: '20, 30, 40, 50' },
            { nl: 'zestig, zeventig, tachtig, negentig, honderd', es: '60, 70, 80, 90, 100' },
          ],
        },
        {
          heading: '🔄 La regla: al revés que en español',
          body: 'Para decir 24, primero la unidad, luego **en** (y), luego la decena: **vier + en + twintig = vierentwintig** ("cuatro y veinte"). Para RECONOCER un número, escucha cómo TERMINA la palabra: ahí está la decena. *Zevenenzestig* termina en -zestig → es sesenta y algo (67).',
        },
        {
          heading: '➕ Calcular · Rekenen',
          body: 'Con cuatro palabras ya puedes hacer cuentas: **Twee plus drie is vijf** (2+3=5), **Negen min vier is vijf** (9−4=5), **Twee keer drie is zes** (2×3=6).',
          items: [
            { nl: 'plus', es: 'más' },
            { nl: 'min', es: 'menos' },
            { nl: 'keer', es: 'por / veces' },
            { nl: 'is', es: 'es → aquí: "son"' },
          ],
        },
      ],
      tip: 'Piensa "al revés": 24 = **vier**en**twintig** (cuatro y veinte). Y para reconocer un número que escuchas, fíjate en el FINAL de la palabra: ahí está la decena.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm1l4v-nul',      dutch: 'nul',      spanish: 'cero (0)',            article: null, emoji: '0️⃣', color: '#1D0084', exampleNl: 'Nul zes is het begin van mijn nummer.', exampleEs: 'Cero seis es el principio de mi número.', category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-een',      dutch: 'één',      spanish: 'uno (1)',             article: null, emoji: '1️⃣', color: '#025dc7', exampleNl: 'Ik heb één kat.',            exampleEs: 'Tengo un gato.',                 category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-twee',     dutch: 'twee',     spanish: 'dos (2)',             article: null, emoji: '2️⃣', color: '#0b4db5', exampleNl: 'Twee koffie, alstublieft.',  exampleEs: 'Dos cafés, por favor.',          category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-drie',     dutch: 'drie',     spanish: 'tres (3)',            article: null, emoji: '3️⃣', color: '#0a3d9e', exampleNl: 'Drie keer drie is negen.',   exampleEs: 'Tres por tres son nueve.',       category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-vier',     dutch: 'vier',     spanish: 'cuatro (4)',          article: null, emoji: '4️⃣', color: '#1440a0', exampleNl: 'Vier plus vijf is negen.',   exampleEs: 'Cuatro más cinco son nueve.',    category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-vijf',     dutch: 'vijf',     spanish: 'cinco (5)',           article: null, emoji: '5️⃣', color: '#0d5bbf', exampleNl: 'Ik wacht vijf minuten.',     exampleEs: 'Espero cinco minutos.',          category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-zes',      dutch: 'zes',      spanish: 'seis (6)',            article: null, emoji: '6️⃣', color: '#1D0084', exampleNl: 'Twee keer drie is zes.',     exampleEs: 'Dos por tres son seis.',         category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-zeven',    dutch: 'zeven',    spanish: 'siete (7)',           article: null, emoji: '7️⃣', color: '#025dc7', exampleNl: 'De week heeft zeven dagen.', exampleEs: 'La semana tiene siete días.',    category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-acht',     dutch: 'acht',     spanish: 'ocho (8)',            article: null, emoji: '8️⃣', color: '#0b4db5', exampleNl: 'David woont op nummer acht.', exampleEs: 'David vive en el número ocho.', category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-negen',    dutch: 'negen',    spanish: 'nueve (9)',           article: null, emoji: '9️⃣', color: '#0a3d9e', exampleNl: 'Het kost negen euro.',       exampleEs: 'Cuesta nueve euros.',            category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-tien',     dutch: 'tien',     spanish: 'diez (10)',           article: null, emoji: '🔟', color: '#1440a0', exampleNl: 'Twintig min tien is tien.',  exampleEs: 'Veinte menos diez son diez.',    category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-elf',      dutch: 'elf',      spanish: 'once (11)',           article: null, emoji: '⏰', color: '#0d5bbf', exampleNl: 'Elf min zes is vijf.',       exampleEs: 'Once menos seis son cinco.',     category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-twaalf',   dutch: 'twaalf',   spanish: 'doce (12)',           article: null, emoji: '🕛', color: '#1D0084', exampleNl: 'Ik woon op nummer twaalf.',  exampleEs: 'Vivo en el número doce.',        category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-twintig',  dutch: 'twintig',  spanish: 'veinte (20)',         article: null, emoji: '2️⃣0️⃣', color: '#025dc7', exampleNl: 'Vier keer vijf is twintig.', exampleEs: 'Cuatro por cinco son veinte.', category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-dertig',   dutch: 'dertig',   spanish: 'treinta (30)',        article: null, emoji: '🎯', color: '#0b4db5', exampleNl: 'Mijn broer is dertig jaar.', exampleEs: 'Mi hermano tiene treinta años.', category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-honderd',  dutch: 'honderd',  spanish: 'cien (100)',          article: null, emoji: '💯', color: '#0a3d9e', exampleNl: 'Honderd min één is negenennegentig.', exampleEs: 'Cien menos uno son noventa y nueve.', category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-hoeveel',  dutch: 'hoeveel',  spanish: '¿cuánto/s?',          article: null, emoji: '🤔', color: '#1440a0', exampleNl: 'Hoeveel kost het?',          exampleEs: '¿Cuánto cuesta?',                category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-kosten',   dutch: 'kosten',   spanish: 'costar',              article: null, emoji: '💰', color: '#0d5bbf', exampleNl: 'Het kost negen euro.',       exampleEs: 'Cuesta nueve euros.',            category: 'nummers', difficulty: 'A0' },
        { id: 'm1l4v-euro',     dutch: 'de euro',  spanish: 'el euro',             article: 'de', emoji: '💶', color: '#1D0084', exampleNl: 'Het kost twee euro.',        exampleEs: 'Cuesta dos euros.',              category: 'nummers', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l4p-1',  dutch: 'Hoe oud ben je?',                spanish: '¿Cuántos años tienes?',            context: 'Edad' },
        { id: 'm1l4p-2',  dutch: 'Ik ben vijfentwintig jaar.',     spanish: 'Tengo veinticinco años.',          context: 'Edad' },
        { id: 'm1l4p-3',  dutch: 'Hij is achtenveertig jaar.',     spanish: 'Él tiene cuarenta y ocho años.',   context: 'Edad' },
        { id: 'm1l4p-4',  dutch: 'Op welk nummer woon je?',        spanish: '¿En qué número vives?',            context: 'Dirección' },
        { id: 'm1l4p-5',  dutch: 'Ik woon op nummer twaalf.',      spanish: 'Vivo en el número doce.',          context: 'Dirección' },
        { id: 'm1l4p-6',  dutch: 'Hoeveel kost het?',              spanish: '¿Cuánto cuesta?',                  context: 'Precios' },
        { id: 'm1l4p-7',  dutch: 'Het kost negen euro.',           spanish: 'Cuesta nueve euros.',              context: 'Precios' },
        { id: 'm1l4p-8',  dutch: 'Wat is je telefoonnummer?',      spanish: '¿Cuál es tu número de teléfono?',  context: 'Teléfono' },
        { id: 'm1l4p-9',  dutch: 'Mijn nummer is 06-87654321.',    spanish: 'Mi número es 06-87654321.',        context: 'Teléfono' },
        { id: 'm1l4p-10', dutch: 'Hoeveel is vijf keer vijf?',     spanish: '¿Cuánto es cinco por cinco?',      context: 'Calcular' },
        { id: 'm1l4p-11', dutch: 'Zeven keer twee is veertien.',   spanish: 'Siete por dos son catorce.',       context: 'Calcular' },
        { id: 'm1l4p-12', dutch: 'Elf min zes is vijf.',           spanish: 'Once menos seis son cinco.',       context: 'Calcular' },
        { id: 'm1l4p-13', dutch: 'Welk nummer heeft u?',           spanish: '¿Qué número tiene usted?',         context: 'Formal' },
        { id: 'm1l4p-14', dutch: 'Ik heb nummer drieëndertig.',    spanish: 'Tengo el número treinta y tres.',  context: 'Formal' },
      ],
    },
    {
      // Texto informativo con precios de verdad. El anterior explicaba la regla
      // ("eerst de eenheid, dan het tiental") y hablaba al lector: eso ya está
      // en el resumen. Aquí no se explica ningún número, hay que LEERLOS, que
      // es lo que pide el examen: precio, cuánto es en total, cuál es más caro.
      type: 'lezen',
      title: 'Wat kost het in Nederland?',
      textNl: `Alles heeft een prijs. Dit zijn de prijzen van een gewone dag in Nederland.

Eten en drinken
Een koffie in een café kost vier euro. Een broodje kost drie euro vijftig. Een brood in de supermarkt kost twee euro tien. Een liter melk kost een euro vijftien.

Reizen
Een kaartje voor de bus kost twee euro. De trein van Utrecht naar Amsterdam kost acht euro veertig. Een nieuwe fiets kost driehonderd euro. Een tweedehands fiets kost tachtig euro.

Wonen
Een kamer in Amsterdam kost zevenhonderd euro per maand. In Groningen kost een kamer vierhonderd euro. Dat is een verschil van driehonderd euro.

En water? Water uit de kraan is bijna gratis. Honderd liter kost ongeveer vijftien cent.`,
      textEs: `Todo tiene un precio. Estos son los precios de un día normal en Países Bajos.

Comida y bebida
Un café en una cafetería cuesta cuatro euros. Un bocadillo cuesta tres euros cincuenta. Un pan en el supermercado cuesta dos euros diez. Un litro de leche cuesta un euro quince.

Viajar
Un billete de autobús cuesta dos euros. El tren de Utrecht a Ámsterdam cuesta ocho euros cuarenta. Una bici nueva cuesta trescientos euros. Una bici de segunda mano cuesta ochenta euros.

Vivienda
Una habitación en Ámsterdam cuesta setecientos euros al mes. En Groninga una habitación cuesta cuatrocientos euros. Eso es una diferencia de trescientos euros.

¿Y el agua? El agua del grifo es casi gratis. Cien litros cuestan unos quince céntimos.`,
      exercises: [
        { id: 'm1l4lz-1', type: 'multiple_choice', prompt: '¿Cuánto cuesta un café en una cafetería?', options: ['Cuatro euros', 'Dos euros', 'Tres euros cincuenta', 'Un euro quince'], correctAnswer: 'Cuatro euros', explanation: '"Een koffie in een café kost vier euro."' },
        { id: 'm1l4lz-2', type: 'multiple_choice', prompt: '¿Y un bocadillo?', options: ['Tres euros cincuenta', 'Dos euros diez', 'Cuatro euros', 'Ocho euros cuarenta'], correctAnswer: 'Tres euros cincuenta', explanation: '"Een broodje kost drie euro vijftig."' },
        { id: 'm1l4lz-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta el tren de Utrecht a Ámsterdam?', options: ['8,40 €', '2 €', '4 €', '80 €'], correctAnswer: '8,40 €', explanation: '"acht euro veertig".' },
        { id: 'm1l4lz-4', type: 'multiple_choice', prompt: '¿Cuánto cuesta una bici de segunda mano?', options: ['Ochenta euros', 'Trescientos euros', 'Cuarenta euros', 'Cien euros'], correctAnswer: 'Ochenta euros', explanation: '"Een tweedehands fiets kost tachtig euro." Nueva son trescientos.' },
        { id: 'm1l4lz-5', type: 'multiple_choice', prompt: '¿Dónde es más barata una habitación?', options: ['En Groninga', 'En Ámsterdam', 'Cuestan lo mismo', 'No lo dice'], correctAnswer: 'En Groninga', explanation: 'Groninga 400 €, Ámsterdam 700 €.' },
        { id: 'm1l4lz-6', type: 'multiple_choice', prompt: '¿De cuánto es la diferencia entre las dos habitaciones?', options: ['Trescientos euros', 'Cien euros', 'Setecientos euros', 'Cuatrocientos euros'], correctAnswer: 'Trescientos euros', explanation: '700 − 400 = 300: "een verschil van driehonderd euro".' },
        { id: 'm1l4lz-7', type: 'true_false', prompt: 'El agua del grifo es cara en Países Bajos.', correctAnswer: 'falso', explanation: '"Water uit de kraan is bijna gratis": cien litros, unos quince céntimos.' },
        { id: 'm1l4lz-8', type: 'multiple_choice', prompt: 'Wat kosten twee kopjes koffie?', options: ['Acht euro', 'Vier euro', 'Zes euro', 'Tien euro'], correctAnswer: 'Acht euro', explanation: 'Vier plus vier is acht: dos cafés de cuatro euros.' },
        { id: 'm1l4lz-9', type: 'fill_blank', prompt: 'Honderd liter water kost ongeveer ___ cent. (en letras)', correctAnswer: 'vijftien', hint: '15' },
        { id: 'm1l4lz-10', type: 'fill_blank', prompt: 'Een nieuwe fiets kost ___ euro. (en letras)', correctAnswer: 'driehonderd', hint: '300' },
        { id: 'm1l4lz-11', type: 'multiple_choice', prompt: '¿Qué es más caro: un pan (een brood) del supermercado o un litro de leche?', options: ['El pan', 'La leche', 'Cuestan lo mismo', 'No lo dice'], correctAnswer: 'El pan', explanation: 'Pan 2,10 €; leche 1,15 €.' },
        { id: 'm1l4lz-12', type: 'true_false', prompt: 'Un billete de autobús cuesta más que un café.', correctAnswer: 'falso', explanation: 'Autobús 2 €, café 4 €.' },
      ],
    },
    {
      // Diálogo basado en el del profe (presentación de la lección 4): la
      // edad se adivina jugando con los números. La versión anterior era un
      // interrogatorio (precio, edad, número de casa, teléfono) sin tema.
      type: 'dialogue',
      dialogue: {
        id: 'm1d4',
        title: 'David is jarig',
        context: 'David is vandaag jarig. Anna raadt zijn leeftijd. Let goed op de getallen, en op plus, min en keer.',
        lines: [
          { id: 'm1d4-1', speaker: 'Anna', dutch: 'Hoi David!', spanish: '¡Hola David!' },
          { id: 'm1d4-2', speaker: 'David', dutch: 'Hallo Anna!', spanish: '¡Hola Anna!' },
          { id: 'm1d4-3', speaker: 'Anna', dutch: 'Sorry, ik ben zeven minuten te laat.', spanish: 'Perdona, llego siete minutos tarde.' },
          { id: 'm1d4-4', speaker: 'David', dutch: 'Ik ben er ook pas twee minuten. En… ik ben vandaag jarig!', spanish: 'Yo también llevo solo dos minutos. Y… ¡hoy es mi cumpleaños!' },
          { id: 'm1d4-5', speaker: 'Anna', dutch: 'Echt? Gefeliciteerd! Hoe oud ben je nu?', spanish: '¿En serio? ¡Felicidades! ¿Cuántos cumples?' },
          { id: 'm1d4-6', speaker: 'David', dutch: 'Wat denk je?', spanish: '¿Tú qué crees?' },
          { id: 'm1d4-7', speaker: 'Anna', dutch: 'Ik denk… vijfentwintig.', spanish: 'Creo que… veinticinco.' },
          { id: 'm1d4-8', speaker: 'David', dutch: 'Nee, een beetje meer.', spanish: 'No, un poco más.' },
          { id: 'm1d4-9', speaker: 'Anna', dutch: 'Oké, dertig dan?', spanish: 'Vale, ¿treinta entonces?' },
          { id: 'm1d4-10', speaker: 'David', dutch: 'Iets minder, hoor.', spanish: 'Un poco menos, eh.' },
          { id: 'm1d4-11', speaker: 'Anna', dutch: 'Achtentwintig misschien?', spanish: '¿Veintiocho, quizá?' },
          { id: 'm1d4-12', speaker: 'David', dutch: 'Dat klopt! Twee keer veertien. En jij? Drie keer tien, toch?', spanish: '¡Exacto! Dos por catorce. ¿Y tú? Tres por diez, ¿no?' },
          { id: 'm1d4-13', speaker: 'Anna', dutch: 'Bijna, maar niet helemaal.', spanish: 'Casi, pero no del todo.' },
          { id: 'm1d4-14', speaker: 'David', dutch: 'Dertig min één, dus negenentwintig?', spanish: 'Treinta menos uno, ¿o sea veintinueve?' },
          { id: 'm1d4-15', speaker: 'Anna', dutch: 'Ja, dat klopt precies.', spanish: 'Sí, eso es exactamente.' },
          { id: 'm1d4-16', speaker: 'David', dutch: 'Dan zijn we allebei twintigers. Proost, op de twintigers!', spanish: 'Entonces los dos somos veinteañeros. ¡Salud, por los veinteañeros!' },
          { id: 'm1d4-17', speaker: 'Anna', dutch: 'Proost, David!', spanish: '¡Salud, David!' },
        ],
      },
      exercises: [
        { id: 'm1d4q-1', type: 'multiple_choice', prompt: '¿Cuántos minutos llega tarde Anna?', options: ['Siete', 'Dos', 'Cinco', 'Diez'], correctAnswer: 'Siete', explanation: '"Ik ben zeven minuten te laat".' },
        { id: 'm1d4q-2', type: 'multiple_choice', prompt: '¿Qué celebra David hoy?', options: ['Su cumpleaños', 'Un examen aprobado', 'Un trabajo nuevo', 'Nada'], correctAnswer: 'Su cumpleaños', explanation: '"Ik ben vandaag jarig!" Jarig zijn = cumplir años.' },
        { id: 'm1d4q-3', type: 'multiple_choice', prompt: '¿Cuántos años cumple David?', options: ['28', '25', '30', '29'], correctAnswer: '28', explanation: '"Achtentwintig misschien?" "Dat klopt!"' },
        { id: 'm1d4q-4', type: 'multiple_choice', prompt: '¿Cuántos años tiene Anna?', options: ['29', '30', '28', '25'], correctAnswer: '29', explanation: '"Dertig min één, dus negenentwintig?" "Klopt!"' },
        { id: 'm1d4q-5', type: 'multiple_choice', prompt: '¿Qué significa "keer" en "twee keer veertien"?', options: ['Por (multiplicar)', 'Más', 'Menos', 'Igual a'], correctAnswer: 'Por (multiplicar)', explanation: 'Twee keer veertien = 2 × 14 = 28.' },
        { id: 'm1d4q-6', type: 'true_false', prompt: 'Anna acierta la edad de David a la primera.', correctAnswer: 'falso', explanation: 'Primero dice 25, luego 30, y a la tercera 28.' },
        { id: 'm1d4q-7', type: 'fill_blank', prompt: 'Dertig ___ één is negenentwintig. (menos)', correctAnswer: 'min', hint: 'tres letras', explanation: 'Min = menos. Plus = más. Keer = por.' },
        { id: 'm1d4q-8', type: 'fill_blank', prompt: 'Ik ben vandaag ___. (cumplo años)', correctAnswer: 'jarig', hint: 'va con el verbo zijn', explanation: '"Jarig zijn": en neerlandés no "tienes" años, "eres" cumpleañero.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l4e-1',  type: 'multiple_choice', prompt: '¿Cómo se dice 24?', options: ['vierentwintig', 'twintigvier', 'twee-vier', 'viertwintig'], correctAnswer: 'vierentwintig', explanation: 'Primero la unidad (vier), luego "en", luego la decena (twintig): "cuatro y veinte".' },
        { id: 'm1l4e-2',  type: 'multiple_choice', prompt: '¿Qué número es "achtentachtig"?', options: ['88', '80', '18', '8'], correctAnswer: '88', explanation: 'acht (8) + en + tachtig (80) = 88.' },
        { id: 'm1l4e-3',  type: 'multiple_choice', prompt: '¿Qué significa "Hoeveel kost het?"', options: ['¿Cuánto cuesta?', '¿Cuántos años tienes?', '¿Qué número tienes?', '¿Dónde vives?'], correctAnswer: '¿Cuánto cuesta?', explanation: 'Hoeveel = cuánto, kosten = costar.' },
        { id: 'm1l4e-4',  type: 'multiple_choice', prompt: '¿Qué palabra usas para multiplicar (por/veces)?', options: ['keer', 'plus', 'min', 'is'], correctAnswer: 'keer', explanation: 'Twee keer drie is zes = dos por tres son seis.' },
        // ── Verdadero / Falso ──
        { id: 'm1l4e-5',  type: 'true_false', prompt: '"Vijftien" es el número 15.', correctAnswer: 'verdadero', explanation: 'vijf (5) + tien (10) = vijftien (15).' },
        { id: 'm1l4e-6',  type: 'true_false', prompt: '"Tachtig" es el número 18.', correctAnswer: 'falso', explanation: 'Tachtig = 80. El 18 es "achttien".' },
        { id: 'm1l4e-7',  type: 'true_false', prompt: 'En neerlandés se dice primero la decena y luego la unidad.', correctAnswer: 'falso', explanation: 'Es al revés que en español: primero la unidad → vierentwintig ("cuatro y veinte").' },
        // ── Completar ──
        { id: 'm1l4e-8',  type: 'fill_blank', prompt: 'Twee plus drie is ___. (en letras)', correctAnswer: 'vijf', hint: '2 + 3' },
        { id: 'm1l4e-9',  type: 'fill_blank', prompt: 'Twintig min tien is ___. (en letras)', correctAnswer: 'tien', hint: '20 − 10' },
        { id: 'm1l4e-10', type: 'fill_blank', prompt: 'Vier keer vijf is ___. (en letras)', correctAnswer: 'twintig', hint: '4 × 5' },
        { id: 'm1l4e-11', type: 'fill_blank', prompt: '25 = vijfen___. (la decena)', correctAnswer: 'twintig', hint: '"cinco y veinte"' },
        // ── Ordenar frases ──
        { id: 'm1l4e-12', type: 'order_sentence', prompt: 'Ordena: "¿Cuántos años tienes?"', options: ['Hoe', 'oud', 'ben', 'je?'], correctAnswer: 'Hoe oud ben je?' },
        { id: 'm1l4e-13', type: 'order_sentence', prompt: 'Ordena: "Cuesta nueve euros."', options: ['Het', 'kost', 'negen', 'euro'], correctAnswer: 'Het kost negen euro' },
        // ── Sopa de letras ──
        { id: 'm1l4e-14', type: 'word_scramble', prompt: '¿Cómo se dice "doce"?', correctAnswer: 'twaalf', hint: '12' },
        { id: 'm1l4e-15', type: 'word_scramble', prompt: '¿Cómo se dice "nueve"?', correctAnswer: 'negen', hint: '9' },
        // ── Letras que faltan ──
        { id: 'm1l4e-16', type: 'letter_dash', prompt: 'Completa el número 14', correctAnswer: 'veertien', hint: 'Irregular: no es "viertien"' },
        { id: 'm1l4e-17', type: 'letter_dash', prompt: 'Completa el número 100', correctAnswer: 'honderd', hint: 'cien' },
        // ── Unir parejas ──
        { id: 'm1l4e-18', type: 'match_pairs', prompt: 'Une cada número con su cifra', correctAnswer: '', pairs: [
          { left: 'elf', right: '11' },
          { left: 'twaalf', right: '12' },
          { left: 'dertien', right: '13' },
          { left: 'veertien', right: '14' },
          { left: 'twintig', right: '20' },
          { left: 'dertig', right: '30' },
        ] },
        { id: 'm1l4e-19', type: 'match_pairs', prompt: 'Une cada palabra de calcular con su significado', correctAnswer: '', pairs: [
          { left: 'plus', right: 'más' },
          { left: 'min', right: 'menos' },
          { left: 'keer', right: 'por / veces' },
          { left: 'hoeveel', right: 'cuánto' },
          { left: 'de euro', right: 'el euro' },
        ] },
        // ── Emoji ──
        { id: 'm1l4e-20', type: 'emoji_choice', prompt: '¿Qué emoji representa "de euro"?', options: ['💶', '🎂', '📞', '🕛'], correctAnswer: '💶', explanation: '"De euro" = el euro, el dinero.' },
        // ── El intruso ──
        { id: 'm1l4e-21', type: 'odd_one_out', prompt: '¿Cuál es IMPAR? (las otras son pares)', options: ['twee', 'vier', 'zes', 'zeven'], correctAnswer: 'zeven', explanation: 'Twee (2), vier (4) y zes (6) son pares; zeven (7) es impar.' },
        { id: 'm1l4e-22', type: 'odd_one_out', prompt: '¿Cuál NO es una decena?', options: ['tien', 'twintig', 'dertig', 'twaalf'], correctAnswer: 'twaalf', explanation: 'Twaalf (12) no es una decena; tien (10), twintig (20) y dertig (30) sí.' },
        // ── Escribir ──
        { id: 'm1l4e-23', type: 'write_answer', prompt: 'Escribe en letras el número 44', correctAnswer: 'vierenveertig', hint: '"cuatro y cuarenta", todo junto' },
        { id: 'm1l4e-24', type: 'write_answer', prompt: 'Drie keer drie is …: escribe el resultado en letras', correctAnswer: 'negen', hint: '3 × 3' },
        // ── Escuchar ──
        { id: 'm1l4e-25', type: 'listen_and_choose', prompt: 'Escucha y elige el número que oyes: "zeventien"', options: ['zeventien', 'zeventig', 'zeven', 'zevenentwintig'], correctAnswer: 'zeventien', explanation: '-tien = 17; -tig sería 70.' },
        { id: 'm1l4e-26', type: 'listen_and_choose', prompt: 'Escucha y elige el número que oyes: "vijfenveertig"', options: ['vijfenveertig', 'vierenvijftig', 'vijftien', 'veertig'], correctAnswer: 'vijfenveertig', explanation: 'vijf-en-veertig = 45 ("cinco y cuarenta"); vierenvijftig sería 54.' },
        { id: 'm1l4e-27', type: 'listen_and_choose', prompt: 'Escucha y elige el número que oyes: "tachtig"', options: ['tachtig', 'achttien', 'acht', 'achtentachtig'], correctAnswer: 'tachtig' },
        { id: 'm1l4e-28', type: 'listen_translate', prompt: 'Escucha y traduce: "Het kost negen euro"', options: ['Cuesta', 'nueve', 'euros', 'diez', 'Vale', 'céntimos'], correctAnswer: 'Cuesta nueve euros', alsoAccept: ['Vale nueve euros'] },
        { id: 'm1l4e-29', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik woon op nummer twaalf"', options: ['Vivo', 'en', 'el', 'número', 'doce', 'trece'], correctAnswer: 'Vivo en el número doce' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l4e-33', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik ben vijfentwintig jaar"', options: ['Tengo', 'veinticinco', 'años', 'Cuesta', 'euros', 'cincuenta'], correctAnswer: 'Tengo veinticinco años' },
        { id: 'm1l4e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "Zeven keer twee is veertien"', options: ['Siete', 'por', 'dos', 'son', 'catorce', 'menos', 'quince', 'cinco'], correctAnswer: 'Siete por dos son catorce' },
        { id: 'm1l4e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Elf min zes is vijf"', options: ['Once', 'menos', 'seis', 'son', 'cinco', 'más', 'siete', 'doce'], correctAnswer: 'Once menos seis son cinco' },
        { id: 'm1l4e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik heb nummer drieëndertig"', options: ['Tengo', 'el', 'número', 'treinta', 'y', 'tres', 'Vivo', 'en', 'veinte'], correctAnswer: 'Tengo el número treinta y tres' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────── */

const m1_les5: Lesson = {
  id: 'les-5-alfabet',
  moduleId: 'over-jou',
  title: 'Les 5 — Woordenschat | Het alfabet',
  subtitle: 'El alfabeto y deletrear',
  order: 5,
  learningObjective: 'Conocer el alfabeto neerlandés, pronunciar las letras y deletrear nombres y palabras',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Het alfabet',
      intro: 'En la vida diaria en Países Bajos tendrás que deletrear muchas veces: tu nombre, tu apellido, tu email, tu calle. La pregunta clave: **Hoe schrijf je je naam?** (¿cómo se escribe tu nombre?).',
      objectives: [
        'Conocer el alfabeto neerlandés y el nombre de cada letra',
        'Pronunciar las letras que suenan diferente al español',
        'Deletrear tu nombre, apellido y email',
      ],
      sections: [
        {
          heading: '✅ Las letras "fáciles"',
          body: 'Muchas letras suenan casi igual que en español: **B D F K L M N P R S T**.',
        },
        {
          heading: '⚠️ Las letras que suenan diferente',
          items: [
            { nl: 'C', es: 'como "k" ante a/o/u; como "s" ante e/i' },
            { nl: 'G', es: 'sale desde la garganta (goed, graag, groen)' },
            { nl: 'H', es: 'aspirada y sonora, como la h inglesa (happy)' },
            { nl: 'J', es: 'NO es la jota: suena como en "ya" (ja, juli)' },
            { nl: 'W', es: 'entre la "b" y la "u" (water, werken, wit)' },
            { nl: 'V', es: 'no es la b: se sopla suavemente (vier, vader)' },
            { nl: 'Z', es: 'una "s" vibrante, como el zumbido de una abeja (zes, zon)' },
            { nl: 'Y', es: 'se usa poco, sobre todo en nombres (Yvonne)' },
          ],
        },
        {
          heading: '🗣️ El NOMBRE de la letra ≠ su SONIDO',
          body: 'Para los hispanohablantes lo confuso son los NOMBRES de las letras: la J no se llama "jota" sino **jee**; la W no es "doble uve" sino **wee**; la Y se llama **griekse ij** (ij griega); la G se llama **gee**. La letra se LLAMA "jee", pero en una palabra SUENA como la "y" de "ya".',
        },
        {
          heading: '👀 Dos contrastes típicos',
          body: 'Dos parejas que cuestan mucho a los hispanohablantes: **V – W** (vee vs. wee): *Victor* empieza con V, *Willem* con W. Y **I – IJ** (ie vs. ij): *Iris* empieza con I, *IJmuiden* con IJ.',
        },
      ],
      tip: 'La V neerlandesa NO es como la b española: se sopla suavemente. Y cuando alguien te deletree, ojo con **vee (V)** y **wee (W)**: el error clásico. Bonus: la @ se llama **apenstaartje** ("colita de mono"). 🐒',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm1l5v-achternaam',  dutch: 'de achternaam',    spanish: 'el apellido',                    article: 'de',  emoji: '📇', color: '#1D0084', exampleNl: 'Wat is je achternaam?',           exampleEs: '¿Cuál es tu apellido?',              category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-voornaam',    dutch: 'de voornaam',      spanish: 'el nombre (de pila)',            article: 'de',  emoji: '🏷️', color: '#025dc7', exampleNl: 'Mijn voornaam is Carlos.',        exampleEs: 'Mi nombre de pila es Carlos.',       category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-spellen',     dutch: 'spellen',          spanish: 'deletrear',                      article: null,  emoji: '🔤', color: '#0b4db5', exampleNl: 'Kun je dat spellen?',             exampleEs: '¿Puedes deletrear eso?',             category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-letter',      dutch: 'de letter',        spanish: 'la letra',                       article: 'de',  emoji: '🅰️', color: '#0a3d9e', exampleNl: 'Welke letter is dat?',            exampleEs: '¿Qué letra es esa?',                 category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-herhalen',    dutch: 'herhalen',         spanish: 'repetir',                        article: null,  emoji: '🔁', color: '#1440a0', exampleNl: 'Sorry, kun je dat herhalen?',     exampleEs: 'Perdona, ¿puedes repetirlo?',        category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-emailadres',  dutch: 'het e-mailadres',  spanish: 'la dirección de correo',         article: 'het', emoji: '📧', color: '#0d5bbf', exampleNl: 'Kun je je e-mailadres spellen?',  exampleEs: '¿Puedes deletrear tu email?',        category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-straat',      dutch: 'de straat',        spanish: 'la calle',                       article: 'de',  emoji: '🛣️', color: '#1D0084', exampleNl: 'Wat is je straatnaam?',           exampleEs: '¿Cuál es el nombre de tu calle?',    category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-beginnen',    dutch: 'beginnen',         spanish: 'empezar',                        article: null,  emoji: '▶️', color: '#025dc7', exampleNl: 'Mijn achternaam begint met een Z.', exampleEs: 'Mi apellido empieza con Z.',       category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-eindigen',    dutch: 'eindigen',         spanish: 'terminar',                       article: null,  emoji: '⏹️', color: '#0b4db5', exampleNl: 'Mijn achternaam eindigt op een G.', exampleEs: 'Mi apellido termina con G.',       category: 'alfabet', difficulty: 'A0' },
        { id: 'm1l5v-apenstaartje', dutch: 'het apenstaartje', spanish: 'la arroba @ ("colita de mono")', article: 'het', emoji: '🐒', color: '#0a3d9e', exampleNl: 'David, apenstaartje, mail, punt, nl.', exampleEs: 'David, arroba, mail, punto, nl.', category: 'alfabet', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l5p-1',  dutch: 'Hoe spel je je naam?',                spanish: '¿Cómo se deletrea tu nombre?',        context: 'Deletrear' },
        { id: 'm1l5p-2',  dutch: 'Mijn naam is C-A-R-L-O-S.',           spanish: 'Mi nombre es C-A-R-L-O-S.',           context: 'Deletrear' },
        { id: 'm1l5p-3',  dutch: 'Wat is je achternaam?',               spanish: '¿Cuál es tu apellido?',               context: 'Preguntar' },
        { id: 'm1l5p-4',  dutch: 'Hoe spel je je achternaam?',          spanish: '¿Cómo se deletrea tu apellido?',      context: 'Deletrear' },
        { id: 'm1l5p-5',  dutch: 'Mijn achternaam begint met een Z.',   spanish: 'Mi apellido empieza con Z.',          context: 'Deletrear' },
        { id: 'm1l5p-6',  dutch: 'Mijn achternaam eindigt op een G.',   spanish: 'Mi apellido termina con G.',          context: 'Deletrear' },
        { id: 'm1l5p-7',  dutch: 'Kun je dat spellen?',                 spanish: '¿Puedes deletrear eso?',              context: 'Pedir' },
        { id: 'm1l5p-8',  dutch: 'Amsterdam spel je met een A.',        spanish: 'Ámsterdam se deletrea con A.',        context: 'Deletrear' },
        { id: 'm1l5p-9',  dutch: 'Nederland schrijf je met een N.',     spanish: 'Nederland se escribe con N.',         context: 'Deletrear' },
        { id: 'm1l5p-10', dutch: 'Kun je je e-mailadres spellen?',      spanish: '¿Puedes deletrear tu email?',         context: 'Pedir' },
        { id: 'm1l5p-11', dutch: 'Wat is je straatnaam?',               spanish: '¿Cuál es el nombre de tu calle?',     context: 'Preguntar' },
        { id: 'm1l5p-12', dutch: 'Sorry, kun je dat herhalen?',         spanish: 'Perdona, ¿puedes repetirlo?',         context: 'Pedir' },
        { id: 'm1l5p-13', dutch: 'Welke letter is dat?',                spanish: '¿Qué letra es esa?',                  context: 'Preguntar' },
      ],
    },
    {
      // Texto informativo sobre los apellidos neerlandeses. El anterior daba
      // consejos al alumno ("Nog een tip: versta je iets niet?") y llamaba a
      // David "Moreno", un apellido que ya no es el suyo. Aquí los datos son
      // reales y el deletreo aparece porque el tema lo pide.
      type: 'lezen',
      title: 'Namen in Nederland',
      textNl: `Veel mensen in Nederland hebben dezelfde achternaam.

De Jong is nummer één. Meer dan tachtigduizend mensen heten De Jong. Daarna komen Jansen, De Vries, Van den Berg en Van Dijk.

Lange namen
Nederlanders spellen hun naam vaak: bij de dokter, bij de gemeente en aan de telefoon. Sommige namen zijn lang. Oldenbarnevelt heeft veertien letters.

Een d of een t?
Veel namen eindigen op een d of op een t. Aan de telefoon vragen mensen dus altijd: met een d of met een t? Rembrandt eindigt op een t. Van Dijk eindigt op een k.

Het apenstaartje
In een e-mailadres staat het teken @. In het Nederlands heet dat teken apenstaartje.`,
      textEs: `Mucha gente en Países Bajos tiene el mismo apellido.

De Jong es el número uno. Más de ochenta mil personas se apellidan De Jong. Después vienen Jansen, De Vries, Van den Berg y Van Dijk.

Nombres largos
Los neerlandeses deletrean su nombre a menudo: en el médico, en el ayuntamiento y por teléfono. Algunos nombres son largos. Oldenbarnevelt tiene catorce letras.

¿Con d o con t?
Muchos nombres terminan en d o en t. Por teléfono la gente pregunta siempre: ¿con d o con t? Rembrandt termina en t. Van Dijk termina en k.

La arroba
En una dirección de correo está el signo @. En neerlandés ese signo se llama apenstaartje (rabito de mono).`,
      exercises: [
        { id: 'm1l5lz-1', type: 'multiple_choice', prompt: '¿Cuál es el apellido más común de Países Bajos?', options: ['De Jong', 'Jansen', 'Van Dijk', 'De Vries'], correctAnswer: 'De Jong', explanation: '"De Jong is nummer één."' },
        { id: 'm1l5lz-2', type: 'multiple_choice', prompt: '¿Cuánta gente se apellida así?', options: ['Más de ochenta mil', 'Ochocientas', 'Ocho mil', 'No lo dice'], correctAnswer: 'Más de ochenta mil', explanation: '"Meer dan tachtigduizend mensen."' },
        { id: 'm1l5lz-3', type: 'multiple_choice', prompt: 'Hoeveel letters heeft de achternaam Oldenbarnevelt?', options: ['Veertien', 'Twaalf', 'Achttien', 'Twintig'], correctAnswer: 'Veertien', explanation: '"Oldenbarnevelt heeft veertien letters."' },
        { id: 'm1l5lz-4', type: 'multiple_choice', prompt: 'Según el texto, ¿dónde se deletrea el nombre a menudo?', options: ['En el médico, el ayuntamiento y por teléfono', 'Solo en el colegio', 'Solo por teléfono', 'En el supermercado'], correctAnswer: 'En el médico, el ayuntamiento y por teléfono', explanation: '"bij de dokter, bij de gemeente en aan de telefoon".' },
        { id: 'm1l5lz-5', type: 'multiple_choice', prompt: 'Met welke letter eindigt Rembrandt?', options: ['Met een t', 'Met een d', 'Met een k', 'Met een n'], correctAnswer: 'Met een t', explanation: '"Rembrandt eindigt op een t." Es la pregunta clásica al teléfono.' },
        { id: 'm1l5lz-6', type: 'multiple_choice', prompt: 'En Van Dijk?', options: ['Met een k', 'Met een t', 'Met een d', 'Met een j'], correctAnswer: 'Met een k', explanation: '"Van Dijk eindigt op een k."' },
        { id: 'm1l5lz-7', type: 'multiple_choice', prompt: '¿Cómo se llama el signo @ en neerlandés?', options: ['Apenstaartje', 'At', 'Krul', 'Slinger'], correctAnswer: 'Apenstaartje', explanation: 'Literalmente, "rabito de mono".' },
        { id: 'm1l5lz-8', type: 'true_false', prompt: 'Todos los apellidos neerlandeses terminan en d.', correctAnswer: 'falso', explanation: 'Terminan en d o en t, y otros en otra letra: Van Dijk acaba en k.' },
        { id: 'm1l5lz-9', type: 'multiple_choice', prompt: '¿Cuál de estos NO está entre los cinco primeros?', options: ['De Boer', 'Jansen', 'De Vries', 'Van den Berg'], correctAnswer: 'De Boer', explanation: 'Los cinco del texto son De Jong, Jansen, De Vries, Van den Berg y Van Dijk.' },
        { id: 'm1l5lz-10', type: 'fill_blank', prompt: 'In het Nederlands heet het teken @ een ___.', correctAnswer: 'apenstaartje', hint: 'rabito de mono' },
        { id: 'm1l5lz-11', type: 'fill_blank', prompt: 'Hoe ___ je dat? (¿cómo se deletrea?)', correctAnswer: 'spel', hint: 'del verbo spellen, con "je"' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm1d5',
        title: 'Hoe spel je dat?',
        context: 'Anna kent de achternaam van David nog niet. Ze spellen allebei hun naam. Let op de letters.',
        lines: [
          { id: 'm1d5-1', speaker: 'Anna', dutch: 'Hoi David! Wat is je achternaam?', spanish: '¡Hola David! ¿Cuál es tu apellido?' },
          { id: 'm1d5-2', speaker: 'David', dutch: 'Martínez. Met een z aan het eind.', spanish: 'Martínez. Con una z al final.' },
          { id: 'm1d5-3', speaker: 'Anna', dutch: 'Hoe spel je dat?', spanish: '¿Cómo se deletrea?' },
          { id: 'm1d5-4', speaker: 'David', dutch: 'M, A, R, T, I, N, E, Z.', spanish: 'M, A, R, T, I, N, E, Z.' },
          { id: 'm1d5-5', speaker: 'Anna', dutch: 'Dank je. Mijn achternaam is lang.', spanish: 'Gracias. Mi apellido es largo.' },
          { id: 'm1d5-6', speaker: 'David', dutch: 'Hoe heet je dan?', spanish: '¿Cómo te llamas entonces?' },
          { id: 'm1d5-7', speaker: 'Anna', dutch: 'Anna van Oldenbarnevelt.', spanish: 'Anna van Oldenbarnevelt.' },
          { id: 'm1d5-8', speaker: 'David', dutch: 'Poeh! Hoe spel je dat?', spanish: '¡Uf! ¿Cómo se deletrea?' },
          { id: 'm1d5-9', speaker: 'Anna', dutch: 'V, A, N. Dan O, L, D, E, N, B, A, R, N, E, V, E, L, T.', spanish: 'V, A, N. Luego O, L, D, E, N, B, A, R, N, E, V, E, L, T.' },
          { id: 'm1d5-10', speaker: 'David', dutch: 'Eindigt het op een t? Niet op een d?', spanish: '¿Termina en t? ¿No en d?' },
          { id: 'm1d5-11', speaker: 'Anna', dutch: 'Nee, op een t. Veel mensen schrijven een d.', spanish: 'No, en t. Mucha gente escribe una d.' },
          { id: 'm1d5-12', speaker: 'David', dutch: 'En wat is je e-mailadres?', spanish: '¿Y cuál es tu correo electrónico?' },
          { id: 'm1d5-13', speaker: 'Anna', dutch: 'anna, apenstaartje, gmail, punt com.', spanish: 'anna, arroba, gmail, punto com.' },
          { id: 'm1d5-14', speaker: 'David', dutch: 'Apenstaartje! Wat een leuk woord.', spanish: '¡«Apenstaartje»! Qué palabra tan bonita.' },
          { id: 'm1d5-15', speaker: 'Anna', dutch: 'Ja, hè? Kun je jouw voornaam nog een keer spellen?', spanish: 'Sí, ¿verdad? ¿Puedes deletrear tu nombre otra vez?' },
          { id: 'm1d5-16', speaker: 'David', dutch: 'D, A, V, I, D. Makkelijk!', spanish: 'D, A, V, I, D. ¡Fácil!' },
        ],
      },
      exercises: [
        { id: 'm1d5q-1', type: 'multiple_choice', prompt: '¿Cuál es el apellido de David?', options: ['Martínez', 'Guerrero', 'Van Oldenbarnevelt', 'No lo dice'], correctAnswer: 'Martínez', explanation: '"Martínez. Met een z aan het eind".' },
        { id: 'm1d5q-2', type: 'multiple_choice', prompt: 'Met welke letter eindigt Martínez?', options: ['Met een z', 'Met een s', 'Met een t', 'Met een d'], correctAnswer: 'Met een z', explanation: '"Met een z aan het eind".' },
        { id: 'm1d5q-3', type: 'multiple_choice', prompt: '¿En qué letra termina el apellido de Anna?', options: ['En t', 'En d', 'En s', 'En n'], correctAnswer: 'En t', explanation: '"Dat eindigt op een t".' },
        { id: 'm1d5q-4', type: 'multiple_choice', prompt: '¿Qué letra escribe mucha gente por error?', options: ['Una d', 'Una t', 'Una v', 'Una b'], correctAnswer: 'Una d', explanation: '"Veel mensen schrijven een d".' },
        { id: 'm1d5q-5', type: 'multiple_choice', prompt: '¿Qué es el "apenstaartje"?', options: ['La arroba @', 'El punto', 'El guion', 'La barra'], correctAnswer: 'La arroba @', explanation: 'Literalmente "colita de mono". Lo vas a necesitar para dar tu correo por teléfono.' },
        { id: 'm1d5q-6', type: 'true_false', prompt: 'El nombre de David es difícil de deletrear.', correctAnswer: 'falso', explanation: '"D, A, V, I, D. Makkelijk!"' },
        { id: 'm1d5q-7', type: 'fill_blank', prompt: 'Hoe ___ je dat? (¿cómo se deletrea?)', correctAnswer: 'spel', hint: 'del verbo spellen', explanation: '"Hoe spel je dat?" se pide todos los días en una ventanilla.' },
        { id: 'm1d5q-8', type: 'multiple_choice', prompt: '¿Cuál es el correo de Anna?', options: ['anna@gmail.com', 'ana@gmail.com', 'anna@gmail.nl', 'anna@haarlem.nl'], correctAnswer: 'anna@gmail.com', explanation: '"anna, apenstaartje, gmail, punt com".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l5e-1',  type: 'multiple_choice', prompt: '¿Cómo se llama la letra J en neerlandés?', options: ['jee', 'jota', 'ye', 'ji'], correctAnswer: 'jee', explanation: 'La J se llama "jee" (y en las palabras suena como la "y" de "ya").' },
        { id: 'm1l5e-2',  type: 'multiple_choice', prompt: '¿Cómo se llama la letra Y?', options: ['griekse ij', 'ye', 'doble i', 'wee'], correctAnswer: 'griekse ij', explanation: 'La Y se llama "griekse ij" (ij griega).' },
        { id: 'm1l5e-3',  type: 'multiple_choice', prompt: '"Victor" y "Willem": ¿con qué letra empieza cada uno?', options: ['Victor con V, Willem con W', 'Los dos con V', 'Los dos con W', 'Victor con W, Willem con V'], correctAnswer: 'Victor con V, Willem con W', explanation: 'El contraste V–W (vee vs. wee) es el clásico para hispanohablantes.' },
        { id: 'm1l5e-4',  type: 'multiple_choice', prompt: '¿Cómo suena la C antes de "e" o "i"?', options: ['Como "s"', 'Como "k"', 'Como "z" española', 'Como "ch"'], correctAnswer: 'Como "s"', explanation: 'C + e/i = sonido "s"; C + a/o/u = sonido "k".' },
        // ── Verdadero / Falso ──
        { id: 'm1l5e-5',  type: 'true_false', prompt: 'La G neerlandesa sale desde la garganta.', correctAnswer: 'verdadero', explanation: 'Como en "goed", "graag", "groen": salvo en el sur del país.' },
        { id: 'm1l5e-6',  type: 'true_false', prompt: 'La W se llama "doble uve" en neerlandés.', correctAnswer: 'falso', explanation: 'Se llama "wee".' },
        { id: 'm1l5e-7',  type: 'true_false', prompt: 'El nombre de una letra y su sonido son siempre iguales.', correctAnswer: 'falso', explanation: 'La letra se LLAMA "jee" pero SUENA como la "y" de "ya". Son cosas distintas.' },
        // ── Completar ──
        { id: 'm1l5e-8',  type: 'fill_blank', prompt: 'Mijn achternaam begint ___ een Z.', correctAnswer: 'met', hint: 'beginnen pide una preposición (¿con?)' },
        { id: 'm1l5e-9',  type: 'fill_blank', prompt: 'Mijn achternaam eindigt ___ een G.', correctAnswer: 'op', alsoAccept: ['met'], hint: 'eindigen op = terminar con' },
        { id: 'm1l5e-10', type: 'fill_blank', prompt: 'Hoe ___ je je naam?', correctAnswer: 'spel', hint: 'deletrear (¡en pregunta con je, sin -t!)' },
        // ── Ordenar frases ──
        { id: 'm1l5e-11', type: 'order_sentence', prompt: 'Ordena: "Perdona, ¿puedes repetirlo?"', options: ['Sorry,', 'kun', 'je', 'dat', 'herhalen?'], correctAnswer: 'Sorry, kun je dat herhalen?' },
        { id: 'm1l5e-12', type: 'order_sentence', prompt: 'Ordena: "¿Cómo se deletrea tu apellido?"', options: ['Hoe', 'spel', 'je', 'je', 'achternaam?'], correctAnswer: 'Hoe spel je je achternaam?' },
        // ── Sopa de letras ──
        { id: 'm1l5e-13', type: 'word_scramble', prompt: '¿Cómo se dice "deletrear"?', correctAnswer: 'spellen' },
        { id: 'm1l5e-14', type: 'word_scramble', prompt: '¿Cómo se dice "la letra"?', correctAnswer: 'letter', hint: 'de …' },
        // ── Letras que faltan ──
        { id: 'm1l5e-15', type: 'letter_dash', prompt: 'Completa: "el apellido"', correctAnswer: 'achternaam', hint: 'de …' },
        { id: 'm1l5e-16', type: 'letter_dash', prompt: 'Completa: "repetir"', correctAnswer: 'herhalen', hint: 'Sorry, kun je dat …?' },
        // ── Unir parejas ──
        { id: 'm1l5e-17', type: 'match_pairs', prompt: 'Une cada letra con su nombre neerlandés', correctAnswer: '', pairs: [
          { left: 'J', right: 'jee' },
          { left: 'W', right: 'wee' },
          { left: 'Y', right: 'griekse ij' },
          { left: 'G', right: 'gee' },
          { left: 'V', right: 'vee' },
        ] },
        { id: 'm1l5e-18', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de achternaam', right: 'el apellido' },
          { left: 'de voornaam', right: 'el nombre de pila' },
          { left: 'de straat', right: 'la calle' },
          { left: 'herhalen', right: 'repetir' },
          { left: 'spellen', right: 'deletrear' },
          { left: 'het apenstaartje', right: 'la arroba (@)' },
        ] },
        // ── Emoji ──
        { id: 'm1l5e-19', type: 'emoji_choice', prompt: '¿Qué emoji representa "het e-mailadres"?', options: ['📧', '🛣️', '📇', '🔁'], correctAnswer: '📧', explanation: '"Het e-mailadres" = la dirección de correo electrónico.' },
        { id: 'm1l5e-20', type: 'emoji_choice', prompt: '¿Qué emoji representa "het apenstaartje"?', options: ['🐒', '🐱', '🐦', '🐟'], correctAnswer: '🐒', explanation: 'La @ se llama "colita de mono": ¡por eso el mono!' },
        // ── El intruso ──
        { id: 'm1l5e-21', type: 'odd_one_out', prompt: '¿Cuál NO es el nombre de una letra?', options: ['jee', 'wee', 'gee', 'ja'], correctAnswer: 'ja', explanation: '"Ja" significa "sí"; jee (J), wee (W) y gee (G) son nombres de letras.' },
        { id: 'm1l5e-22', type: 'odd_one_out', prompt: '¿Qué nombre NO empieza con W?', options: ['Willem', 'Wouter', 'Victor', 'Wim'], correctAnswer: 'Victor', explanation: 'Victor empieza con V (vee); los otros con W (wee).' },
        // ── Escribir ──
        { id: 'm1l5e-23', type: 'write_answer', prompt: '¿Qué palabra es? H-U-I-S', correctAnswer: 'huis', hint: 'Une las letras: significa "casa"' },
        { id: 'm1l5e-24', type: 'write_answer', prompt: '¿Qué nombre es? A-N-N-A', correctAnswer: 'Anna', hint: 'La taalbuddy de David' },
        // ── Escuchar ──
        { id: 'm1l5e-25', type: 'listen_and_choose', prompt: 'Escucha el nombre de la letra: "vee"', options: ['V', 'W', 'B', 'F'], correctAnswer: 'V', explanation: '"Vee" es el nombre de la V; "wee" sería la W.' },
        { id: 'm1l5e-26', type: 'listen_and_choose', prompt: 'Escucha el nombre de la letra: "wee"', options: ['W', 'V', 'U', 'M'], correctAnswer: 'W' },
        { id: 'm1l5e-27', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Willem"', options: ['Willem', 'Villem', 'Wilem', 'Willen'], correctAnswer: 'Willem' },
        { id: 'm1l5e-28', type: 'listen_translate', prompt: 'Escucha y traduce: "Kun je dat herhalen?"', options: ['¿Puedes', 'repetir', 'eso?', 'deletrear', '¿Quieres', 'ahora?'], correctAnswer: '¿Puedes repetir eso?' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l5e-31', type: 'true_false', prompt: 'La "@" del email se llama "apenstaartje" (colita de mono).', correctAnswer: 'verdadero', explanation: 'Así deletrea Anna su email: "anna, apenstaartje, gmail, punt com".' },
        { id: 'm1l5e-32', type: 'listen_translate', prompt: 'Escucha y traduce: "Hoe spel je je naam?"', options: ['¿Cómo', 'se', 'deletrea', 'tu', 'nombre?', 'apellido?', 'escribe', '¿Cuál'], correctAnswer: '¿Cómo se deletrea tu nombre?' },
        { id: 'm1l5e-33', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn achternaam begint met een Z"', options: ['Mi', 'apellido', 'empieza', 'con', 'Z', 'termina', 'nombre', 'una'], correctAnswer: 'Mi apellido empieza con Z', alsoAccept: ['Mi apellido empieza con una Z'] },
        { id: 'm1l5e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "Wat is je achternaam?"', options: ['¿Cuál', 'es', 'tu', 'apellido?', 'nombre?', 'calle?', '¿Cómo'], correctAnswer: '¿Cuál es tu apellido?' },
        { id: 'm1l5e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Kun je je e-mailadres spellen?"', options: ['¿Puedes', 'deletrear', 'tu', 'email?', 'repetir', 'nombre?', 'escribir'], correctAnswer: '¿Puedes deletrear tu email?' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────── */

const m1_les6: Lesson = {
  id: 'les-6-uitspraak-klinkers',
  moduleId: 'over-jou',
  title: 'Les 6 — Uitspraak | a/aa – e/ee – o/oo',
  subtitle: 'Vocales cortas y largas',
  order: 6,
  learningObjective: 'Distinguir vocales cortas y largas, y entender la regla de las sílabas abiertas y cerradas',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Korte en lange klinkers',
      intro: 'En neerlandés la duración de la vocal puede cambiar el SIGNIFICADO de una palabra: *man* (hombre) no es lo mismo que *maan* (luna). Hoy aprendes a oír la diferencia y la regla de ortografía que hay detrás.',
      objectives: [
        'Reconocer y pronunciar vocales cortas y largas',
        'Entender las sílabas abiertas y cerradas',
        'Aplicar la regla: maan → manen, boom → bomen',
      ],
      sections: [
        {
          heading: '👂 Corta vs. larga: cambia el significado',
          body: 'Una vocal escrita DOS veces se pronuncia larga:',
          items: [
            { nl: 'kam → kaas', es: 'peine (corta) → queso (larga)' },
            { nl: 'pet → peer', es: 'gorra (corta) → pera (larga)' },
            { nl: 'bol → boom', es: 'bola (corta) → árbol (larga)' },
            { nl: 'bus → buur', es: 'autobús (corta) → vecino (larga)' },
            { nl: 'man → maan', es: 'hombre (corta) → luna (larga)' },
            { nl: 'geld → geel', es: 'dinero (corta) → amarillo (larga)' },
          ],
        },
        {
          heading: '🧱 Sílabas cerradas y abiertas',
          body: '**Sílaba cerrada** = termina en consonante (*man, kat, bos, bus*): una sola vocal se pronuncia CORTA. **Sílaba abierta** = termina en vocal (*ma-, ka-, bo-*): una sola vocal se pronuncia LARGA.',
        },
        {
          heading: '✍️ La regla de ortografía',
          body: 'En *maan, boom, been, muur* la vocal es larga y la sílaba cerrada → se escriben DOS vocales. Al añadir otra sílaba, la primera queda abierta: **ma-nen, bo-men, be-nen, mu-ren**, y como la sílaba abierta ya suena larga, basta UNA vocal. Por eso: **maan → manen, boom → bomen, been → benen, muur → muren**. ¡La pronunciación NO cambia, solo la escritura! "Maan" y la primera sílaba de "manen" suenan exactamente igual.',
        },
      ],
      tip: 'Regla de oro: sílaba cerrada + vocal larga → escribe DOS vocales (maan, boom). Al añadir una sílaba, se abre y basta UNA (manen, bomen). La pronunciación no cambia: solo la escritura.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm1l6v-man',   dutch: 'de man',   spanish: 'el hombre',        article: 'de',  emoji: '👨', color: '#1D0084', exampleNl: 'De man kijkt naar de maan.',  exampleEs: 'El hombre mira la luna.',      category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-maan',  dutch: 'de maan',  spanish: 'la luna',          article: 'de',  emoji: '🌙', color: '#025dc7', exampleNl: 'De maan is groot en geel.',   exampleEs: 'La luna es grande y amarilla.', category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-kam',   dutch: 'de kam',   spanish: 'el peine',         article: 'de',  emoji: '💇', color: '#0b4db5', exampleNl: 'De kam is voor je haar.',     exampleEs: 'El peine es para tu pelo.',    category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-pet',   dutch: 'de pet',   spanish: 'la gorra',         article: 'de',  emoji: '🧢', color: '#0a3d9e', exampleNl: 'Ik heb een blauwe pet.',      exampleEs: 'Tengo una gorra azul.',        category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-peer',  dutch: 'de peer',  spanish: 'la pera',          article: 'de',  emoji: '🍐', color: '#1440a0', exampleNl: 'Ik eet een peer.',            exampleEs: 'Como una pera.',               category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-bol',   dutch: 'de bol',   spanish: 'la bola',          article: 'de',  emoji: '⚽', color: '#0d5bbf', exampleNl: 'De bol is rond.',             exampleEs: 'La bola es redonda.',          category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-boom',  dutch: 'de boom',  spanish: 'el árbol',         article: 'de',  emoji: '🌳', color: '#1D0084', exampleNl: 'De boom is groot.',           exampleEs: 'El árbol es grande.',          category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-bus',   dutch: 'de bus',   spanish: 'el autobús',       article: 'de',  emoji: '🚌', color: '#025dc7', exampleNl: 'De bus komt.',                exampleEs: 'El autobús viene.',            category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-buur',  dutch: 'de buur',  spanish: 'el vecino / la vecina', article: 'de', emoji: '🏘️', color: '#0b4db5', exampleNl: 'Mijn buur drinkt koffie.', exampleEs: 'Mi vecino toma café.',        category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-muur',  dutch: 'de muur',  spanish: 'la pared',         article: 'de',  emoji: '🧱', color: '#0a3d9e', exampleNl: 'De muur is wit.',             exampleEs: 'La pared es blanca.',          category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-geld',  dutch: 'het geld', spanish: 'el dinero',        article: 'het', emoji: '💰', color: '#1440a0', exampleNl: 'Ik heb geld voor de bus.',    exampleEs: 'Tengo dinero para el autobús.', category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-wiel',  dutch: 'het wiel', spanish: 'la rueda',         article: 'het', emoji: '🛞', color: '#0d5bbf', exampleNl: 'Het wiel van de fiets.',      exampleEs: 'La rueda de la bicicleta.',    category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-boot',  dutch: 'de boot',  spanish: 'el barco',         article: 'de',  emoji: '⛵', color: '#1D0084', exampleNl: 'De boot vaart op de zee.',    exampleEs: 'El barco navega por el mar.',  category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-kat',   dutch: 'de kat',   spanish: 'el gato',          article: 'de',  emoji: '🐱', color: '#025dc7', exampleNl: 'De kat slaapt.',              exampleEs: 'El gato duerme.',              category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-zon',   dutch: 'de zon',   spanish: 'el sol',           article: 'de',  emoji: '☀️', color: '#0b4db5', exampleNl: 'De zon schijnt.',             exampleEs: 'El sol brilla.',               category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-bos',   dutch: 'het bos',  spanish: 'el bosque',        article: 'het', emoji: '🌲', color: '#0a3d9e', exampleNl: 'Het bos is mooi.',            exampleEs: 'El bosque es hermoso.',        category: 'kort', difficulty: 'A0' },
        { id: 'm1l6v-zee',   dutch: 'de zee',   spanish: 'el mar',           article: 'de',  emoji: '🌊', color: '#1440a0', exampleNl: 'De zee is mooi.',             exampleEs: 'El mar es hermoso.',           category: 'lang', difficulty: 'A0' },
        { id: 'm1l6v-krant', dutch: 'de krant', spanish: 'el periódico',     article: 'de',  emoji: '📰', color: '#0d5bbf', exampleNl: 'Ik lees een krant.',          exampleEs: 'Leo un periódico.',            category: 'kort', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm1l6p-1',  dutch: 'De kat slaapt.',      spanish: 'El gato duerme.',          context: 'Vocal corta' },
        { id: 'm1l6p-2',  dutch: 'Ik pak de tas.',      spanish: 'Cojo el bolso.',           context: 'Vocal corta' },
        { id: 'm1l6p-3',  dutch: 'Ik heb een pen.',     spanish: 'Tengo un bolígrafo.',      context: 'Vocal corta' },
        { id: 'm1l6p-4',  dutch: 'De vis zwemt.',       spanish: 'El pez nada.',             context: 'Vocal corta' },
        { id: 'm1l6p-5',  dutch: 'De zon schijnt.',     spanish: 'El sol brilla.',           context: 'Vocal corta' },
        { id: 'm1l6p-6',  dutch: 'Het bos is mooi.',    spanish: 'El bosque es hermoso.',    context: 'Vocal corta' },
        { id: 'm1l6p-7',  dutch: 'De klok klinkt.',     spanish: 'El reloj suena.',          context: 'Vocal corta' },
        { id: 'm1l6p-8',  dutch: 'De bus komt.',        spanish: 'El autobús viene.',        context: 'Vocal corta' },
        { id: 'm1l6p-9',  dutch: 'Ik eet kaas.',        spanish: 'Como queso.',              context: 'Vocal larga' },
        { id: 'm1l6p-10', dutch: 'Ik lees een krant.',  spanish: 'Leo un periódico.',        context: 'Vocal larga' },
        { id: 'm1l6p-11', dutch: 'De boom is groot.',   spanish: 'El árbol es grande.',      context: 'Vocal larga' },
        { id: 'm1l6p-12', dutch: 'Ik koop brood.',      spanish: 'Compro pan.',              context: 'Vocal larga' },
        { id: 'm1l6p-13', dutch: 'Ik woon hier.',       spanish: 'Vivo aquí.',               context: 'Vocal larga' },
        { id: 'm1l6p-14', dutch: 'De zee is mooi.',     spanish: 'El mar es hermoso.',       context: 'Vocal larga' },
        { id: 'm1l6p-15', dutch: 'Het vuur is hoog.',   spanish: 'El fuego es alto.',        context: 'Vocal larga' },
      ],
    },
    {
      // Texto informativo sobre el clima. El anterior era David en el parque y
      // decía en voz alta "David oefent de klanken van deze les": el texto se
      // delataba como ejercicio. Las vocales cortas y largas de la lección
      // (zon, maan, boom, zee) salen aquí porque el tema las trae puestas.
      type: 'lezen',
      title: 'Het weer in Nederland',
      textNl: `Het weer in Nederland verandert vaak. Soms is er op dezelfde dag zon, regen en wind.

De zon
De zon schijnt ongeveer zestienhonderd uur per jaar. In Spanje schijnt de zon bijna drieduizend uur per jaar.

De regen
Het regent in Nederland ongeveer honderddertig dagen per jaar. In oktober regent het veel. In april regent het minder.

Warm en koud
In de zomer is het ongeveer tweeëntwintig graden. In de winter is het ongeveer vier graden. Het sneeuwt maar een paar dagen per jaar.

De wind
Aan de zee waait het bijna elke dag. Daarom staan er in Nederland veel molens.`,
      textEs: `El tiempo en Países Bajos cambia a menudo. A veces hay sol, lluvia y viento el mismo día.

El sol
El sol luce unas mil seiscientas horas al año. En España el sol luce casi tres mil horas al año.

La lluvia
En Países Bajos llueve unos ciento treinta días al año. En octubre llueve mucho. En abril llueve menos.

Calor y frío
En verano hace unos veintidós grados. En invierno hace unos cuatro grados. Nieva solo unos pocos días al año.

El viento
Junto al mar sopla el viento casi todos los días. Por eso en Países Bajos hay muchos molinos.`,
      exercises: [
        { id: 'm1l6lz-1', type: 'multiple_choice', prompt: '¿Cuántas horas de sol al año hay en Países Bajos?', options: ['Unas mil seiscientas', 'Unas tres mil', 'Unas ciento treinta', 'No lo dice'], correctAnswer: 'Unas mil seiscientas', explanation: '"ongeveer zestienhonderd uur per jaar".' },
        { id: 'm1l6lz-2', type: 'multiple_choice', prompt: '¿Y en España?', options: ['Casi tres mil', 'Mil seiscientas', 'Dos mil', 'No lo dice'], correctAnswer: 'Casi tres mil', explanation: '"bijna drieduizend uur per jaar": casi el doble.' },
        { id: 'm1l6lz-3', type: 'multiple_choice', prompt: '¿Cuántos días al año llueve?', options: ['Unos ciento treinta', 'Unos treinta', 'Unos trescientos', 'Casi todos'], correctAnswer: 'Unos ciento treinta', explanation: '"ongeveer honderddertig dagen per jaar".' },
        { id: 'm1l6lz-4', type: 'multiple_choice', prompt: '¿En qué mes llueve mucho?', options: ['En octubre', 'En abril', 'En julio', 'En enero'], correctAnswer: 'En octubre', explanation: '"In oktober regent het veel." En abril, menos.' },
        { id: 'm1l6lz-5', type: 'multiple_choice', prompt: '¿Cuántos grados hace en verano?', options: ['Unos veintidós', 'Unos cuatro', 'Unos treinta', 'Unos quince'], correctAnswer: 'Unos veintidós', explanation: '"ongeveer tweeëntwintig graden".' },
        { id: 'm1l6lz-6', type: 'multiple_choice', prompt: '¿Y en invierno?', options: ['Unos cuatro', 'Unos veintidós', 'Bajo cero', 'Unos diez'], correctAnswer: 'Unos cuatro', explanation: '"ongeveer vier graden".' },
        { id: 'm1l6lz-7', type: 'true_false', prompt: 'En Países Bajos nieva mucho.', correctAnswer: 'falso', explanation: '"Het sneeuwt maar een paar dagen per jaar."' },
        { id: 'm1l6lz-8', type: 'multiple_choice', prompt: '¿Dónde sopla el viento casi todos los días?', options: ['Junto al mar', 'En el bosque', 'En la ciudad', 'En el sur'], correctAnswer: 'Junto al mar', explanation: '"Aan de zee waait het bijna elke dag."' },
        { id: 'm1l6lz-9', type: 'multiple_choice', prompt: 'Según el texto, ¿por qué hay tantos molinos?', options: ['Por el viento', 'Por la lluvia', 'Por el sol', 'Por el mar'], correctAnswer: 'Por el viento', explanation: '"Daarom staan er in Nederland veel molens": daarom = por eso.' },
        { id: 'm1l6lz-10', type: 'fill_blank', prompt: 'In de zomer is het ongeveer ___ graden. (en letras)', correctAnswer: 'tweeëntwintig', hint: '22: primero la unidad, luego la decena' },
        { id: 'm1l6lz-11', type: 'true_false', prompt: 'En Países Bajos puede haber sol, lluvia y viento el mismo día.', correctAnswer: 'verdadero', explanation: '"Soms is er op dezelfde dag zon, regen en wind."' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm1d6',
        title: 'Een ochtend in de zon',
        context: 'David zit buiten met de krant. Anna komt langs. Let op de korte en de lange klinkers: man en maan, zon en zoon, bos en boot.',
        lines: [
          { id: 'm1d6-1', speaker: 'Anna', dutch: 'Goedemorgen David! Wat doe je hier?', spanish: '¡Buenos días David! ¿Qué haces aquí?' },
          { id: 'm1d6-2', speaker: 'David', dutch: 'Ik lees de krant in de zon.', spanish: 'Leo el periódico al sol.' },
          { id: 'm1d6-3', speaker: 'Anna', dutch: 'Lekker. Is dat jouw kat?', spanish: 'Qué bien. ¿Es tuyo ese gato?' },
          { id: 'm1d6-4', speaker: 'David', dutch: 'Nee, die kat is van de buurman. Hij zit altijd op de muur.', spanish: 'No, ese gato es del vecino. Siempre está en la pared.' },
          { id: 'm1d6-5', speaker: 'Anna', dutch: 'En daar loopt de zoon van mijn buurvrouw.', spanish: 'Y por ahí va el hijo de mi vecina.' },
          { id: 'm1d6-6', speaker: 'David', dutch: 'Met deze zon is het lekker buiten.', spanish: 'Con este sol se está bien fuera.' },
          { id: 'm1d6-7', speaker: 'Anna', dutch: 'Ja! En kijk die grote boom.', spanish: '¡Sí! Y mira ese árbol tan grande.' },
          { id: 'm1d6-8', speaker: 'David', dutch: 'Mooi, hè? Ik zit hier elke ochtend.', spanish: 'Bonito, ¿eh? Me siento aquí todas las mañanas.' },
          { id: 'm1d6-9', speaker: 'Anna', dutch: 'Ga je vandaag naar het bos?', spanish: '¿Vas hoy al bosque?' },
          { id: 'm1d6-10', speaker: 'David', dutch: 'Nee, ik ga naar de zee. Met de bus.', spanish: 'No, voy al mar. En autobús.' },
          { id: 'm1d6-11', speaker: 'Anna', dutch: 'Met de bus? Niet met de fiets?', spanish: '¿En autobús? ¿No en bici?' },
          { id: 'm1d6-12', speaker: 'David', dutch: 'Mijn wiel is stuk. En een nieuwe fiets kost veel geld.', spanish: 'Se me ha roto una rueda. Y una bici nueva cuesta mucho dinero.' },
          { id: 'm1d6-13', speaker: 'Anna', dutch: 'Dat is waar. Neem je een boot op zee?', spanish: 'Es verdad. ¿Coges un barco en el mar?' },
          { id: 'm1d6-14', speaker: 'David', dutch: 'Nee hoor, ik loop alleen. En ik eet een peer op het strand.', spanish: 'Qué va, solo camino. Y me como una pera en la playa.' },
          { id: 'm1d6-15', speaker: 'Anna', dutch: 'Wat een goed plan. Vanavond is de maan mooi, zeggen ze.', spanish: 'Qué buen plan. Esta noche la luna está bonita, dicen.' },
          { id: 'm1d6-16', speaker: 'David', dutch: 'Dan kijk ik vanavond naar de maan. Fijne dag!', spanish: 'Pues esta noche miro la luna. ¡Buen día!' },
        ],
      },
      exercises: [
        { id: 'm1d6q-1', type: 'multiple_choice', prompt: '¿Qué hace David al principio?', options: ['Lee el periódico al sol', 'Pasea al gato', 'Espera el autobús', 'Arregla la bici'], correctAnswer: 'Lee el periódico al sol', explanation: '"Ik lees de krant in de zon".' },
        { id: 'm1d6q-2', type: 'multiple_choice', prompt: '¿De quién es el gato?', options: ['Del vecino', 'De David', 'De Anna', 'De nadie'], correctAnswer: 'Del vecino', explanation: '"die kat is van de buurman".' },
        { id: 'm1d6q-3', type: 'multiple_choice', prompt: '¿Adónde va hoy David?', options: ['Al mar', 'Al bosque', 'Al centro', 'A casa de Anna'], correctAnswer: 'Al mar', explanation: '"ik ga naar de zee".' },
        { id: 'm1d6q-4', type: 'multiple_choice', prompt: '¿Cómo va?', options: ['En autobús', 'En bici', 'Andando', 'En coche'], correctAnswer: 'En autobús', explanation: '"Met de bus".' },
        { id: 'm1d6q-5', type: 'multiple_choice', prompt: '¿Por qué no va en bici?', options: ['Se le ha roto una rueda', 'No tiene bici', 'Está lejos', 'Llueve'], correctAnswer: 'Se le ha roto una rueda', explanation: '"Mijn wiel is stuk".' },
        { id: 'm1d6q-6', type: 'multiple_choice', prompt: '¿Qué se va a comer en la playa?', options: ['Una pera', 'Un bocadillo', 'Un helado', 'Queso'], correctAnswer: 'Una pera', explanation: '"ik eet een peer op het strand".' },
        { id: 'm1d6q-7', type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre "zon" y "zoon"?', options: ['zon es el sol, zoon es el hijo', 'Son lo mismo', 'zoon es el sol', 'zon es la luna'], correctAnswer: 'zon es el sol, zoon es el hijo', explanation: 'Vocal corta y vocal larga: cambiar la duración cambia la palabra entera.' },
        { id: 'm1d6q-8', type: 'multiple_choice', prompt: '¿Cuál lleva la vocal LARGA?', options: ['maan', 'man', 'kat', 'bos'], correctAnswer: 'maan', explanation: 'Maan (luna) es larga; man (hombre) es corta.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm1l6e-1',  type: 'multiple_choice', prompt: '¿Qué significa "de maan"?', options: ['La luna', 'El hombre', 'La pared', 'El mar'], correctAnswer: 'La luna', explanation: '"De maan" (aa larga) = luna; "de man" (a corta) = hombre.' },
        { id: 'm1l6e-2',  type: 'multiple_choice', prompt: '¿Cuál es el plural de "boom"?', options: ['bomen', 'boomen', 'booms', 'bomes'], correctAnswer: 'bomen', explanation: 'La sílaba se abre (bo-men) y basta una vocal: boom → bomen.' },
        { id: 'm1l6e-3',  type: 'multiple_choice', prompt: '¿Cuál de estas palabras tiene vocal LARGA?', options: ['kaas', 'kam', 'kat', 'bus'], correctAnswer: 'kaas', explanation: 'La doble "aa" de kaas se pronuncia larga; kam, kat y bus llevan vocal corta.' },
        { id: 'm1l6e-4',  type: 'multiple_choice', prompt: 'Una sílaba CERRADA termina en…', options: ['consonante', 'vocal', 'dos vocales', 'la letra n'], correctAnswer: 'consonante', explanation: 'Cerrada = termina en consonante (man, kat); abierta = termina en vocal (ma-, ka-).' },
        // ── Verdadero / Falso ──
        { id: 'm1l6e-5',  type: 'true_false', prompt: '"Kam" y "kaas" se pronuncian con la misma "a".', correctAnswer: 'falso', explanation: 'La "a" de kam es corta; la "aa" de kaas es larga. ¡Y cambia el significado!' },
        { id: 'm1l6e-6',  type: 'true_false', prompt: '"Maan" y la primera sílaba de "manen" suenan exactamente igual.', correctAnswer: 'verdadero', explanation: 'Solo cambia la ortografía, no la pronunciación.' },
        { id: 'm1l6e-7',  type: 'true_false', prompt: '"Geel" significa dinero.', correctAnswer: 'falso', explanation: '"Geel" (ee larga) = amarillo; "geld" (e corta) = dinero.' },
        // ── Completar ──
        { id: 'm1l6e-8',  type: 'fill_blank', prompt: 'De ___ schijnt. (el sol)', correctAnswer: 'zon', hint: 'Vocal corta' },
        { id: 'm1l6e-9',  type: 'fill_blank', prompt: 'Plural: één boom, twee ___', correctAnswer: 'bomen', hint: 'La sílaba se abre: una sola o' },
        { id: 'm1l6e-10', type: 'fill_blank', prompt: 'Plural: één muur, twee ___', correctAnswer: 'muren', hint: 'muur → mu-ren' },
        { id: 'm1l6e-11', type: 'fill_blank', prompt: 'Ik eet brood met ___. (queso)', correctAnswer: 'kaas', hint: 'Vocal larga: aa' },
        // ── Ordenar frases ──
        { id: 'm1l6e-12', type: 'order_sentence', prompt: 'Ordena: "El árbol es grande."', options: ['De', 'boom', 'is', 'groot'], correctAnswer: 'De boom is groot' },
        { id: 'm1l6e-13', type: 'order_sentence', prompt: 'Ordena: "Leo un periódico."', options: ['Ik', 'lees', 'een', 'krant'], correctAnswer: 'Ik lees een krant' },
        // ── Sopa de letras ──
        { id: 'm1l6e-14', type: 'word_scramble', prompt: '¿Cómo se dice "el periódico"?', correctAnswer: 'krant', hint: 'de …' },
        { id: 'm1l6e-15', type: 'word_scramble', prompt: '¿Cómo se dice "el vecino"?', correctAnswer: 'buur', hint: 'Vocal larga: uu' },
        // ── Letras que faltan ──
        { id: 'm1l6e-16', type: 'letter_dash', prompt: 'Completa: "el pan"', correctAnswer: 'brood', hint: 'Ik koop … (vocal larga oo)' },
        { id: 'm1l6e-17', type: 'letter_dash', prompt: 'Completa: "la pared"', correctAnswer: 'muur', hint: 'Vocal larga uu' },
        // ── Unir parejas ──
        { id: 'm1l6e-18', type: 'match_pairs', prompt: 'Une cada palabra con su traducción (¡ojo con las parejas mínimas!)', correctAnswer: '', pairs: [
          { left: 'de man', right: 'el hombre' },
          { left: 'de maan', right: 'la luna' },
          { left: 'het geld', right: 'el dinero' },
          { left: 'geel', right: 'amarillo' },
          { left: 'de bus', right: 'el autobús' },
          { left: 'de buur', right: 'el vecino' },
        ] },
        { id: 'm1l6e-19', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de kam', right: 'el peine' },
          { left: 'de kaas', right: 'el queso' },
          { left: 'de pet', right: 'la gorra' },
          { left: 'de peer', right: 'la pera' },
          { left: 'de bol', right: 'la bola' },
          { left: 'de boom', right: 'el árbol' },
        ] },
        // ── Emoji ──
        { id: 'm1l6e-20', type: 'emoji_choice', prompt: '¿Qué emoji representa "de boom"?', options: ['🌳', '🌙', '🧀', '🚌'], correctAnswer: '🌳', explanation: '"De boom" = el árbol (oo larga).' },
        { id: 'm1l6e-21', type: 'emoji_choice', prompt: '¿Qué emoji representa "de kaas"?', options: ['🧀', '🧢', '🍐', '📰'], correctAnswer: '🧀', explanation: '"De kaas" = el queso (aa larga).' },
        // ── El intruso ──
        { id: 'm1l6e-22', type: 'odd_one_out', prompt: '¿Cuál tiene vocal CORTA? (las otras son largas)', options: ['kaas', 'peer', 'boom', 'pet'], correctAnswer: 'pet', explanation: 'Pet (gorra) lleva "e" corta; kaas, peer y boom llevan vocal larga.' },
        { id: 'm1l6e-23', type: 'odd_one_out', prompt: '¿Cuál tiene vocal LARGA? (las otras son cortas)', options: ['man', 'kat', 'bus', 'maan'], correctAnswer: 'maan', explanation: 'Maan (luna) lleva "aa" larga; man, kat y bus son cortas.' },
        // ── Escribir ──
        { id: 'm1l6e-24', type: 'write_answer', prompt: 'Escribe el plural de "muur"', correctAnswer: 'muren', hint: 'La sílaba se abre: una sola u' },
        { id: 'm1l6e-25', type: 'write_answer', prompt: 'Escribe en neerlandés: "El sol brilla"', correctAnswer: 'De zon schijnt', hint: 'schijnen = brillar' },
        // ── Escuchar ──
        { id: 'm1l6e-26', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "maan"', options: ['maan', 'man', 'manen', 'mannen'], correctAnswer: 'maan', explanation: 'La "aa" larga te dice que es maan (luna), no man (hombre).' },
        { id: 'm1l6e-27', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "buur"', options: ['buur', 'bus', 'boer', 'bar'], correctAnswer: 'buur' },
        { id: 'm1l6e-28', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "peer"', options: ['peer', 'pet', 'per', 'peren'], correctAnswer: 'peer' },
        { id: 'm1l6e-29', type: 'listen_translate', prompt: 'Escucha y traduce: "De kat slaapt"', options: ['El', 'gato', 'duerme', 'come', 'perro', 'La'], correctAnswer: 'El gato duerme' },
        { id: 'm1l6e-30', type: 'listen_translate', prompt: 'Escucha y traduce: "Het bos is mooi"', options: ['El', 'bosque', 'es', 'hermoso', 'mar', 'grande'], correctAnswer: 'El bosque es hermoso' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm1l6e-32', type: 'true_false', prompt: 'La "a" de "man" es larga.', correctAnswer: 'falso', explanation: 'Es corta; la larga es la "aa" de "maan".' },
        { id: 'm1l6e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "De boom is groot"', options: ['El', 'árbol', 'es', 'grande', 'barco', 'pequeño', 'La'], correctAnswer: 'El árbol es grande' },
        { id: 'm1l6e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik lees een krant"', options: ['Leo', 'un', 'periódico', 'Compro', 'pan', 'libro'], correctAnswer: 'Leo un periódico' },
        { id: 'm1l6e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "De bus komt"', options: ['El', 'autobús', 'viene', 'barco', 'llega', 'La'], correctAnswer: 'El autobús viene', alsoAccept: ['El autobús llega'] },
        { id: 'm1l6e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "De zee is mooi"', options: ['El', 'mar', 'es', 'hermoso', 'bosque', 'grande', 'La'], correctAnswer: 'El mar es hermoso' },
      ],
    },
    { type: 'review' },
  ],
};

const m1_extra1: Lesson = {
  id: 'extra-kleuren',
  moduleId: 'over-jou',
  title: 'Extra | Kleuren',
  subtitle: 'Los colores',
  order: 1,
  isExtra: true,
  learningObjective: 'Conocer y usar los colores en neerlandés',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de colores.
      //
      // Se añade para que la lección no empiece directamente por los
      // ejercicios: el alumno abre primero la Samenvatting, ve de qué va y qué
      // se le va a pedir, y entra al Spreken sabiendo lo que escucha.
      //
      // Lo que se cuenta aquí NO es la lista de colores —para eso están las
      // flashcards— sino lo que hace falta para USARLOS: la -e del adjetivo,
      // licht/donker y las dos preguntas con las que sale el tema.
      type: 'summary',
      title: 'Kleuren',
      intro: 'Los colores se aprenden en una tarde, pero se usan mal durante meses: en neerlandés el color cambia de forma según la palabra que acompaña. Aquí tienes lo justo para decirlos bien, y luego los practicas de oído.',
      objectives: [
        'Reconocer los doce colores al oírlos, sin traducir',
        'Ponerle la -e al color cuando toca',
        'Preguntar y decir de qué color es algo',
      ],
      sections: [
        {
          heading: '🎨 Los doce que vas a ver',
          body: 'No hace falta que te los aprendas aquí. Los tienes uno a uno en las **flashcards**, y en el **Spreken** los reconoces de oído tocando el color, sin leer nada.',
          items: [
            { nl: 'rood · blauw · groen · geel', es: 'rojo · azul · verde · amarillo' },
            { nl: 'oranje · wit · zwart · grijs', es: 'naranja · blanco · negro · gris' },
            { nl: 'bruin · roze · paars · lichtblauw', es: 'marrón · rosa · morado · azul claro' },
          ],
        },
        {
          heading: '✍️ La -e del color',
          body: 'Esto es lo único de gramática que tiene la lección, y es en lo que más se falla. La regla corta: **el color lleva -e cuando va delante de la cosa** (*de rode auto*, *het rode huis*, *zwarte kleren*) **y no la lleva cuando va detrás del verbo** (*de auto is rood*). Una sola excepción: **een + palabra de het**, sin -e: *een rood huis*. Si dudas, dos preguntas: ¿va delante? → -e. ¿Es *een* con una palabra de *het*? → sin -e.',
          items: [
            { nl: 'de rode auto', es: 'el coche rojo' },
            { nl: 'een rode auto', es: 'un coche rojo' },
            { nl: 'het rode huis', es: 'la casa roja' },
            { nl: 'een rood huis', es: 'una casa roja (het + een, sin -e)' },
            { nl: 'De auto is rood.', es: 'El coche es rojo. (detrás del verbo, sin -e)' },
          ],
        },
        {
          heading: '⚠️ Dos avisos sobre esa -e',
          body: '**Oranje y roze no cambian nunca.** Ya acaban en -e, así que no se les añade otra: *de oranje jas*, *een roze jurk*. Y al resto, al ponerles la -e, **les cambia la ortografía**: no es que estén mal escritos, es la regla de las vocales del neerlandés.',
          items: [
            { nl: 'rood → de rode jas', es: 'pierde una o' },
            { nl: 'geel → de gele jas', es: 'pierde una e' },
            { nl: 'wit → de witte jas', es: 'dobla la t' },
            { nl: 'grijs → de grijze jas', es: 'la s se vuelve z' },
            { nl: 'oranje → de oranje jas', es: 'no cambia' },
          ],
        },
        {
          heading: '💡 Claro y oscuro',
          body: 'Delante del color, **licht-** es claro y **donker-** es oscuro, y se escriben pegados. Con eso pasas de doce colores a treinta y seis sin aprender ni una palabra más.',
          items: [
            { nl: 'lichtblauw / donkerblauw', es: 'azul claro / azul oscuro' },
            { nl: 'lichtgroen / donkergroen', es: 'verde claro / verde oscuro' },
          ],
        },
        {
          heading: '🗣️ Cómo sale el tema',
          items: [
            { nl: 'Wat is jouw lievelingskleur?', es: '¿Cuál es tu color favorito?' },
            { nl: 'Mijn lievelingskleur is blauw.', es: 'Mi color favorito es el azul.' },
            { nl: 'Welke kleur heeft die auto?', es: '¿De qué color es ese coche?' },
            { nl: 'Ik draag graag zwarte kleren.', es: 'Me gusta llevar ropa negra.' },
          ],
        },
        {
          heading: '🇳🇱 Por qué aquí todo es naranja',
          body: 'La bandera es **rood, wit en blauw**, pero el país se viste de **oranje** en el Koningsdag y cuando juega la selección. Es el color de la familia real, los Oranje. La frase que vas a oír esos días es *heel Nederland kleurt oranje*, y no habla de pintura.',
        },
      ],
      tip: 'La -e no la vas a colocar bien pensándola. Repite en voz alta *de rode auto* y *een rood huis* hasta que una de las dos te suene rara sin saber por qué. Ese es el momento en que ya la tienes.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'rood', dutch: 'rood', spanish: 'rojo', article: null, emoji: '🔴', color: '#1D0084', exampleNl: 'De auto is rood.', exampleEs: 'El coche es rojo.', category: 'kleuren', difficulty: 'A0' },
        { id: 'blauw', dutch: 'blauw', spanish: 'azul', article: null, emoji: '🔵', color: '#025dc7', exampleNl: 'De lucht is blauw.', exampleEs: 'El cielo es azul.', category: 'kleuren', difficulty: 'A0' },
        { id: 'groen', dutch: 'groen', spanish: 'verde', article: null, emoji: '🟢', color: '#0b4db5', exampleNl: 'Het gras is groen.', exampleEs: 'La hierba es verde.', category: 'kleuren', difficulty: 'A0' },
        { id: 'geel', dutch: 'geel', spanish: 'amarillo', article: null, emoji: '🟡', color: '#0a3d9e', exampleNl: 'De zon is geel.', exampleEs: 'El sol es amarillo.', category: 'kleuren', difficulty: 'A0' },
        { id: 'oranje', dutch: 'oranje', spanish: 'naranja', article: null, emoji: '🟠', color: '#1440a0', exampleNl: 'Het shirt van het elftal is oranje.', exampleEs: 'La camiseta del equipo es naranja.', category: 'kleuren', difficulty: 'A0' },
        { id: 'wit', dutch: 'wit', spanish: 'blanco', article: null, emoji: '⬜', color: '#0d5bbf', exampleNl: 'De muren zijn wit.', exampleEs: 'Las paredes son blancas.', category: 'kleuren', difficulty: 'A0' },
        { id: 'zwart', dutch: 'zwart', spanish: 'negro', article: null, emoji: '⬛', color: '#1D0084', exampleNl: 'Mijn jas is zwart.', exampleEs: 'Mi chaqueta es negra.', category: 'kleuren', difficulty: 'A0' },
        { id: 'grijs', dutch: 'grijs', spanish: 'gris', article: null, emoji: '🩶', color: '#025dc7', exampleNl: 'De lucht is grijs vandaag.', exampleEs: 'El cielo está gris hoy.', category: 'kleuren', difficulty: 'A0' },
        { id: 'bruin', dutch: 'bruin', spanish: 'marrón', article: null, emoji: '🟫', color: '#0b4db5', exampleNl: 'Mijn haar is bruin.', exampleEs: 'Tengo el pelo castaño.', category: 'kleuren', difficulty: 'A0' },
        { id: 'roze', dutch: 'roze', spanish: 'rosa', article: null, emoji: '🩷', color: '#0a3d9e', exampleNl: 'Haar jurk is roze.', exampleEs: 'Su vestido es rosa.', category: 'kleuren', difficulty: 'A0' },
        { id: 'paars', dutch: 'paars', spanish: 'morado / violeta', article: null, emoji: '🟣', color: '#1440a0', exampleNl: 'De bloem is paars.', exampleEs: 'La flor es morada.', category: 'kleuren', difficulty: 'A0' },
        { id: 'lichtblauw', dutch: 'lichtblauw', spanish: 'azul claro', article: null, emoji: '🩵', color: '#0d5bbf', exampleNl: 'De baby draagt lichtblauwe kleren.', exampleEs: 'El bebé lleva ropa azul claro.', category: 'kleuren', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'pk1-1', dutch: 'Wat is jouw lievelingskleur?', spanish: '¿Cuál es tu color favorito?', context: 'Colores' },
        { id: 'pk1-2', dutch: 'Mijn lievelingskleur is blauw.', spanish: 'Mi color favorito es el azul.', context: 'Colores' },
        { id: 'pk1-3', dutch: 'Welke kleur heeft die auto?', spanish: '¿De qué color es ese coche?', context: 'Descripción' },
        { id: 'pk1-4', dutch: 'Ik draag graag zwarte kleren.', spanish: 'Me gusta llevar ropa negra.', context: 'Ropa' },
        { id: 'pk1-5', dutch: 'De Nederlandse vlag is rood, wit en blauw.', spanish: 'La bandera neerlandesa es roja, blanca y azul.', context: 'Cultura' },
      ],
    },
    {
      // Spreken de los colores.
      //
      // La lección donde el formato se ve más claro que en ninguna: un color
      // ES un dibujo, así que no hay ni un gramo de traducción por el medio.
      //
      // Los nueve primeros van con cuadrados, que existen para casi todos los
      // colores. Los tres últimos —roze, grijs y lichtblauw— no tienen
      // cuadrado, así que esa tanda va con corazones, TODOS corazones, para
      // que dentro de la misma pantalla no se mezclen dos formas y el alumno
      // acabe eligiendo por la forma en vez de por el color.
      type: 'spreken',
      title: 'Welke kleur hoor je?',
      intro: 'Suena un color en neerlandés y tú tocas el que es. Sin texto y sin traducir: del sonido al color, directo.',
      exercises: [
        { id: 'eksp-1', type: 'listen_choose_image', prompt: 'rood (rojo)', promptNl: 'rood', options: ['rood', 'oranje', 'bruin', 'paars'], optionImages: ['🟥', '🟧', '🟫', '🟪'], correctAnswer: 'rood' },
        { id: 'eksp-2', type: 'listen_choose_image', prompt: 'blauw (azul)', promptNl: 'blauw', options: ['blauw', 'groen', 'paars', 'zwart'], optionImages: ['🟦', '🟩', '🟪', '⬛'], correctAnswer: 'blauw' },
        { id: 'eksp-3', type: 'listen_choose_image', prompt: 'groen (verde)', promptNl: 'groen', options: ['groen', 'blauw', 'geel', 'bruin'], optionImages: ['🟩', '🟦', '🟨', '🟫'], correctAnswer: 'groen', explanation: 'Groen y grijs empiezan igual. Fíjate en la vocal: groen es larga y cerrada.' },
        { id: 'eksp-4', type: 'listen_choose_image', prompt: 'geel (amarillo)', promptNl: 'geel', options: ['geel', 'oranje', 'groen', 'wit'], optionImages: ['🟨', '🟧', '🟩', '⬜'], correctAnswer: 'geel' },
        { id: 'eksp-5', type: 'listen_choose_image', prompt: 'oranje (naranja)', promptNl: 'oranje', options: ['oranje', 'geel', 'rood', 'bruin'], optionImages: ['🟧', '🟨', '🟥', '🟫'], correctAnswer: 'oranje', explanation: 'El color de la selección y del Koningsdag. Se dice "oranje", con la j suave, no como en español.' },
        { id: 'eksp-6', type: 'listen_choose_image', prompt: 'wit (blanco)', promptNl: 'wit', options: ['wit', 'zwart', 'geel', 'blauw'], optionImages: ['⬜', '⬛', '🟨', '🟦'], correctAnswer: 'wit' },
        { id: 'eksp-7', type: 'listen_choose_image', prompt: 'zwart (negro)', promptNl: 'zwart', options: ['zwart', 'wit', 'bruin', 'paars'], optionImages: ['⬛', '⬜', '🟫', '🟪'], correctAnswer: 'zwart' },
        { id: 'eksp-8', type: 'listen_choose_image', prompt: 'bruin (marrón)', promptNl: 'bruin', options: ['bruin', 'rood', 'oranje', 'zwart'], optionImages: ['🟫', '🟥', '🟧', '⬛'], correctAnswer: 'bruin' },
        { id: 'eksp-9', type: 'listen_choose_image', prompt: 'paars (morado)', promptNl: 'paars', options: ['paars', 'blauw', 'rood', 'bruin'], optionImages: ['🟪', '🟦', '🟥', '🟫'], correctAnswer: 'paars' },
        { id: 'eksp-10', type: 'listen_choose_image', prompt: 'roze (rosa)', promptNl: 'roze', options: ['roze', 'rood', 'grijs', 'lichtblauw'], optionImages: ['🩷', '❤️', '🩶', '🩵'], correctAnswer: 'roze', explanation: 'Roze se dice "róze", en dos sílabas. No se parece al "rosa" español.' },
        { id: 'eksp-11', type: 'listen_choose_image', prompt: 'grijs (gris)', promptNl: 'grijs', options: ['grijs', 'wit', 'zwart', 'lichtblauw'], optionImages: ['🩶', '🤍', '🖤', '🩵'], correctAnswer: 'grijs', explanation: 'La ij de grijs suena como "ei". Y es la palabra del cielo de aquí, así que la vas a usar mucho.' },
        { id: 'eksp-12', type: 'listen_choose_image', prompt: 'lichtblauw (azul claro)', promptNl: 'lichtblauw', options: ['lichtblauw', 'blauw', 'grijs', 'wit'], optionImages: ['🩵', '💙', '🩶', '🤍'], correctAnswer: 'lichtblauw', explanation: 'Licht- delante de un color significa "claro", y donker- significa "oscuro": donkerblauw, lichtgroen.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'ek1-1', type: 'multiple_choice', prompt: '¿Cómo se dice "verde" en neerlandés?', options: ['blauw', 'geel', 'groen', 'grijs'], correctAnswer: 'groen' },
        { id: 'ek1-2', type: 'fill_blank', prompt: 'De Nederlandse vlag is rood, ___ en blauw.', correctAnswer: 'wit', hint: 'Color que va en el medio' },
        { id: 'ek1-3', type: 'multiple_choice', prompt: '¿Qué color es "oranje"?', options: ['amarillo', 'naranja', 'rojo', 'marrón'], correctAnswer: 'naranja' },
        { id: 'ek1-4', type: 'fill_blank', prompt: 'De lucht is ___ vandaag. (azul)', correctAnswer: 'blauw' },
        { id: 'ek1-5', type: 'multiple_choice', prompt: '"Zwart" significa:', options: ['blanco', 'gris', 'negro', 'marrón'], correctAnswer: 'negro' },
      ],
    },
    { type: 'review' },
  ],
};

const m1_extra2: Lesson = {
  id: 'extra-basisvragen',
  moduleId: 'over-jou',
  title: 'Extra | Basisvragen',
  subtitle: 'Preguntas básicas',
  order: 2,
  isExtra: true,
  learningObjective: 'Hacer y responder preguntas básicas en neerlandés',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de preguntas básicas.
      //
      // Lo importante de esta lección no es la lista de palabras (esa se cae
      // sola en dos días) sino el ORDEN de la frase: en neerlandés el verbo va
      // pegado a la palabra de pregunta y el sujeto detrás, y no se puede
      // quitar nunca. Un hispanohablante dice *waar jij woont* toda la vida si
      // nadie se lo señala.
      type: 'summary',
      title: 'Basisvragen',
      intro: 'Con ocho palabras haces casi cualquier pregunta del día a día. Lo que hay que aprender aquí no son las ocho, que se pegan solas, sino cómo se coloca el resto de la frase detrás.',
      objectives: [
        'Reconocer las ocho palabras de pregunta al oírlas',
        'Colocar el verbo y el sujeto donde van',
        'Distinguir welk de welke',
      ],
      sections: [
        {
          heading: '❓ Las ocho, y casi todas con W',
          body: 'Seis empiezan por **w** y dos por **h**. Si te acuerdas de eso, ya tienes media lista.',
          items: [
            { nl: 'wie · wat · waar', es: 'quién · qué · dónde' },
            { nl: 'wanneer · waarom · welk(e)', es: 'cuándo · por qué · cuál' },
            { nl: 'hoe · hoeveel', es: 'cómo · cuánto' },
          ],
        },
        {
          heading: '🚂 El orden: pregunta, verbo, sujeto',
          body: 'Esta es la lección de verdad. Detrás de la palabra de pregunta va **el verbo**, y detrás el sujeto. Y el sujeto **no se quita nunca**, aunque en español no lo digas: *¿dónde vives?* es *waar woon **je**?*, con je.',
          items: [
            { nl: 'Waar woon je?', es: '¿Dónde vives? (nunca "waar je woont")' },
            { nl: 'Wanneer heb je les?', es: '¿Cuándo tienes clase?' },
            { nl: 'Hoeveel talen spreek jij?', es: '¿Cuántos idiomas hablas?' },
            { nl: 'Waar kom jij vandaan?', es: '¿De dónde eres? (vandaan se va al final)' },
          ],
        },
        {
          heading: '🙋 La excepción: cuando la pregunta ES el sujeto',
          body: 'Con **wie** y con **wat** pasa algo distinto: muchas veces esa palabra ya es el sujeto de la frase, así que detrás del verbo no va nadie más. No es otra regla, es que el sujeto ya está dicho.',
          items: [
            { nl: 'Wie is jouw leraar?', es: '¿Quién es tu profesor? (wie es el sujeto)' },
            { nl: 'Wat is jouw favoriete eten?', es: '¿Cuál es tu comida favorita?' },
            { nl: 'Wie komt er vanavond?', es: '¿Quién viene esta noche?' },
          ],
        },
        {
          heading: '✅ Preguntas de sí o no: el verbo primero',
          body: 'Si no hay palabra de pregunta, el verbo se pone el primero de todo. Es la misma frase que la afirmación, pero dándole la vuelta a las dos primeras piezas.',
          items: [
            { nl: 'Je woont in Utrecht.', es: 'Vives en Utrecht.' },
            { nl: 'Woon je in Utrecht?', es: '¿Vives en Utrecht?' },
            { nl: 'Spreek jij Nederlands?', es: '¿Hablas neerlandés?' },
          ],
        },
        {
          heading: '✍️ Welk o welke',
          body: '**Welk** delante de palabra de *het*. **Welke** delante de palabra de *de* y delante de cualquier plural. Es la misma regla del artículo, otra vez.',
          items: [
            { nl: 'Welk boek lees je?', es: '¿Qué libro lees? (het boek)' },
            { nl: 'Welke film kijk je?', es: '¿Qué película ves? (de film)' },
            { nl: 'Welke talen spreek je?', es: '¿Qué idiomas hablas? (plural)' },
          ],
        },
      ],
      tip: 'Si te trabas, empieza por la palabra de pregunta y suelta el verbo justo después sin pensar. El sujeto sale solo detrás. Waar… woon… je. Wanneer… begint… de les.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'wie', dutch: 'wie', spanish: 'quién', article: null, emoji: '🙋', color: '#1D0084', exampleNl: 'Wie is dat?', exampleEs: '¿Quién es ese?', category: 'vragen', difficulty: 'A0' },
        { id: 'wat', dutch: 'wat', spanish: 'qué', article: null, emoji: '❓', color: '#025dc7', exampleNl: 'Wat doe je?', exampleEs: '¿Qué haces?', category: 'vragen', difficulty: 'A0' },
        { id: 'waar', dutch: 'waar', spanish: 'dónde', article: null, emoji: '📍', color: '#0b4db5', exampleNl: 'Waar woon je?', exampleEs: '¿Dónde vives?', category: 'vragen', difficulty: 'A0' },
        { id: 'wanneer', dutch: 'wanneer', spanish: 'cuándo', article: null, emoji: '📅', color: '#0a3d9e', exampleNl: 'Wanneer kom je?', exampleEs: '¿Cuándo vienes?', category: 'vragen', difficulty: 'A0' },
        { id: 'waarom', dutch: 'waarom', spanish: 'por qué', article: null, emoji: '🤔', color: '#1440a0', exampleNl: 'Waarom leer je Nederlands?', exampleEs: '¿Por qué aprendes neerlandés?', category: 'vragen', difficulty: 'A0' },
        { id: 'hoe', dutch: 'hoe', spanish: 'cómo', article: null, emoji: '💭', color: '#0d5bbf', exampleNl: 'Hoe gaat het?', exampleEs: '¿Cómo estás?', category: 'vragen', difficulty: 'A0' },
        { id: 'welk', dutch: 'welk / welke', spanish: 'cuál / qué (con sustantivo)', article: null, emoji: '🗂️', color: '#1D0084', exampleNl: 'Welke taal spreek je?', exampleEs: '¿Qué idioma hablas?', category: 'vragen', difficulty: 'A0' },
        { id: 'hoeveel', dutch: 'hoeveel', spanish: 'cuánto / cuántos', article: null, emoji: '🔢', color: '#025dc7', exampleNl: 'Hoeveel kost dat?', exampleEs: '¿Cuánto cuesta eso?', category: 'vragen', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'pbv-1', dutch: 'Hoe gaat het met jou?', spanish: '¿Cómo estás?', context: 'Saludo' },
        { id: 'pbv-2', dutch: 'Waar kom jij vandaan?', spanish: '¿De dónde eres?', context: 'Origen' },
        { id: 'pbv-3', dutch: 'Waarom leer je Nederlands?', spanish: '¿Por qué aprendes neerlandés?', context: 'Motivación' },
        { id: 'pbv-4', dutch: 'Wanneer heb je les?', spanish: '¿Cuándo tienes clase?', context: 'Horario' },
        { id: 'pbv-5', dutch: 'Hoeveel talen spreek jij?', spanish: '¿Cuántos idiomas hablas?', context: 'Idiomas' },
        { id: 'pbv-6', dutch: 'Welke films kijk jij graag?', spanish: '¿Qué películas te gustan?', context: 'Gustos' },
        { id: 'pbv-7', dutch: 'Wat is jouw favoriete eten?', spanish: '¿Cuál es tu comida favorita?', context: 'Comida' },
        { id: 'pbv-8', dutch: 'Wie is jouw leraar?', spanish: '¿Quién es tu profesor/a?', context: 'Personas' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'ebv-1', type: 'multiple_choice', prompt: '¿Cómo se dice "¿Por qué?" en neerlandés?', options: ['wanneer', 'waarom', 'waardoor', 'waarvoor'], correctAnswer: 'waarom' },
        { id: 'ebv-2', type: 'fill_blank', prompt: '___ kost dat? (¿Cuánto cuesta eso?)', correctAnswer: 'Hoeveel', alsoAccept: ['Wat'] },
        { id: 'ebv-3', type: 'multiple_choice', prompt: '"Waar woon jij?" significa:', options: ['¿Cuándo vives?', '¿Dónde vives?', '¿Por qué vives aquí?', '¿Cómo vives?'], correctAnswer: '¿Dónde vives?' },
        { id: 'ebv-4', type: 'fill_blank', prompt: '___ talen spreek jij? (¿Cuántos idiomas hablas?)', correctAnswer: 'Hoeveel' },
        { id: 'ebv-5', type: 'order_sentence', prompt: 'Ordena: "¿Por qué aprendes neerlandés?"', options: ['Waarom', 'leer', 'jij', 'Nederlands'], correctAnswer: 'Waarom leer jij Nederlands' },
        { id: 'ebv-6', type: 'multiple_choice', prompt: '"Welke" se usa antes de:', options: ['verbos', 'pronombres', 'sustantivos', 'adjetivos'], correctAnswer: 'sustantivos', explanation: '"Welke film?" / "Welk boek?": siempre acompaña a un sustantivo.' },
      ],
    },
    { type: 'review' },
  ],
};

const m1_extra3: Lesson = {
  id: 'extra-landen-talen',
  moduleId: 'over-jou',
  title: 'Extra | Landen en talen',
  subtitle: 'Países e idiomas',
  order: 3,
  isExtra: true,
  learningObjective: 'Hablar sobre países, nacionalidades e idiomas',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de países e idiomas.
      //
      // El grueso de la lección es una confusión concreta: el país y el idioma
      // no son la misma palabra, y en neerlandés se parecen lo bastante como
      // para colarse justo al presentarse, que es cuando más caro sale. Por eso
      // el resumen entra directo a las parejas y a las tres frases que
      // resuelven el 90 % de las conversaciones.
      type: 'summary',
      title: 'Landen en talen',
      intro: 'Presentarte es lo primero que vas a hacer en neerlandés y lo que más veces vas a repetir. Aquí está lo que hace falta para no equivocarte en la parte que todo el mundo se equivoca: decir de dónde vienes y qué idiomas hablas.',
      objectives: [
        'Reconocer los países y los idiomas al oírlos',
        'No confundir el país con el idioma',
        'Decir de dónde vienes, dónde vives y qué hablas',
      ],
      sections: [
        {
          heading: '🌍 El país y el idioma NO son la misma palabra',
          body: 'Se parecen, y ahí está la trampa. El idioma suele ser el país recortado. Fíjate en el par **Duitsland / Duits**: una sílaba de diferencia y son dos cosas distintas.',
          items: [
            { nl: 'Nederland → Nederlands', es: 'Países Bajos → neerlandés' },
            { nl: 'Duitsland → Duits', es: 'Alemania → alemán' },
            { nl: 'Frankrijk → Frans', es: 'Francia → francés' },
            { nl: 'Spanje → Spaans', es: 'España → español' },
            { nl: 'Italië → Italiaans', es: 'Italia → italiano' },
            { nl: 'Turkije → Turks', es: 'Turquía → turco' },
            { nl: 'Marokko → Marokkaans', es: 'Marruecos → árabe marroquí' },
          ],
        },
        {
          heading: '🗣️ Las tres frases que lo resuelven todo',
          body: 'Cada una lleva su preposición y no se pueden cambiar entre ellas. **Uit** para el origen, **in** para donde vives, y **spreken** sin preposición ninguna para el idioma.',
          items: [
            { nl: 'Ik kom uit Spanje.', es: 'Vengo de España. (origen)' },
            { nl: 'Ik woon in Nederland.', es: 'Vivo en los Países Bajos. (residencia)' },
            { nl: 'Ik spreek Spaans en een beetje Nederlands.', es: 'Hablo español y un poco de neerlandés.' },
            { nl: 'Mijn moedertaal is Spaans.', es: 'Mi lengua materna es el español.' },
            { nl: 'Welke talen spreek jij?', es: '¿Qué idiomas hablas?' },
          ],
        },
        {
          heading: '✍️ Todo con mayúscula',
          body: 'En neerlandés los países **y los idiomas** se escriben con mayúscula, siempre, vayan donde vayan en la frase: *ik spreek **S**paans*, *ik leer **N**ederlands*. En español el idioma va en minúscula, así que es de esas cosas que se te olvidan justo al escribir un correo.',
        },
        {
          heading: '🇧🇪 Lo que aprendes aquí también vale en Bélgica',
          body: 'En **België** se hablan tres idiomas: neerlandés en el norte (Flandes), francés en el sur y alemán en una zona pequeña del este. O sea que el neerlandés que estás aprendiendo te sirve a una hora de Ámsterdam en coche. Allí lo llaman **Vlaams** de forma coloquial, pero escrito es el mismo idioma.',
        },
      ],
      tip: 'Si dudas entre el país y el idioma, tira de la frase entera y no de la palabra suelta: *ik kom uit…* pide país y *ik spreek…* pide idioma. La preposición te ordena la cabeza mejor que la lista.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'nederland', dutch: 'Nederland', spanish: 'Países Bajos / Holanda', article: null, emoji: '🇳🇱', color: '#1D0084', exampleNl: 'Ik woon in Nederland.', exampleEs: 'Vivo en los Países Bajos.', category: 'landen', difficulty: 'A0' },
        { id: 'belgie', dutch: 'België', spanish: 'Bélgica', article: null, emoji: '🇧🇪', color: '#025dc7', exampleNl: 'In België spreken ze ook Nederlands.', exampleEs: 'En Bélgica también hablan neerlandés.', category: 'landen', difficulty: 'A0' },
        { id: 'spanje', dutch: 'Spanje', spanish: 'España', article: null, emoji: '🇪🇸', color: '#0b4db5', exampleNl: 'Ik kom uit Spanje.', exampleEs: 'Soy de España.', category: 'landen', difficulty: 'A0' },
        { id: 'duitsland', dutch: 'Duitsland', spanish: 'Alemania', article: null, emoji: '🇩🇪', color: '#0a3d9e', exampleNl: 'Duitsland is een buur van Nederland.', exampleEs: 'Alemania es vecina de los Países Bajos.', category: 'landen', difficulty: 'A0' },
        { id: 'frankrijk', dutch: 'Frankrijk', spanish: 'Francia', article: null, emoji: '🇫🇷', color: '#1440a0', exampleNl: 'Ik ga op vakantie naar Frankrijk.', exampleEs: 'Voy de vacaciones a Francia.', category: 'landen', difficulty: 'A0' },
        { id: 'italie', dutch: 'Italië', spanish: 'Italia', article: null, emoji: '🇮🇹', color: '#0d5bbf', exampleNl: 'Marco komt uit Italië.', exampleEs: 'Marco es de Italia.', category: 'landen', difficulty: 'A0' },
        { id: 'engels', dutch: 'Engels', spanish: 'inglés', article: null, emoji: '🇬🇧', color: '#1D0084', exampleNl: 'Ik spreek ook Engels.', exampleEs: 'También hablo inglés.', category: 'talen', difficulty: 'A0' },
        { id: 'spaans', dutch: 'Spaans', spanish: 'español', article: null, emoji: '🗣️', color: '#025dc7', exampleNl: 'Spaans is mijn moedertaal.', exampleEs: 'El español es mi lengua materna.', category: 'talen', difficulty: 'A0' },
        { id: 'duits', dutch: 'Duits', spanish: 'alemán', article: null, emoji: '🇩🇪', color: '#0b4db5', exampleNl: 'Ik leer ook een beetje Duits.', exampleEs: 'También aprendo un poco de alemán.', category: 'talen', difficulty: 'A0' },
        { id: 'Frans', dutch: 'Frans', spanish: 'francés', article: null, emoji: '🇫🇷', color: '#0a3d9e', exampleNl: 'Spreek jij Frans?', exampleEs: '¿Hablas francés?', category: 'talen', difficulty: 'A0' },
        { id: 'marokkaans', dutch: 'Marokkaans', spanish: 'marroquí / árabe marroquí', article: null, emoji: '🇲🇦', color: '#1440a0', exampleNl: 'Zij spreekt Marokkaans thuis.', exampleEs: 'Ella habla árabe marroquí en casa.', category: 'talen', difficulty: 'A1' },
        { id: 'turks', dutch: 'Turks', spanish: 'turco', article: null, emoji: '🇹🇷', color: '#0d5bbf', exampleNl: 'Turks is een mooie taal.', exampleEs: 'El turco es un idioma bonito.', category: 'talen', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'plt-1', dutch: 'Ik kom uit Spanje, maar ik woon in Nederland.', spanish: 'Soy de España, pero vivo en los Países Bajos.', context: 'Origen y residencia' },
        { id: 'plt-2', dutch: 'Welke talen spreek jij?', spanish: '¿Qué idiomas hablas?', context: 'Idiomas' },
        { id: 'plt-3', dutch: 'Ik spreek Spaans, Engels en een beetje Nederlands.', spanish: 'Hablo español, inglés y un poco de neerlandés.', context: 'Idiomas propios' },
        { id: 'plt-4', dutch: 'In Nederland spreken ze Nederlands.', spanish: 'En los Países Bajos hablan neerlandés.', context: 'Países y lenguas' },
        { id: 'plt-5', dutch: 'Mijn moedertaal is Spaans.', spanish: 'Mi lengua materna es el español.', context: 'Lengua materna' },
        { id: 'plt-6', dutch: 'In België spreken ze ook Nederlands, Frans en Duits.', spanish: 'En Bélgica también hablan neerlandés, francés y alemán.', context: 'Bélgica' },
      ],
    },
    {
      // Spreken de países e idiomas.
      //
      // Con banderas, y con una regla que NO se puede saltar: dentro de una
      // misma pantalla, o todo son países o todo son idiomas. Duitsland y
      // Duits comparten bandera, igual que Frankrijk y Frans, así que
      // mezclarlos dejaría dos respuestas correctas.
      //
      // Justo esa confusión —el país y el idioma— es la que se pregunta al
      // final, y ahí no con banderas sino con frases enteras que solo suenan,
      // que es como se equivoca la gente de verdad al presentarse.
      type: 'spreken',
      title: 'Welk land hoor je?',
      intro: 'Suena un país o un idioma y tú tocas la bandera. Al final, dos situaciones para no confundir el país con la lengua.',
      exercises: [
        { id: 'eltsp-1', type: 'listen_choose_image', prompt: 'Nederland (Países Bajos)', promptNl: 'Nederland', options: ['Nederland', 'België', 'Duitsland', 'Frankrijk'], optionImages: ['🇳🇱', '🇧🇪', '🇩🇪', '🇫🇷'], correctAnswer: 'Nederland' },
        { id: 'eltsp-2', type: 'listen_choose_image', prompt: 'België (Bélgica)', promptNl: 'België', options: ['België', 'Nederland', 'Duitsland', 'Italië'], optionImages: ['🇧🇪', '🇳🇱', '🇩🇪', '🇮🇹'], correctAnswer: 'België', explanation: 'En Bélgica también se habla neerlandés, así que lo que aprendes aquí te vale allí.' },
        { id: 'eltsp-3', type: 'listen_choose_image', prompt: 'Spanje (España)', promptNl: 'Spanje', options: ['Spanje', 'Italië', 'Frankrijk', 'België'], optionImages: ['🇪🇸', '🇮🇹', '🇫🇷', '🇧🇪'], correctAnswer: 'Spanje' },
        { id: 'eltsp-4', type: 'listen_choose_image', prompt: 'Duitsland (Alemania)', promptNl: 'Duitsland', options: ['Duitsland', 'België', 'Nederland', 'Italië'], optionImages: ['🇩🇪', '🇧🇪', '🇳🇱', '🇮🇹'], correctAnswer: 'Duitsland' },
        { id: 'eltsp-5', type: 'listen_choose_image', prompt: 'Italië (Italia)', promptNl: 'Italië', options: ['Italië', 'Spanje', 'Frankrijk', 'Duitsland'], optionImages: ['🇮🇹', '🇪🇸', '🇫🇷', '🇩🇪'], correctAnswer: 'Italië' },
        { id: 'eltsp-6', type: 'listen_choose_image', prompt: 'Spaans (español, el idioma)', promptNl: 'Spaans', options: ['Spaans', 'Engels', 'Duits', 'Frans'], optionImages: ['🇪🇸', '🇬🇧', '🇩🇪', '🇫🇷'], correctAnswer: 'Spaans', explanation: 'Los idiomas van en mayúscula en neerlandés: Spaans, Engels, Nederlands.' },
        { id: 'eltsp-7', type: 'listen_choose_image', prompt: 'Engels (inglés)', promptNl: 'Engels', options: ['Engels', 'Nederlands', 'Duits', 'Turks'], optionImages: ['🇬🇧', '🇳🇱', '🇩🇪', '🇹🇷'], correctAnswer: 'Engels' },
        { id: 'eltsp-8', type: 'listen_choose_image', prompt: 'Duits (alemán)', promptNl: 'Duits', options: ['Duits', 'Nederlands', 'Frans', 'Engels'], optionImages: ['🇩🇪', '🇳🇱', '🇫🇷', '🇬🇧'], correctAnswer: 'Duits', explanation: 'Duits es el idioma y Duitsland el país. Una sílaba de diferencia.' },
        { id: 'eltsp-9', type: 'listen_choose_image', prompt: 'Marokkaans (árabe marroquí)', promptNl: 'Marokkaans', options: ['Marokkaans', 'Turks', 'Spaans', 'Engels'], optionImages: ['🇲🇦', '🇹🇷', '🇪🇸', '🇬🇧'], correctAnswer: 'Marokkaans' },
        { id: 'eltsp-10', type: 'listen_choose_image', prompt: 'Turks (turco)', promptNl: 'Turks', options: ['Turks', 'Marokkaans', 'Duits', 'Nederlands'], optionImages: ['🇹🇷', '🇲🇦', '🇩🇪', '🇳🇱'], correctAnswer: 'Turks' },
        { id: 'eltsp-11', type: 'spreken_choose', prompt: 'Quieres decir que hablas alemán.', options: ['Ik spreek Duits.', 'Ik kom uit Duitsland.', 'Ik woon in Duitsland.'], correctAnswer: 'Ik spreek Duits.', explanation: 'Spreken + el idioma. Komen uit + el país. Es el fallo más común al presentarse.' },
        { id: 'eltsp-12', type: 'spreken_choose', prompt: 'Quieres decir que vienes de Francia.', options: ['Ik kom uit Frankrijk.', 'Ik spreek Frans.', 'Ik ga naar Frankrijk.'], correctAnswer: 'Ik kom uit Frankrijk.', explanation: 'Uit es "de, desde dentro". Naar es "hacia", o sea que todavía no has ido.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'elt-1', type: 'multiple_choice', prompt: '¿Cómo se dice "Alemania" en neerlandés?', options: ['Duitsland', 'Denemarken', 'Engeland', 'Duitsen'], correctAnswer: 'Duitsland' },
        { id: 'elt-2', type: 'fill_blank', prompt: 'In ___ spreken ze ook Nederlands. (Bélgica)', correctAnswer: 'België' },
        { id: 'elt-3', type: 'multiple_choice', prompt: '"Spaans" en neerlandés significa:', options: ['español (el idioma)', 'España (el país)', 'Suiza (el país)', 'hablar español'], correctAnswer: 'español (el idioma)' },
        { id: 'elt-4', type: 'fill_blank', prompt: 'Mijn ___ is Spaans. (lengua materna)', correctAnswer: 'moedertaal' },
        { id: 'elt-5', type: 'multiple_choice', prompt: '¿Cómo se dice "Francia" en neerlandés?', options: ['Frankijk', 'Frankrijk', 'Francio', 'Frans'], correctAnswer: 'Frankrijk' },
      ],
    },
    { type: 'review' },
  ],
};


/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 2: FAMILIE & VRIENDEN
───────────────────────────────────────────────────────────────────────────── */

const m2_les1: Lesson = {
  id: 'm2-les-1-familie',
  moduleId: 'familie-vrienden',
  title: 'Les 1 — Woordenschat | Familie & relaties',
  subtitle: 'La familia, las relaciones y cómo presentar a alguien',
  order: 1,
  learningObjective: 'Hablar de tu familia y presentar a las personas importantes de tu vida',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Familie & relaties',
      intro: 'En este módulo hablas de las personas importantes de tu vida. Hoy: el vocabulario de la familia y las relaciones, y la frase más usada para presentar a alguien: "Dit is mijn moeder".',
      objectives: [
        'Usar las palabras de la familia y las relaciones',
        'Presentar a una persona (Dit is…) o a varias (Dit zijn…)',
        'Hablar de tu propia familia con "mijn"',
      ],
      sections: [
        {
          heading: '👪 La familia básica',
          items: [
            { nl: 'de vader / de moeder', es: 'el padre / la madre (papa / mama)' },
            { nl: 'de broer / de zus', es: 'el hermano / la hermana' },
            { nl: 'de zoon / de dochter', es: 'el hijo / la hija' },
            { nl: 'de opa / de oma', es: 'el abuelo / la abuela' },
            { nl: 'het kind → de kinderen', es: 'el niño/hijo → los niños/hijos' },
            { nl: 'de ouders', es: 'los padres' },
          ],
        },
        {
          heading: '❤️ Las relaciones · ¡ojo con vriend!',
          body: '**De vriend** significa novio Y amigo; **de vriendin**, novia Y amiga. El contexto (o "mijn" vs "een") lo aclara: *Hij is mijn vriend* = es mi novio · *Hij is een vriend* = es un amigo. Con **hebben** es al revés de lo que parece: *Ik heb een vriend* = tengo novio. **De partner** = la pareja.',
          items: [
            { nl: 'mijn vriend / mijn vriendin', es: 'mi novio / mi novia' },
            { nl: 'een vriend / een vriendin', es: 'un amigo / una amiga' },
            { nl: 'de partner', es: 'la pareja' },
          ],
        },
        {
          heading: '🏠 Gezin vs. familie',
          body: '**Het gezin** = la familia con la que vives (padres e hijos). **De familie** = toda la familia (abuelos, tíos, primos…). *Dit is mijn gezin* · *Mijn familie is groot*.',
        },
        {
          heading: '👉 Presentar a alguien: Dit is / Dit zijn',
          body: '**Dit is** + 1 persona · **Dit zijn** + varias personas. *Dit is mijn moeder* · *Dit zijn mijn ouders*. Ojo: "dit" NO cambia como este/esta en español. También puedes decir: *Hij is mijn…* (él es mi…), *Zij is mijn…* (ella es mi…), *Zij zijn mijn…* (ellos son mis…).',
        },
        {
          heading: '🔑 El posesivo mijn',
          body: '**Mijn** = mi y mis: nunca cambia: *mijn moeder, mijn ouders*. Pronunciación: la **ij** de mijn suena parecida al "ei" español de "peine".',
        },
      ],
      tip: 'El error clásico: mezclar "is" y "zijn" al presentar. Cuenta las personas: UNA → **Dit is** mijn moeder · VARIAS → **Dit zijn** mijn ouders.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l1v-vader',    dutch: 'de vader',    spanish: 'el padre',                 article: 'de',  emoji: '👨', color: '#0b7a4d', exampleNl: 'Mijn vader heet Carlos.',        exampleEs: 'Mi padre se llama Carlos.',        category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-moeder',   dutch: 'de moeder',   spanish: 'la madre',                 article: 'de',  emoji: '👩', color: '#1a7a40', exampleNl: 'Dit is mijn moeder.',            exampleEs: 'Esta es mi madre.',                category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-broer',    dutch: 'de broer',    spanish: 'el hermano',               article: 'de',  emoji: '👦', color: '#0d6e33', exampleNl: 'Dit is mijn broer.',             exampleEs: 'Este es mi hermano.',              category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-zus',      dutch: 'de zus',      spanish: 'la hermana',               article: 'de',  emoji: '👧', color: '#2e7d52', exampleNl: 'Mijn zus woont in Madrid.',      exampleEs: 'Mi hermana vive en Madrid.',       category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-zoon',     dutch: 'de zoon',     spanish: 'el hijo',                  article: 'de',  emoji: '🧒', color: '#0b7a4d', exampleNl: 'Hun zoon is vijf jaar.',         exampleEs: 'Su hijo tiene cinco años.',        category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-dochter',  dutch: 'de dochter',  spanish: 'la hija',                  article: 'de',  emoji: '👶', color: '#1a7a40', exampleNl: 'Dit zijn mijn dochters.',        exampleEs: 'Estas son mis hijas.',             category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-opa',      dutch: 'de opa',      spanish: 'el abuelo',                article: 'de',  emoji: '👴', color: '#0d6e33', exampleNl: 'Dit is mijn opa.',               exampleEs: 'Este es mi abuelo.',               category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-oma',      dutch: 'de oma',      spanish: 'la abuela',                article: 'de',  emoji: '👵', color: '#2e7d52', exampleNl: 'Mijn oma woont in Sevilla.',     exampleEs: 'Mi abuela vive en Sevilla.',       category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-kind',     dutch: 'het kind',    spanish: 'el niño / el hijo',        article: 'het', emoji: '🧸', color: '#0b7a4d', exampleNl: 'Het kind is vijf jaar.',         exampleEs: 'El niño tiene cinco años.',        category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-ouders',   dutch: 'de ouders',   spanish: 'los padres',               article: 'de',  emoji: '👫', color: '#1a7a40', exampleNl: 'Dit zijn mijn ouders.',          exampleEs: 'Estos son mis padres.',            category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-gezin',    dutch: 'het gezin',   spanish: 'la familia (con la que vives)', article: 'het', emoji: '🏠', color: '#0d6e33', exampleNl: 'Dit is mijn gezin.',        exampleEs: 'Esta es mi familia (de casa).',    category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-familie',  dutch: 'de familie',  spanish: 'la familia (toda)',        article: 'de',  emoji: '🌳', color: '#2e7d52', exampleNl: 'Mijn familie is groot.',         exampleEs: 'Mi familia es grande.',            category: 'familie', difficulty: 'A0' },
        { id: 'm2l1v-vriend',   dutch: 'de vriend',   spanish: 'el novio / el amigo',      article: 'de',  emoji: '🧑‍🦱', color: '#0b7a4d', exampleNl: 'Hij is mijn vriend.',          exampleEs: 'Él es mi novio.',                  category: 'relaties', difficulty: 'A0' },
        { id: 'm2l1v-vriendin', dutch: 'de vriendin', spanish: 'la novia / la amiga',      article: 'de',  emoji: '👱‍♀️', color: '#1a7a40', exampleNl: 'Zij is een vriendin.',        exampleEs: 'Ella es una amiga.',               category: 'relaties', difficulty: 'A0' },
        { id: 'm2l1v-partner',  dutch: 'de partner',  spanish: 'la pareja',                article: 'de',  emoji: '💑', color: '#0d6e33', exampleNl: 'Dit is mijn partner.',           exampleEs: 'Esta es mi pareja.',               category: 'relaties', difficulty: 'A0' },
        { id: 'm2l1v-mijn',     dutch: 'mijn',        spanish: 'mi / mis (nunca cambia)',  article: null,  emoji: '🔑', color: '#2e7d52', exampleNl: 'Mijn moeder en mijn ouders.',    exampleEs: 'Mi madre y mis padres.',           category: 'relaties', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l1p-1',  dutch: 'Dit is mijn moeder.',        spanish: 'Esta es mi madre.',              context: 'Presentar (1 persona)' },
        { id: 'm2l1p-2',  dutch: 'Dit is mijn broer.',         spanish: 'Este es mi hermano.',            context: 'Presentar (1 persona)' },
        { id: 'm2l1p-3',  dutch: 'Dit zijn mijn ouders.',      spanish: 'Estos son mis padres.',          context: 'Presentar (varias)' },
        { id: 'm2l1p-4',  dutch: 'Dit zijn mijn kinderen.',    spanish: 'Estos son mis hijos.',           context: 'Presentar (varias)' },
        { id: 'm2l1p-5',  dutch: 'Hij is mijn vriend.',        spanish: 'Él es mi novio.',                context: 'Relaciones' },
        { id: 'm2l1p-6',  dutch: 'Hij is een vriend.',         spanish: 'Él es un amigo.',                context: 'Relaciones' },
        { id: 'm2l1p-7',  dutch: 'Zij is mijn vriendin.',      spanish: 'Ella es mi novia.',              context: 'Relaciones' },
        { id: 'm2l1p-8',  dutch: 'Dit is mijn gezin.',         spanish: 'Esta es mi familia (de casa).',  context: 'Familia' },
        { id: 'm2l1p-9',  dutch: 'Mijn familie is groot.',     spanish: 'Mi familia es grande.',          context: 'Familia' },
        { id: 'm2l1p-10', dutch: 'Zij zijn mijn broers en zussen.', spanish: 'Ellos son mis hermanos y hermanas.', context: 'Familia' },
        { id: 'm2l1p-11', dutch: 'Dit is mijn opa.',           spanish: 'Este es mi abuelo.',             context: 'Presentar (1 persona)' },
        { id: 'm2l1p-12', dutch: 'Zij is mijn partner.',       spanish: 'Ella es mi pareja.',             context: 'Relaciones' },
      ],
    },
    {
      // Texto informativo con datos reales sobre el hogar neerlandés. El
      // anterior empezaba bien pero acababa explicando la diferencia entre
      // "mijn vriend" y "een vriend" al lector, y tenía palabras en español
      // dentro del neerlandés (familia, novio, amigo), que el TTS lee fatal.
      type: 'lezen',
      title: 'Het gezin en de familie',
      textNl: `Het gezin en de familie zijn niet hetzelfde. Het gezin is klein: de ouders en de kinderen in hetzelfde huis. De familie is groot: ook de opa, de oma, de ooms en de tantes.

Hoe groot is een Nederlands gezin?
Een gezin met kinderen heeft meestal één of twee kinderen. Een gezin met vijf of zes kinderen is bijzonder.

Alleen wonen
In Nederland wonen veel mensen alleen. Bijna drie miljoen mensen hebben een huis voor zichzelf. In Amsterdam is dat nog meer: daar woont bijna de helft van de mensen alleen.

Ver weg of dichtbij?
De opa en de oma wonen niet altijd in dezelfde stad. Veel mensen bezoeken hun ouders elke week. Andere mensen zien hun familie alleen met de feestdagen.`,
      textEs: `El gezin y la familie no son lo mismo. El gezin es pequeño: los padres y los hijos en la misma casa. La familie es grande: también el abuelo, la abuela, los tíos y las tías.

¿Cómo de grande es un gezin neerlandés?
Un gezin con hijos suele tener uno o dos hijos. Un gezin con cinco o seis hijos es algo poco común.

Vivir solo
En Países Bajos vive mucha gente sola. Casi tres millones de personas tienen una casa para ellas solas. En Ámsterdam es todavía más: allí vive sola casi la mitad de la gente.

¿Lejos o cerca?
El abuelo y la abuela no siempre viven en la misma ciudad. Mucha gente visita a sus padres cada semana. Otros ven a su familia solo en las fiestas.`,
      exercises: [
        { id: 'm2l1lz-1', type: 'multiple_choice', prompt: '¿Qué es el "gezin"?', options: ['Los padres y los hijos de la misma casa', 'Toda la familia, tíos incluidos', 'Solo los abuelos', 'Los amigos'], correctAnswer: 'Los padres y los hijos de la misma casa', explanation: '"Het gezin is klein: de ouders en de kinderen in hetzelfde huis."' },
        { id: 'm2l1lz-2', type: 'multiple_choice', prompt: '¿Y quién entra en la "familie"?', options: ['También los abuelos, tíos y tías', 'Solo los padres', 'Solo los hijos', 'Solo los que viven juntos'], correctAnswer: 'También los abuelos, tíos y tías', explanation: '"ook de opa, de oma, de ooms en de tantes".' },
        { id: 'm2l1lz-3', type: 'multiple_choice', prompt: '¿Cuántos hijos suele tener un "gezin met kinderen"?', options: ['Uno o dos', 'Cinco o seis', 'Tres o cuatro', 'No lo dice'], correctAnswer: 'Uno o dos', explanation: '"meestal één of twee kinderen".' },
        { id: 'm2l1lz-4', type: 'multiple_choice', prompt: '¿Cuánta gente vive sola en Países Bajos?', options: ['Casi tres millones', 'Casi la mitad del país', 'Trescientas mil', 'No lo dice'], correctAnswer: 'Casi tres millones', explanation: '"Bijna drie miljoen mensen hebben een huis voor zichzelf."' },
        { id: 'm2l1lz-5', type: 'multiple_choice', prompt: '¿En qué ciudad vive sola casi la mitad de la gente?', options: ['En Ámsterdam', 'En Groninga', 'En Utrecht', 'En Haarlem'], correctAnswer: 'En Ámsterdam', explanation: '"In Amsterdam… daar woont bijna de helft van de mensen alleen."' },
        { id: 'm2l1lz-6', type: 'true_false', prompt: 'Un gezin con seis hijos es lo normal en Países Bajos.', correctAnswer: 'falso', explanation: '"Een gezin met vijf of zes kinderen is bijzonder": es poco común.' },
        { id: 'm2l1lz-7', type: 'true_false', prompt: 'Los abuelos casi siempre viven en la misma ciudad que sus hijos.', correctAnswer: 'falso', explanation: '"De opa en de oma wonen niet altijd in dezelfde stad": el texto dice que NO siempre, y no dice nada de casi siempre.' },
        { id: 'm2l1lz-8', type: 'multiple_choice', prompt: '¿Cada cuánto visita mucha gente a sus padres?', options: ['Cada semana', 'Cada día', 'Una vez al año', 'Solo en las fiestas'], correctAnswer: 'Cada semana', explanation: '"Veel mensen bezoeken hun ouders elke week." Otros solo en las fiestas.' },
        { id: 'm2l1lz-9', type: 'fill_blank', prompt: 'Het ___ is klein: de ouders en de kinderen. (palabra de "het")', correctAnswer: 'gezin', hint: 'la familia con la que vives' },
        { id: 'm2l1lz-10', type: 'fill_blank', prompt: 'De ___ is groot: ook de opa en de oma. (palabra de "de")', correctAnswer: 'familie', hint: 'la familia entera' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm2d1',
        title: 'De familiefoto’s',
        context: 'Anna laat David foto’s van haar familie zien. Zevende ontmoeting.',
        lines: [
          { id: 'm2d1-1',  speaker: 'David', dutch: 'Hoi Anna! Wat kijk je?',                                          spanish: '¡Hola Anna! ¿Qué miras?' },
          { id: 'm2d1-2',  speaker: 'Anna',  dutch: 'Foto’s van mijn familie! Kijk, dit is mijn moeder.',              spanish: '¡Fotos de mi familia! Mira, esta es mi madre.' },
          { id: 'm2d1-3',  speaker: 'David', dutch: 'Wat leuk! En wie is dit?',                                        spanish: '¡Qué bien! ¿Y quién es este?' },
          { id: 'm2d1-4',  speaker: 'Anna',  dutch: 'Dit is mijn broer. En dit zijn mijn ouders samen.',               spanish: 'Este es mi hermano. Y estos son mis padres juntos.' },
          { id: 'm2d1-5',  speaker: 'David', dutch: 'Je moeder en jij… dat is één gezicht!',                           spanish: 'Tu madre y tú… ¡sois la misma cara!' },
          { id: 'm2d1-6',  speaker: 'Anna',  dutch: 'Haha! En hier: mijn opa en oma. Zij wonen in Groningen.',         spanish: '¡Jaja! Y aquí: mi abuelo y mi abuela. Viven en Groninga.' },
          { id: 'm2d1-7',  speaker: 'David', dutch: 'Mooi. Mijn familie woont in Argentinië: mijn ouders en mijn zus.', spanish: 'Bonito. Mi familia vive en Argentina: mis padres y mi hermana.' },
          { id: 'm2d1-8',  speaker: 'Anna',  dutch: 'Heb je ook broers?',                                              spanish: '¿Tienes también hermanos?' },
          { id: 'm2d1-9',  speaker: 'David', dutch: 'Nee, één zus. Zij heet Lucía. En haar dochter is mijn nichtje!',  spanish: 'No, una hermana. Se llama Lucía. ¡Y su hija es mi sobrinita!' },
          { id: 'm2d1-10', speaker: 'Anna',  dutch: 'Aah! En… heb je een vriendin, David?',                            spanish: '¡Aah! Y… ¿tienes novia, David?' },
          { id: 'm2d1-11', speaker: 'David', dutch: 'Een vriendin? Nee… maar ik heb veel vriendinnen. Dat is anders, toch?', spanish: '¿Novia? No… pero tengo muchas amigas. Eso es distinto, ¿no?' },
          { id: 'm2d1-12', speaker: 'Anna',  dutch: 'Haha! Zeg dat maar niet tegen je moeder, dan belt ze meteen.', spanish: '¡Jaja! No se lo digas así a tu madre, que te llama enseguida.' },
          { id: 'm2d1-13', speaker: 'David', dutch: 'O nee. Ik schrijf het op: mijn vriendin, een vriendin.',         spanish: 'Ay, no. Me lo apunto: mijn vriendin, een vriendin.' },
          { id: 'm2d1-14', speaker: 'Anna',  dutch: 'Haha! Tot volgende week, David.',                                 spanish: '¡Jaja! Hasta la semana que viene, David.' },
          { id: 'm2d1-15', speaker: 'David', dutch: 'Doei! Groetjes aan je familie!',                                  spanish: '¡Adiós! ¡Saludos a tu familia!' },
        ],
      },
      exercises: [
        { id: 'm2d1q-1', type: 'multiple_choice', prompt: '¿Qué está mirando Anna?', options: ['Fotos de su familia', 'Un vídeo', 'Un mapa de Groninga', 'Su agenda'], correctAnswer: 'Fotos de su familia', explanation: '"Foto\u2019s van mijn familie!"' },
        { id: 'm2d1q-2', type: 'multiple_choice', prompt: '¿Dónde viven los abuelos de Anna?', options: ['En Groninga', 'En Ámsterdam', 'En Argentina', 'En Róterdam'], correctAnswer: 'En Groninga', explanation: '"mijn opa en oma. Zij wonen in Groningen".' },
        { id: 'm2d1q-3', type: 'multiple_choice', prompt: '¿Cuántos hermanos tiene David?', options: ['Solo una hermana', 'Un hermano', 'Dos hermanas', 'Ninguno'], correctAnswer: 'Solo una hermana', explanation: '"Nee, één zus. Zij heet Lucía".' },
        { id: 'm2d1q-4', type: 'multiple_choice', prompt: '¿Quién es Lucía?', options: ['La hermana de David', 'La madre de Anna', 'La abuela de Anna', 'La sobrina de David'], correctAnswer: 'La hermana de David', explanation: 'Y su hija es la sobrina de David: "haar dochter is mijn nichtje".' },
        { id: 'm2d1q-5', type: 'true_false', prompt: 'David tiene novia.', correctAnswer: 'falso', explanation: '"Een vriendin? Nee… maar ik heb veel vriendinnen".' },
        { id: 'm2d1q-6', type: 'multiple_choice', prompt: '¿Qué diferencia hay entre "Zij is mijn vriendin" y "Zij is een vriendin"?', options: ['Mijn vriendin es mi novia; een vriendin es una amiga', 'No hay diferencia', 'Mijn vriendin es más formal', 'Een vriendin solo se usa en plural'], correctAnswer: 'Mijn vriendin es mi novia; een vriendin es una amiga', explanation: 'La palabrita de delante lo cambia todo. Ojo con hebben: "Heb je een vriendin?" es "¿tienes novia?", como le pregunta Anna.' },
        { id: 'm2d1q-7', type: 'fill_blank', prompt: 'En dit zijn mijn ___ samen. (mis padres)', correctAnswer: 'ouders', hint: 'padre y madre juntos', explanation: 'De ouders = los padres.' },
        { id: 'm2d1q-8', type: 'multiple_choice', prompt: '¿Qué es "een nichtje"?', options: ['Una sobrina', 'Una vecina', 'Una prima lejana', 'Una amiga'], correctAnswer: 'Una sobrina', explanation: 'Nichtje puede ser sobrina o prima; aquí es la hija de su hermana.' },
      ],
    },
    {
      // Spreken de la lección de familia.
      //
      // Mezcla dos formatos a propósito. Los parentescos que un dibujo enseña
      // sin ambigüedad (abuelo, abuela, padre, madre, hijo, hija, la familia
      // con la que vives) van con dibujo: se oye la palabra y se toca la
      // imagen, sin pasar por el español. Los que un dibujo NO puede
      // distinguir —hermano y hermana son el mismo monigote que hijo e hija, y
      // gezin, familie y ouders no se dibujan— van como situación con tres
      // respuestas que solo suenan. Justo esos tres son la dificultad de la
      // lección, así que ahí es donde interesa preguntar.
      type: 'spreken',
      title: 'Wie is het?',
      intro: 'Aquí no se lee nada: se escucha. Toca el dibujo de lo que oyes, y en las últimas cuatro elige de oído la respuesta que darías tú. Puedes repetir el audio las veces que quieras.',
      exercises: [
        { id: 'm2l1sp-1', type: 'listen_choose_image', prompt: 'de opa (el abuelo)', promptNl: 'de opa', options: ['de opa', 'de oma', 'de vader', 'de zoon'], optionImages: ['👴', '👵', '👨', '👦'], correctAnswer: 'de opa' },
        { id: 'm2l1sp-2', type: 'listen_choose_image', prompt: 'de oma (la abuela)', promptNl: 'de oma', options: ['de oma', 'de opa', 'de moeder', 'de dochter'], optionImages: ['👵', '👴', '👩', '👧'], correctAnswer: 'de oma', explanation: 'Opa y oma solo se diferencian en una vocal. Si dudas, repite el audio antes de tocar.' },
        { id: 'm2l1sp-3', type: 'listen_choose_image', prompt: 'de vader (el padre)', promptNl: 'de vader', options: ['de vader', 'de moeder', 'de opa', 'de zoon'], optionImages: ['👨', '👩', '👴', '👦'], correctAnswer: 'de vader' },
        { id: 'm2l1sp-4', type: 'listen_choose_image', prompt: 'de moeder (la madre)', promptNl: 'de moeder', options: ['de moeder', 'de vader', 'de oma', 'de dochter'], optionImages: ['👩', '👨', '👵', '👧'], correctAnswer: 'de moeder' },
        { id: 'm2l1sp-5', type: 'listen_choose_image', prompt: 'de zoon (el hijo)', promptNl: 'de zoon', options: ['de zoon', 'de dochter', 'de opa', 'de oma'], optionImages: ['👦', '👧', '👴', '👵'], correctAnswer: 'de zoon' },
        { id: 'm2l1sp-6', type: 'listen_choose_image', prompt: 'de dochter (la hija)', promptNl: 'de dochter', options: ['de dochter', 'de zoon', 'de moeder', 'de oma'], optionImages: ['👧', '👦', '👩', '👵'], correctAnswer: 'de dochter' },
        { id: 'm2l1sp-7', type: 'listen_choose_image', prompt: 'het kind (el niño)', promptNl: 'het kind', options: ['het kind', 'de opa', 'de moeder', 'de vader'], optionImages: ['🧒', '👴', '👩', '👨'], correctAnswer: 'het kind', explanation: 'Kind es de las pocas palabras de la familia que lleva HET, no DE.' },
        { id: 'm2l1sp-8', type: 'listen_choose_image', prompt: 'het gezin (la familia con la que vives)', promptNl: 'het gezin', options: ['het gezin', 'de opa', 'de dochter', 'de moeder'], optionImages: ['👨‍👩‍👧‍👦', '👴', '👧', '👩'], correctAnswer: 'het gezin' },
        { id: 'm2l1sp-9', type: 'spreken_choose', prompt: 'Hablas de la hija de tus padres, que no eres tú.', options: ['mijn zus', 'mijn broer', 'mijn dochter'], correctAnswer: 'mijn zus', explanation: 'Zus es hermana. Dochter es hija: la que tienes tú, no la que tienen tus padres.' },
        { id: 'm2l1sp-10', type: 'spreken_choose', prompt: 'Hablas del hijo de tus padres, que no eres tú.', options: ['mijn broer', 'mijn zoon', 'mijn vader'], correctAnswer: 'mijn broer', explanation: 'Broer es hermano. Zoon es hijo.' },
        { id: 'm2l1sp-11', type: 'spreken_choose', prompt: 'Hablas de tu padre y de tu madre, los dos juntos.', options: ['mijn ouders', 'mijn familie', 'mijn gezin'], correctAnswer: 'mijn ouders', explanation: 'Ouders son los padres. Familie es toda la parentela y gezin es la gente con la que vives.' },
        { id: 'm2l1sp-12', type: 'spreken_choose', prompt: 'Hablas de la gente con la que vives en casa: tú, tu pareja y vuestros hijos.', options: ['mijn gezin', 'mijn familie', 'mijn ouders'], correctAnswer: 'mijn gezin', explanation: 'Esta es la que más se falla. Gezin = la casa. Familie = todos, primos y tíos incluidos.' },
        { id: 'm2l1sp-13', type: 'spreken_choose', prompt: 'Presentas a la persona con la que compartes tu vida, sin decir si es hombre o mujer.', options: ['mijn partner', 'mijn vriend', 'mijn vriendin'], correctAnswer: 'mijn partner', explanation: 'Partner vale para cualquiera y es lo que oirás en el trabajo y en el médico.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l1e-1',  type: 'multiple_choice', prompt: '¿Cómo presentas a UNA persona?', options: ['Dit is mijn moeder.', 'Dit zijn mijn moeder.', 'Dit ben mijn moeder.', 'Dit hebben mijn moeder.'], correctAnswer: 'Dit is mijn moeder.', explanation: 'Una persona → dit IS; varias → dit ZIJN.' },
        { id: 'm2l1e-2',  type: 'multiple_choice', prompt: '¿Cómo presentas a VARIAS personas?', options: ['Dit zijn mijn ouders.', 'Dit is mijn ouders.', 'Dit zijn mijn moeder.', 'Deze is mijn ouders.'], correctAnswer: 'Dit zijn mijn ouders.', explanation: 'Varias personas → dit ZIJN. Y "dit" nunca cambia.' },
        { id: 'm2l1e-3',  type: 'multiple_choice', prompt: '"Hij is een vriend" significa…', options: ['Él es un amigo', 'Él es mi novio', 'Él es mi hermano', 'Él es mi pareja'], correctAnswer: 'Él es un amigo', explanation: 'een vriend = un amigo; mijn vriend = mi novio.' },
        { id: 'm2l1e-4',  type: 'multiple_choice', prompt: '¿Qué palabra usas para la familia CON LA QUE VIVES?', options: ['het gezin', 'de familie', 'de ouders', 'de partner'], correctAnswer: 'het gezin', explanation: 'gezin = padres+hijos de una casa; familie = toda la familia.' },
        { id: 'm2l1e-5',  type: 'multiple_choice', prompt: '¿Cuál es el plural de "het kind"?', options: ['de kinderen', 'de kinden', 'het kinderen', 'de kinds'], correctAnswer: 'de kinderen', explanation: 'het kind → de kinderen (¡el plural siempre lleva "de"!).' },
        // ── Verdadero / Falso ──
        { id: 'm2l1e-6',  type: 'true_false', prompt: '"Mijn" cambia según sea mi o mis, como en español.', correctAnswer: 'falso', explanation: 'Mijn nunca cambia: mijn moeder, mijn ouders.' },
        { id: 'm2l1e-7',  type: 'true_false', prompt: '"De vriendin" puede ser la novia o una amiga.', correctAnswer: 'verdadero', explanation: 'El contexto (mijn/een) lo aclara.' },
        { id: 'm2l1e-8',  type: 'true_false', prompt: '"Dit" cambia a "ditte" con palabras femeninas.', correctAnswer: 'falso', explanation: '"Dit" nunca cambia, ni por género ni por número: dit is / dit zijn.' },
        // ── Completar ──
        { id: 'm2l1e-9',  type: 'fill_blank', prompt: 'Dit ___ mijn moeder. (1 persona)', correctAnswer: 'is', hint: '¿Una persona o varias?' },
        { id: 'm2l1e-10', type: 'fill_blank', prompt: 'Dit ___ mijn ouders. (varias personas)', correctAnswer: 'zijn', hint: '¿Una persona o varias?' },
        { id: 'm2l1e-11', type: 'fill_blank', prompt: 'Hij is ___ vriend: es mi novio.', correctAnswer: 'mijn', hint: '¿"mijn" o "een"?' },
        { id: 'm2l1e-12', type: 'fill_blank', prompt: 'Zij is ___ vriendin: es solo una amiga.', correctAnswer: 'een', hint: '¿"mijn" o "een"?' },
        // ── Ordenar frases ──
        { id: 'm2l1e-13', type: 'order_sentence', prompt: 'Ordena: "Esta es mi hermana."', options: ['Dit', 'is', 'mijn', 'zus'], correctAnswer: 'Dit is mijn zus' },
        { id: 'm2l1e-14', type: 'order_sentence', prompt: 'Ordena: "Estos son mis hijos."', options: ['Dit', 'zijn', 'mijn', 'kinderen'], correctAnswer: 'Dit zijn mijn kinderen' },
        { id: 'm2l1e-15', type: 'order_sentence', prompt: 'Ordena: "Mi familia es grande."', options: ['Mijn', 'familie', 'is', 'groot'], correctAnswer: 'Mijn familie is groot' },
        // ── Sopa de letras ──
        { id: 'm2l1e-16', type: 'word_scramble', prompt: '¿Cómo se dice "la hija"?', correctAnswer: 'dochter' },
        { id: 'm2l1e-17', type: 'word_scramble', prompt: '¿Cómo se dice "el hermano"?', correctAnswer: 'broer' },
        // ── Letras que faltan ──
        { id: 'm2l1e-18', type: 'letter_dash', prompt: 'Completa: "la madre"', correctAnswer: 'moeder', hint: 'de …' },
        { id: 'm2l1e-19', type: 'letter_dash', prompt: 'Completa: "los padres"', correctAnswer: 'ouders', hint: 'de …' },
        // ── Unir parejas ──
        { id: 'm2l1e-20', type: 'match_pairs', prompt: 'Une cada familiar con su traducción', correctAnswer: '', pairs: [
          { left: 'de vader', right: 'el padre' },
          { left: 'de moeder', right: 'la madre' },
          { left: 'de zoon', right: 'el hijo' },
          { left: 'de dochter', right: 'la hija' },
          { left: 'de opa', right: 'el abuelo' },
          { left: 'de oma', right: 'la abuela' },
        ] },
        { id: 'm2l1e-21', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'het gezin', right: 'la familia de casa' },
          { left: 'de familie', right: 'toda la familia' },
          { left: 'de partner', right: 'la pareja' },
          { left: 'de ouders', right: 'los padres' },
          { left: 'het kind', right: 'el niño' },
        ] },
        // ── Emoji ──
        { id: 'm2l1e-22', type: 'emoji_choice', prompt: '¿Qué emoji representa "de oma"?', options: ['👵', '👴', '👶', '👦'], correctAnswer: '👵', explanation: '"De oma" = la abuela.' },
        { id: 'm2l1e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "het gezin"?', options: ['🏠', '🌳', '💼', '🚗'], correctAnswer: '🏠', explanation: 'El gezin es la familia de una misma casa.' },
        // ── El intruso ──
        { id: 'm2l1e-24', type: 'odd_one_out', prompt: '¿Cuál NO es de la familia?', options: ['de broer', 'de zus', 'de bakker', 'de opa'], correctAnswer: 'de bakker', explanation: 'De bakker (el panadero) es una profesión.' },
        { id: 'm2l1e-25', type: 'odd_one_out', prompt: '¿Cuál va con "het"? (las otras con "de")', options: ['moeder', 'kind', 'vader', 'zus'], correctAnswer: 'kind', explanation: 'Het kind: la mayoría de la familia va con "de", pero kind es neutro.' },
        // ── Escribir ──
        { id: 'm2l1e-26', type: 'write_answer', prompt: 'Escribe en neerlandés: "Esta es mi madre"', correctAnswer: 'Dit is mijn moeder', hint: 'Empieza con "Dit…"' },
        { id: 'm2l1e-27', type: 'write_answer', prompt: 'Escribe en neerlandés: "Estos son mis padres"', correctAnswer: 'Dit zijn mijn ouders', hint: 'Varias personas' },
        // ── Escuchar ──
        { id: 'm2l1e-28', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Dit is mijn zus"', options: ['Dit is mijn zus', 'Dit is mijn zoon', 'Dit zijn mijn zussen', 'Dit is mijn broer'], correctAnswer: 'Dit is mijn zus' },
        { id: 'm2l1e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "de dochter"', options: ['de dochter', 'de moeder', 'de broer', 'de oma'], correctAnswer: 'de dochter' },
        { id: 'm2l1e-30', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn familie is groot"', options: ['Mi', 'familia', 'es', 'grande', 'pequeña', 'Su'], correctAnswer: 'Mi familia es grande' },
        { id: 'm2l1e-31', type: 'listen_translate', prompt: 'Escucha y traduce: "Hij is een vriend"', options: ['Él', 'es', 'un', 'amigo', 'novio', 'mi'], correctAnswer: 'Él es un amigo' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm2l1e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Dit zijn mijn ouders"', options: ['Estos', 'son', 'mis', 'padres', 'hijos', 'Esta', 'es'], correctAnswer: 'Estos son mis padres' },
        { id: 'm2l1e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Zij is mijn vriendin"', options: ['Ella', 'es', 'mi', 'novia', 'amiga', 'Él', 'novio'], correctAnswer: 'Ella es mi novia' },
        { id: 'm2l1e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Dit is mijn opa"', options: ['Este', 'es', 'mi', 'abuelo', 'abuela', 'padre', 'Esta'], correctAnswer: 'Este es mi abuelo' },
        { id: 'm2l1e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Zij zijn mijn broers en zussen"', options: ['Ellos', 'son', 'mis', 'hermanos', 'y', 'hermanas', 'padres', 'Ellas'], correctAnswer: 'Ellos son mis hermanos y hermanas' },
        // ── Del pack de ejercicios del profe (Familie en relaties, parte 1) ──
        { id: 'm2l1e-39', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de opa', right: 'el abuelo' },
          { left: 'de oma', right: 'la abuela' },
          { left: 'het kind', right: 'el niño' },
          { left: 'de kinderen', right: 'los niños' },
          { left: 'de partner', right: 'la pareja' },
          { left: 'het gezin', right: 'la familia (con la que vives)' },
        ] },
        { id: 'm2l1e-40', type: 'fill_blank', prompt: 'Dit is mijn ___. (moeder / ouders)', correctAnswer: 'moeder', hint: '"Dit is" es singular', explanation: 'Dit is + una persona; dit zijn + varias.' },
        { id: 'm2l1e-41', type: 'fill_blank', prompt: 'Dit ___ mijn ouders. (is / zijn)', correctAnswer: 'zijn', hint: 'ouders es plural', explanation: 'Con plural: dit zijn.' },
        { id: 'm2l1e-42', type: 'multiple_choice', prompt: 'Zij is mijn ___', options: ['vriendin', 'vriend', 'ouders', 'broer'], correctAnswer: 'vriendin', explanation: 'Zij = ella → vriendin (con -in).' },
        { id: 'm2l1e-43', type: 'order_sentence', prompt: 'Ordena: "Esta es mi madre"', options: ['Dit', 'is', 'mijn', 'moeder'], correctAnswer: 'Dit is mijn moeder' },
        { id: 'm2l1e-44', type: 'order_sentence', prompt: 'Ordena: "Él es mi novio"', options: ['Hij', 'is', 'mijn', 'vriend'], correctAnswer: 'Hij is mijn vriend' },
        { id: 'm2l1e-45', type: 'multiple_choice', prompt: '¿Cuál está bien?', options: ['Dit zijn mijn ouders', 'Dit is mijn ouders', 'Dit zijn mijn moeder', 'Dit ben mijn ouders'], correctAnswer: 'Dit zijn mijn ouders', explanation: 'Ouders es plural → zijn.' },
        { id: 'm2l1e-46', type: 'multiple_choice', prompt: 'Corrige: "Hij is mijn vriendin"', options: ['Hij is mijn vriend', 'Zij is mijn vriend', 'Hij is mijn vriendinnen', 'Está bien así'], correctAnswer: 'Hij is mijn vriend', explanation: 'Hij (él) → vriend; zij (ella) → vriendin.' },
        { id: 'm2l1e-47', type: 'fill_blank', prompt: 'Het ___ = la familia con la que vives (padres e hijos)', correctAnswer: 'gezin', hint: 'palabra de "het"', explanation: 'Gezin = el núcleo; familie = toda la familia, primos incluidos.' },
        { id: 'm2l1e-48', type: 'multiple_choice', prompt: '¿Qué diferencia hay entre "het gezin" y "de familie"?', options: ['Gezin es la familia con la que vives; familie es toda la familia', 'Son sinónimos exactos', 'Gezin son solo los padres', 'Familie son solo los primos'], correctAnswer: 'Gezin es la familia con la que vives; familie es toda la familia', explanation: 'Un gezin son padres e hijos en la misma casa. La familie incluye a abuelos, tíos y primos.' },
      ],
    },
    { type: 'review' },
  ],
};
const m2_les2: Lesson = {
  id: 'm2-les-2-zinsstructuur',
  moduleId: 'familie-vrienden',
  title: 'Les 2 — Grammatica | Zinnen maken',
  subtitle: 'La estructura S + V + Resto',
  order: 2,
  learningObjective: 'Construir frases correctas con la estructura Sujeto + Verbo + Resto, sin traducir literalmente del español',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Zinnen maken: S + V + R',
      intro: 'El español y el neerlandés se parecen… pero no son iguales. Hoy aprendes EL esquema con el que se construye casi cualquier frase neerlandesa: Sujeto + Verbo + Resto.',
      objectives: [
        'Reconocer la estructura S–V–Resto',
        'Construir frases correctas (sin traducir literalmente)',
        'Convertir palabras sueltas en frases completas',
      ],
      sections: [
        {
          heading: '🚂 La estructura básica: S + V + R',
          body: '**S**ujeto (onderwerp) + **V**erbo (werkwoord) + **R**esto (de rest). *Mijn broer woont in Utrecht* = Mi hermano vive en Utrecht. Regla de oro: **el verbo SIEMPRE va en segundo lugar**.',
          items: [
            { nl: 'Mijn ouders werken in Nederland', es: 'Mis padres trabajan en Países Bajos' },
            { nl: 'Mijn moeder woont in Spanje', es: 'Mi madre vive en España' },
            { nl: 'Mijn vriend studeert in Amsterdam', es: 'Mi novio estudia en Ámsterdam' },
          ],
        },
        {
          heading: '🧩 ¿Qué es "el resto"?',
          body: 'El resto responde a **dónde / cuándo / qué**: *in Nederland* (dónde), *in februari* (cuándo), *aardappels* (qué). *Hij eet aardappels* · *Ik werk in de zomer*.',
        },
        {
          heading: '🔧 Conjugar (repaso con truco nuevo)',
          body: 'Infinitivo − en = raíz → ik = raíz · jij/hij/zij/het = raíz + t · plural = infinitivo. Nuevo matiz: si la raíz queda con UNA consonante al final (*dromen, slapen, studeren*), **alarga la vocal**: droom, slaap, studeer. Con dos consonantes (*werken, zingen, brengen*) no hace falta: werk, zing, breng.',
          items: [
            { nl: 'dromen → ik droom', es: 'soñar' },
            { nl: 'slapen → ik slaap', es: 'dormir' },
            { nl: 'zingen → ik zing', es: 'cantar' },
          ],
        },
        {
          heading: '⚠️ La GRAN diferencia con el español',
          body: 'En español dices "Vive en Utrecht" sin sujeto. En neerlandés eso está mal: **SIEMPRE hace falta el sujeto** → *Hij woont in Utrecht*.',
        },
      ],
      tip: 'Cuando dudes, monta el tren: ¿QUIÉN? (S) → ¿QUÉ HACE? (V, en 2º lugar, bien conjugado) → el resto. Y nunca dejes el tren sin conductor: el sujeto es obligatorio.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l2v-zin',        dutch: 'de zin',        spanish: 'la frase',            article: 'de',  emoji: '🚂', color: '#0b7a4d', exampleNl: 'Ik maak een zin.',              exampleEs: 'Hago una frase.',                category: 'grammatica', difficulty: 'A0' },
        { id: 'm2l2v-werkwoord',  dutch: 'het werkwoord', spanish: 'el verbo',            article: 'het', emoji: '⚙️', color: '#1a7a40', exampleNl: 'Het werkwoord staat op plek twee.', exampleEs: 'El verbo va en el segundo lugar.', category: 'grammatica', difficulty: 'A0' },
        { id: 'm2l2v-dromen',     dutch: 'dromen',        spanish: 'soñar',               article: null,  emoji: '💭', color: '#0d6e33', exampleNl: 'Ik droom in het Nederlands!',   exampleEs: '¡Sueño en neerlandés!',          category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l2v-zingen',     dutch: 'zingen',        spanish: 'cantar',              article: null,  emoji: '🎤', color: '#0b7a4d', exampleNl: 'Mijn zus zingt heel mooi.',     exampleEs: 'Mi hermana canta muy bonito.',   category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l2v-brengen',    dutch: 'brengen',       spanish: 'llevar / traer',      article: null,  emoji: '📦', color: '#1a7a40', exampleNl: 'Ik breng koffie voor iedereen.', exampleEs: 'Traigo café para todos.',       category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l2v-douche',     dutch: 'de douche',     spanish: 'la ducha',            article: 'de',  emoji: '🚿', color: '#0d6e33', exampleNl: 'Mijn broer zingt onder de douche.', exampleEs: 'Mi hermano canta en la ducha.', category: 'algemeen', difficulty: 'A0' },
        { id: 'm2l2v-gaan',       dutch: 'gaan',          spanish: 'ir',                  article: null,  emoji: '➡️', color: '#2e7d52', exampleNl: 'Wij gaan naar Spanje.',         exampleEs: 'Vamos a España.',                category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l2v-samen',      dutch: 'samen',         spanish: 'juntos / juntas',     article: null,  emoji: '🤝', color: '#0b7a4d', exampleNl: 'Wij werken samen.',             exampleEs: 'Trabajamos juntos.',             category: 'algemeen', difficulty: 'A0' },
        { id: 'm2l2v-restaurant', dutch: 'het restaurant', spanish: 'el restaurante',     article: 'het', emoji: '🍴', color: '#1a7a40', exampleNl: 'Het restaurant opent in Utrecht.', exampleEs: 'El restaurante abre en Utrecht.', category: 'algemeen', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l2p-1',  dutch: 'Mijn broer woont in Utrecht.',       spanish: 'Mi hermano vive en Utrecht.',         context: 'S+V+R' },
        { id: 'm2l2p-2',  dutch: 'Mijn ouders werken in Nederland.',   spanish: 'Mis padres trabajan en Países Bajos.', context: 'S+V+R' },
        { id: 'm2l2p-3',  dutch: 'Mijn moeder woont in Spanje.',       spanish: 'Mi madre vive en España.',            context: 'S+V+R' },
        { id: 'm2l2p-4',  dutch: 'Mijn vriend studeert in Amsterdam.', spanish: 'Mi novio estudia en Ámsterdam.',      context: 'S+V+R' },
        { id: 'm2l2p-5',  dutch: 'Mijn vader werkt in een winkel.',    spanish: 'Mi padre trabaja en una tienda.',     context: 'S+V+R' },
        { id: 'm2l2p-6',  dutch: 'Hij eet aardappels.',                spanish: 'Él come patatas.',                    context: 'El resto: qué' },
        { id: 'm2l2p-7',  dutch: 'Ik werk in de zomer.',               spanish: 'Trabajo en verano.',                  context: 'El resto: cuándo' },
        { id: 'm2l2p-8',  dutch: 'Zij werkt weinig.',                  spanish: 'Ella trabaja poco.',                  context: 'El resto: cuánto' },
        { id: 'm2l2p-9',  dutch: 'Ik droom in het Nederlands.',        spanish: 'Sueño en neerlandés.',                context: 'Verbos nuevos' },
        { id: 'm2l2p-10', dutch: 'Mijn zus zingt heel mooi.',          spanish: 'Mi hermana canta muy bonito.',        context: 'Verbos nuevos' },
        { id: 'm2l2p-11', dutch: 'Het kind slaapt.',                   spanish: 'El niño duerme.',                     context: 'Verbos nuevos' },
        { id: 'm2l2p-12', dutch: 'Wij gaan naar Spanje.',              spanish: 'Vamos a España.',                     context: 'Verbos nuevos' },
      ],
    },
    {
      // Antes esto era el resumen de la lección puesto en prosa: la metáfora
      // del tren, el verbo en "plek twee" en mayúsculas y una comparación con
      // el español dirigida al lector. Eso ya está dos pantallas antes.
      // Ahora es un texto de verdad sobre dónde vive la gente, y las frases
      // enteras (sujeto, verbo segundo, resto) son el texto, no el tema.
      type: 'lezen',
      title: 'Waar wonen de Nederlanders?',
      textNl: `Nederland is een klein land met veel mensen.

In Nederland wonen ongeveer achttien miljoen mensen. Het land is klein, dus de steden liggen dicht bij elkaar.

De grote steden
Amsterdam is de grootste stad. Daar wonen bijna een miljoen mensen. Rotterdam is nummer twee. Daarna komen Den Haag en Utrecht.

Wonen en werken
Veel mensen wonen niet in de stad waar ze werken. Ze wonen in een dorp en ze reizen elke dag naar de stad. De trein van Utrecht naar Amsterdam duurt een half uur.

De fiets
Bijna iedereen heeft een fiets. In Nederland staan meer fietsen dan er mensen wonen: ongeveer drieëntwintig miljoen.`,
      textEs: `Países Bajos es un país pequeño con mucha gente.

En Países Bajos viven unos dieciocho millones de personas. El país es pequeño, así que las ciudades están cerca unas de otras.

Las ciudades grandes
Ámsterdam es la ciudad más grande. Allí viven casi un millón de personas. Róterdam es la número dos. Después vienen La Haya y Utrecht.

Vivir y trabajar
Mucha gente no vive en la ciudad donde trabaja. Viven en un pueblo y viajan cada día a la ciudad. El tren de Utrecht a Ámsterdam tarda media hora.

La bici
Casi todo el mundo tiene una bici. En Países Bajos hay más bicis que personas: unos veintitrés millones.`,
      exercises: [
        { id: 'm2l2lz-1', type: 'multiple_choice', prompt: '¿Cuánta gente vive en Países Bajos?', options: ['Unos dieciocho millones', 'Unos ocho millones', 'Casi un millón', 'Veintitrés millones'], correctAnswer: 'Unos dieciocho millones', explanation: '"ongeveer achttien miljoen mensen".' },
        { id: 'm2l2lz-2', type: 'multiple_choice', prompt: '¿Cuál es la ciudad más grande?', options: ['Ámsterdam', 'Róterdam', 'La Haya', 'Utrecht'], correctAnswer: 'Ámsterdam', explanation: '"Amsterdam is de grootste stad."' },
        { id: 'm2l2lz-3', type: 'multiple_choice', prompt: '¿Cuánta gente vive en Ámsterdam?', options: ['Casi un millón', 'Dieciocho millones', 'Medio millón', 'No lo dice'], correctAnswer: 'Casi un millón', explanation: '"Daar wonen bijna een miljoen mensen."' },
        { id: 'm2l2lz-4', type: 'multiple_choice', prompt: '¿Qué ciudad es la número dos?', options: ['Róterdam', 'Utrecht', 'La Haya', 'Groninga'], correctAnswer: 'Róterdam', explanation: '"Rotterdam is nummer twee."' },
        { id: 'm2l2lz-5', type: 'multiple_choice', prompt: '¿Cuánto tarda el tren de Utrecht a Ámsterdam?', options: ['Media hora', 'Una hora', 'Dos horas', 'Quince minutos'], correctAnswer: 'Media hora', explanation: '"duurt een half uur".' },
        { id: 'm2l2lz-6', type: 'true_false', prompt: 'Toda la gente vive en la ciudad donde trabaja.', correctAnswer: 'falso', explanation: '"Veel mensen wonen niet in de stad waar ze werken."' },
        { id: 'm2l2lz-7', type: 'multiple_choice', prompt: '¿Cuántas bicis hay en Países Bajos?', options: ['Unos veintitrés millones', 'Unos dieciocho millones', 'Un millón', 'No lo dice'], correctAnswer: 'Unos veintitrés millones', explanation: '"meer fietsen dan er mensen wonen: ongeveer drieëntwintig miljoen".' },
        { id: 'm2l2lz-8', type: 'true_false', prompt: 'En Países Bajos hay más bicis que personas.', correctAnswer: 'verdadero', explanation: 'Veintitrés millones de bicis frente a dieciocho millones de personas.' },
        { id: 'm2l2lz-9', type: 'order_sentence', prompt: 'Ordena la frase del texto: "Mucha gente vive en un pueblo"', options: ['Veel', 'mensen', 'wonen', 'in', 'een', 'dorp'], correctAnswer: 'Veel mensen wonen in een dorp' },
        { id: 'm2l2lz-10', type: 'fill_blank', prompt: 'Ze ___ elke dag naar de stad. (viajar)', correctAnswer: 'reizen', hint: 'plural: el verbo va entero' },
      ],
    },
    {
      // Reescrito (sept 2026). El anterior, "De zinnenfabriek", era la clase
      // de gramática puesta en boca de dos personas: Anna corrigiendo frases y
      // David preguntando si "slaapt" lleva dos aes. Eso no lo dice nadie en un
      // café, y encima repetía lo que el resumen ya explica.
      //
      // Regla, la misma que ya vale para los textos de Lezen: la gramática
      // aparece porque la situación la pide, nunca al revés. Aquí David cuenta
      // que viene su hermana, y para contar quién viene, cuándo, cuánto se
      // queda y dónde duerme cada uno hacen falta justo las frases enteras
      // (sujeto + verbo + resto) que enseña esta lección. Nadie explica nada.
      type: 'dialogue',
      dialogue: {
        id: 'm2d2',
        title: 'Nieuws van thuis',
        context: 'David heeft nieuws uit Argentinië. Achtste ontmoeting.',
        lines: [
          { id: 'm2d2-1',  speaker: 'Anna',  dutch: 'Hoi David! Jij bent vrolijk vandaag.', spanish: '¡Hola David! Hoy estás contento.' },
          { id: 'm2d2-2',  speaker: 'David', dutch: 'Ik heb goed nieuws. Mijn zus Lucía komt naar Nederland!', spanish: 'Tengo buenas noticias. ¡Mi hermana Lucía viene a Países Bajos!' },
          { id: 'm2d2-3',  speaker: 'Anna',  dutch: 'Wat leuk! Wanneer komt ze?', spanish: '¡Qué bien! ¿Cuándo viene?' },
          { id: 'm2d2-4',  speaker: 'David', dutch: 'In oktober. Ze blijft twee weken.', spanish: 'En octubre. Se queda dos semanas.' },
          { id: 'm2d2-5',  speaker: 'Anna',  dutch: 'Komt ze alleen?', spanish: '¿Viene sola?' },
          { id: 'm2d2-6',  speaker: 'David', dutch: 'Nee, haar dochter komt ook. Ze is zes jaar oud.', spanish: 'No, su hija viene también. Tiene seis años.' },
          { id: 'm2d2-7',  speaker: 'Anna',  dutch: 'Wat leuk voor jou! En waar slapen ze?', spanish: '¡Qué bien para ti! ¿Y dónde duermen?' },
          { id: 'm2d2-8',  speaker: 'David', dutch: 'Lucía slaapt in mijn kamer. Ik slaap op de bank.', spanish: 'Lucía duerme en mi habitación. Yo duermo en el sofá.' },
          { id: 'm2d2-9',  speaker: 'Anna',  dutch: 'Haha, jij bent een goede broer. Wat gaan jullie doen?', spanish: 'Jaja, eres un buen hermano. ¿Qué vais a hacer?' },
          { id: 'm2d2-10', speaker: 'David', dutch: 'Wij gaan naar Amsterdam. En naar de zee.', spanish: 'Vamos a Ámsterdam. Y al mar.' },
          { id: 'm2d2-11', speaker: 'Anna',  dutch: 'Kom ook naar Haarlem! Dan eten we samen in een restaurant.', spanish: '¡Venid también a Haarlem! Así comemos juntos en un restaurante.' },
          { id: 'm2d2-12', speaker: 'David', dutch: 'Heel graag. Lucía neemt mate mee uit Argentinië.', spanish: 'Encantado. Lucía se trae mate de Argentina.' },
          { id: 'm2d2-13', speaker: 'Anna',  dutch: 'Mate? Wat is dat?', spanish: '¿Mate? ¿Qué es eso?' },
          { id: 'm2d2-14', speaker: 'David', dutch: 'We drinken dat elke dag in Argentinië. Dan drink jij het ook!', spanish: 'Lo bebemos todos los días en Argentina. ¡Así que tú también lo pruebas!' },
          { id: 'm2d2-15', speaker: 'Anna',  dutch: 'Afgesproken! Nog even wachten dus.', spanish: '¡Trato hecho! Toca esperar un poco entonces.' },
          { id: 'm2d2-16', speaker: 'David', dutch: 'Ik droom nu al van oktober.', spanish: 'Ya estoy soñando con octubre.' },
        ],
      },
      exercises: [
        { id: 'm2d2q-1', type: 'multiple_choice', prompt: '¿Quién viene a Países Bajos?', options: ['La hermana de David', 'La madre de David', 'El hermano de Anna', 'Nadie'], correctAnswer: 'La hermana de David', explanation: '"Mijn zus Lucía komt naar Nederland!"' },
        { id: 'm2d2q-2', type: 'multiple_choice', prompt: '¿Cuándo viene?', options: ['En octubre', 'En agosto', 'En diciembre', 'La semana que viene'], correctAnswer: 'En octubre', explanation: '"In oktober."' },
        { id: 'm2d2q-3', type: 'multiple_choice', prompt: '¿Cuánto tiempo se queda?', options: ['Dos semanas', 'Dos meses', 'Un fin de semana', 'Tres días'], correctAnswer: 'Dos semanas', explanation: '"Ze blijft twee weken."' },
        { id: 'm2d2q-4', type: 'multiple_choice', prompt: '¿Quién viene con ella?', options: ['Su hija', 'Su marido', 'Sus padres', 'Viene sola'], correctAnswer: 'Su hija', explanation: '"Haar dochter komt ook. Zij is zes jaar."' },
        { id: 'm2d2q-5', type: 'multiple_choice', prompt: '¿Dónde va a dormir David?', options: ['En el sofá', 'En su habitación', 'En un hotel', 'En casa de Anna'], correctAnswer: 'En el sofá', explanation: '"Ik slaap op de bank": le deja su habitación a su hermana.' },
        { id: 'm2d2q-6', type: 'fill_blank', prompt: 'Lucía ___ in mijn kamer. (slapen)', correctAnswer: 'slaapt', hint: 'tercera persona: raíz + t', explanation: 'Slapen → slaap → slaapt. La raíz alarga la vocal.' },
        { id: 'm2d2q-7', type: 'multiple_choice', prompt: '¿Cuál de estas frases está bien construida?', options: ['Wij gaan naar Amsterdam', 'Wij naar Amsterdam gaan', 'Gaan naar Amsterdam wij', 'Naar Amsterdam wij gaan'], correctAnswer: 'Wij gaan naar Amsterdam', explanation: 'Sujeto, verbo en el segundo lugar, y el resto detrás.' },
        { id: 'm2d2q-8', type: 'multiple_choice', prompt: '¿Qué trae Lucía de Argentina?', options: ['Mate', 'Café', 'Vino', 'Nada'], correctAnswer: 'Mate', explanation: '"Lucía neemt mate mee uit Argentinië."' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l2e-1',  type: 'multiple_choice', prompt: '¿En qué lugar de la frase va SIEMPRE el verbo?', options: ['En el segundo', 'En el primero', 'Al final', 'Da igual'], correctAnswer: 'En el segundo', explanation: 'La regla de oro: S + V(2º) + Resto.' },
        { id: 'm2l2e-2',  type: 'multiple_choice', prompt: '¿Cuál es la frase CORRECTA?', options: ['Mijn vader werkt in een winkel.', 'Mijn vader in een winkel werkt.', 'Werkt mijn vader in een winkel.', 'In een winkel mijn vader werkt.'], correctAnswer: 'Mijn vader werkt in een winkel.', explanation: 'Sujeto (mijn vader) + verbo en 2º (werkt) + resto.' },
        { id: 'm2l2e-3',  type: 'multiple_choice', prompt: '"Vive en Utrecht" en neerlandés correcto es…', options: ['Hij woont in Utrecht.', 'Woont in Utrecht.', 'In Utrecht woont.', 'Utrecht woont.'], correctAnswer: 'Hij woont in Utrecht.', explanation: 'El sujeto es SIEMPRE obligatorio en neerlandés.' },
        { id: 'm2l2e-4',  type: 'multiple_choice', prompt: '¿Cuál es la raíz de "slapen"?', options: ['slaap', 'slap', 'slapen', 'slaapt'], correctAnswer: 'slaap', explanation: 'La raíz alarga la vocal para mantener el sonido: slapen → slaap.' },
        { id: 'm2l2e-5',  type: 'multiple_choice', prompt: '¿Y la raíz de "zingen"?', options: ['zing', 'ziing', 'zingt', 'zingen'], correctAnswer: 'zing', explanation: 'La raíz acaba en dos consonantes (ng): no hay que alargar nada.' },
        // ── Verdadero / Falso ──
        { id: 'm2l2e-6',  type: 'true_false', prompt: 'En neerlandés puedes omitir el sujeto como en español.', correctAnswer: 'falso', explanation: 'Nunca: la frase siempre necesita su sujeto.' },
        { id: 'm2l2e-7',  type: 'true_false', prompt: '"El resto" de la frase responde a dónde, cuándo o qué.', correctAnswer: 'verdadero', explanation: 'in Nederland (dónde), in februari (cuándo), aardappels (qué).' },
        { id: 'm2l2e-8',  type: 'true_false', prompt: '"Ik droom" está mal escrito: debería ser "ik drom".', correctAnswer: 'falso', explanation: 'La raíz de dromen alarga la vocal: droom.' },
        // ── Completar ──
        { id: 'm2l2e-9',  type: 'fill_blank', prompt: 'Mijn moeder ___ in Spanje. (vivir)', correctAnswer: 'woont', hint: 'raíz + t (vocal larga)' },
        { id: 'm2l2e-10', type: 'fill_blank', prompt: 'Ik ___ in Amsterdam. (trabajar)', correctAnswer: 'werk', hint: 'con ik va la raíz' },
        { id: 'm2l2e-11', type: 'fill_blank', prompt: 'Mijn broer ___ in Utrecht. (estudiar)', correctAnswer: 'studeert', hint: 'raíz + t (alarga la vocal: studeer)' },
        { id: 'm2l2e-12', type: 'fill_blank', prompt: 'Het kind ___. (dormir)', correctAnswer: 'slaapt', hint: 'raíz + t (vocal larga: aa)' },
        { id: 'm2l2e-13', type: 'fill_blank', prompt: 'Wij ___ naar Spanje. (ir)', correctAnswer: 'gaan', hint: 'plural → infinitivo' },
        // ── Ordenar frases (¡el corazón de esta lección!) ──
        { id: 'm2l2e-14', type: 'order_sentence', prompt: 'Ordena: "Yo vivo en Países Bajos."', options: ['Ik', 'woon', 'in', 'Nederland'], correctAnswer: 'Ik woon in Nederland' },
        { id: 'm2l2e-15', type: 'order_sentence', prompt: 'Ordena: "Mi padre trabaja en una tienda."', options: ['Mijn', 'vader', 'werkt', 'in', 'een', 'winkel'], correctAnswer: 'Mijn vader werkt in een winkel' },
        { id: 'm2l2e-16', type: 'order_sentence', prompt: 'Ordena: "Mi novio estudia en Ámsterdam."', options: ['Mijn', 'vriend', 'studeert', 'in', 'Amsterdam'], correctAnswer: 'Mijn vriend studeert in Amsterdam' },
        { id: 'm2l2e-17', type: 'order_sentence', prompt: 'Ordena: "Trabajamos juntos."', options: ['Wij', 'werken', 'samen'], correctAnswer: 'Wij werken samen' },
        // ── Sopa de letras ──
        { id: 'm2l2e-18', type: 'word_scramble', prompt: '¿Cómo se dice "soñar"?', correctAnswer: 'dromen' },
        { id: 'm2l2e-19', type: 'word_scramble', prompt: '¿Cómo se dice "cantar"?', correctAnswer: 'zingen' },
        // ── Letras que faltan ──
        { id: 'm2l2e-20', type: 'letter_dash', prompt: 'Completa: "dormir"', correctAnswer: 'slapen', hint: 'Het kind …' },
        { id: 'm2l2e-21', type: 'letter_dash', prompt: 'Completa: "llevar / traer"', correctAnswer: 'brengen', hint: 'Ik … koffie' },
        // ── Unir parejas ──
        { id: 'm2l2e-22', type: 'match_pairs', prompt: 'Une cada verbo con su traducción', correctAnswer: '', pairs: [
          { left: 'dromen', right: 'soñar' },
          { left: 'slapen', right: 'dormir' },
          { left: 'zingen', right: 'cantar' },
          { left: 'brengen', right: 'llevar / traer' },
          { left: 'eten', right: 'comer' },
          { left: 'gaan', right: 'ir' },
        ] },
        { id: 'm2l2e-23', type: 'match_pairs', prompt: 'Une cada infinitivo con su raíz', correctAnswer: '', pairs: [
          { left: 'dromen', right: 'droom' },
          { left: 'slapen', right: 'slaap' },
          { left: 'studeren', right: 'studeer' },
          { left: 'zingen', right: 'zing' },
          { left: 'brengen', right: 'breng' },
        ] },
        // ── Emoji ──
        { id: 'm2l2e-24', type: 'emoji_choice', prompt: '¿Qué emoji representa "slapen"?', options: ['😴', '🎤', '💭', '🍽️'], correctAnswer: '😴', explanation: '"Slapen" = dormir.' },
        { id: 'm2l2e-25', type: 'emoji_choice', prompt: '¿Qué emoji representa "zingen"?', options: ['🎤', '😴', '📦', '➡️'], correctAnswer: '🎤', explanation: '"Zingen" = cantar.' },
        // ── El intruso ──
        { id: 'm2l2e-26', type: 'odd_one_out', prompt: '¿Qué raíz NO alarga la vocal?', options: ['droom', 'slaap', 'zing', 'studeer'], correctAnswer: 'zing', explanation: 'Zingen acaba la raíz en dos consonantes (ng): no alarga. Las otras sí.' },
        { id: 'm2l2e-27', type: 'odd_one_out', prompt: '¿Cuál NO es una frase correcta?', options: ['Ik woon in Nederland', 'Mijn zus zingt mooi', 'Woont in Utrecht', 'Het kind slaapt'], correctAnswer: 'Woont in Utrecht', explanation: '¡Le falta el sujeto! En neerlandés es obligatorio.' },
        // ── Escribir ──
        { id: 'm2l2e-28', type: 'write_answer', prompt: 'Escribe en neerlandés: "Mi hermana vive en Madrid"', correctAnswer: 'Mijn zus woont in Madrid', hint: 'S + V(2º) + resto' },
        { id: 'm2l2e-29', type: 'write_answer', prompt: 'Escribe la raíz de "slapen"', correctAnswer: 'slaap', hint: 'Recuerda alargar la vocal' },
        // ── Escuchar ──
        { id: 'm2l2e-30', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Mijn ouders werken in Nederland"', options: ['Mijn ouders werken in Nederland', 'Mijn ouders wonen in Nederland', 'Mijn ouders werken in een winkel', 'Mijn vader werkt in Nederland'], correctAnswer: 'Mijn ouders werken in Nederland' },
        { id: 'm2l2e-31', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Het kind slaapt"', options: ['Het kind slaapt', 'Het kind slaat', 'De kinderen slapen', 'Het kind zingt'], correctAnswer: 'Het kind slaapt' },
        { id: 'm2l2e-32', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn zus zingt heel mooi"', options: ['Mi', 'hermana', 'canta', 'muy', 'bonito', 'duerme'], correctAnswer: 'Mi hermana canta muy bonito' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm2l2e-35', type: 'true_false', prompt: '"Canta en la ducha" se puede traducir sin añadir sujeto.', correctAnswer: 'falso', explanation: 'En neerlandés el sujeto es obligatorio: Mijn broer zingt onder de douche.' },
        { id: 'm2l2e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn broer woont in Utrecht"', options: ['Mi', 'hermano', 'vive', 'en', 'Utrecht', 'trabaja', 'hermana', 'Ámsterdam'], correctAnswer: 'Mi hermano vive en Utrecht' },
        { id: 'm2l2e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn vader werkt in een winkel"', options: ['Mi', 'padre', 'trabaja', 'en', 'una', 'tienda', 'madre', 'oficina', 'vive'], correctAnswer: 'Mi padre trabaja en una tienda' },
        { id: 'm2l2e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik droom in het Nederlands"', options: ['Sueño', 'en', 'neerlandés', 'Hablo', 'español', 'Canto'], correctAnswer: 'Sueño en neerlandés' },
        { id: 'm2l2e-39', type: 'listen_translate', prompt: 'Escucha y traduce: "Het kind slaapt"', options: ['El', 'niño', 'duerme', 'canta', 'La', 'chica'], correctAnswer: 'El niño duerme' },
        // ── Del pack de ejercicios del profe (parte 2: la frase-tren con la familia) ──
        { id: 'm2l2e-40', type: 'order_sentence', prompt: 'Ordena: "Mi hermano vive en Utrecht"', options: ['Mijn broer', 'woont', 'in Utrecht'], correctAnswer: 'Mijn broer woont in Utrecht' },
        { id: 'm2l2e-41', type: 'order_sentence', prompt: 'Ordena: "Mis padres trabajan en Países Bajos"', options: ['Mijn ouders', 'werken', 'in Nederland'], correctAnswer: 'Mijn ouders werken in Nederland' },
        { id: 'm2l2e-42', type: 'order_sentence', prompt: 'Ordena: "Mi novio estudia en Ámsterdam"', options: ['Mijn vriend', 'studeert', 'in Amsterdam'], correctAnswer: 'Mijn vriend studeert in Amsterdam' },
        { id: 'm2l2e-43', type: 'multiple_choice', prompt: 'Mijn ouders ___ in Nederland.', options: ['werken', 'werkt', 'werk', 'werkte'], correctAnswer: 'werken', explanation: 'Ouders = plural → verbo entero.' },
        { id: 'm2l2e-44', type: 'fill_blank', prompt: 'Mijn broer ___ (wonen) in Utrecht.', correctAnswer: 'woont', hint: 'raíz + t' },
        { id: 'm2l2e-45', type: 'fill_blank', prompt: 'Jij ___ (wonen) in Spanje.', correctAnswer: 'woont', hint: 'jij también lleva -t' },
        { id: 'm2l2e-46', type: 'fill_blank', prompt: 'Wij ___ (werken) in Nederland.', correctAnswer: 'werken', hint: 'plural → verbo entero' },
        { id: 'm2l2e-47', type: 'multiple_choice', prompt: 'Corrige: "Mijn moeder Spanje woont"', options: ['Mijn moeder woont in Spanje', 'Mijn moeder in Spanje woont', 'Woont mijn moeder Spanje', 'Spanje woont mijn moeder'], correctAnswer: 'Mijn moeder woont in Spanje', explanation: 'Sujeto, verbo en el lugar dos, y luego el resto. Y "in" delante del país.' },
        { id: 'm2l2e-48', type: 'multiple_choice', prompt: 'Corrige: "Mijn vriend Amsterdam studeert"', options: ['Mijn vriend studeert in Amsterdam', 'Mijn vriend in Amsterdam studeert', 'Studeert mijn vriend Amsterdam', 'Está bien así'], correctAnswer: 'Mijn vriend studeert in Amsterdam', explanation: 'El verbo no puede irse al final en una frase normal.' },
        { id: 'm2l2e-49', type: 'write_answer', prompt: 'De lista a frase: "mijn broer – Utrecht – studeren"', correctAnswer: 'Mijn broer studeert in Utrecht', hint: 'Sujeto + verbo + in + ciudad' },
        { id: 'm2l2e-50', type: 'write_answer', prompt: 'De lista a frase: "mijn ouders – Nederland – werken"', correctAnswer: 'Mijn ouders werken in Nederland', hint: 'plural → verbo entero' },
      ],
    },
    { type: 'review' },
  ],
};
const m2_les3: Lesson = {
  id: 'm2-les-3-kalender',
  moduleId: 'familie-vrienden',
  title: 'Les 3 — Woordenschat | Kalender, dagen en momenten',
  subtitle: 'Días, meses y palabras de tiempo para hacer planes',
  order: 3,
  learningObjective: 'Decir cuándo pasa algo: días, meses y palabras de tiempo, con el tiempo al final de la frase',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Kalender, dagen en momenten',
      intro: 'Hoy aprendes a decir CUÁNDO pasa algo: citas, planes y momentos en familia. "Ik bezoek mijn oma morgen": visito a mi abuela mañana.',
      objectives: [
        'Usar los días y los meses en frases',
        'Usar las palabras de tiempo (hoy, mañana, ayer…)',
        'Hacer frases sobre planes: S + V + resto + tiempo',
      ],
      sections: [
        {
          heading: '📅 Los días · con OP',
          body: 'Para decir EN QUÉ DÍA haces algo usas **op**: *Ik werk op maandag* · *Ik zie mijn familie op zaterdag*. Los días: maandag, dinsdag, woensdag, donderdag, vrijdag, zaterdag, zondag (los tienes como flashcards en la lección extra "Dagen").',
        },
        {
          heading: '🗓️ Los meses · con IN',
          body: 'Para el MES usas **in**: *Mijn moeder is jarig in juni* · *Ik ga op vakantie in augustus*. Los meses: januari, februari, maart, april, mei, juni, juli, augustus, september, oktober, november, december (flashcards en la extra "Maanden").',
        },
        {
          heading: '⏰ Las palabras de tiempo',
          items: [
            { nl: 'vandaag', es: 'hoy' },
            { nl: 'morgen', es: 'mañana' },
            { nl: 'gisteren', es: 'ayer' },
            { nl: 'overmorgen', es: 'pasado mañana' },
            { nl: 'dit weekend', es: 'este fin de semana' },
            { nl: 'volgende week', es: 'la semana que viene' },
          ],
        },
        {
          heading: '🚂 ¿Dónde va el tiempo en la frase?',
          body: 'El tiempo forma parte del "resto". Truco para hacerte la vida fácil: **ponlo al final**: *Ik bezoek mijn oma morgen* · *Wij zien onze vrienden dit weekend* · *Ik werk vandaag*.',
        },
        {
          heading: '🎂 Jarig zijn',
          body: '**Jarig zijn** = cumplir años (¡muy neerlandés!): *Mijn moeder is jarig in juni* = mi madre cumple años en junio.',
        },
      ],
      tip: 'OP para el día, IN para el mes, y el tiempo al final de la frase. "Ik bezoek mijn oma OP zaterdag" · "Ik ben jarig IN januari". (La hora la ves entera en el módulo 4, en "Hoe laat is het?".)',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l3v-morgen',    dutch: 'morgen',          spanish: 'mañana',                    article: null, emoji: '🌤️', color: '#0b7a4d', exampleNl: 'Ik bezoek mijn oma morgen.',       exampleEs: 'Visito a mi abuela mañana.',        category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-gisteren',  dutch: 'gisteren',        spanish: 'ayer',                      article: null, emoji: '⏪', color: '#1a7a40', exampleNl: 'Gisteren was het zondag.',         exampleEs: 'Ayer fue domingo.',                 category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-overmorgen', dutch: 'overmorgen',     spanish: 'pasado mañana',             article: null, emoji: '⏩', color: '#0d6e33', exampleNl: 'Ik werk overmorgen.',              exampleEs: 'Trabajo pasado mañana.',            category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-week',      dutch: 'de week',         spanish: 'la semana',                 article: 'de', emoji: '📆', color: '#2e7d52', exampleNl: 'De week heeft zeven dagen.',       exampleEs: 'La semana tiene siete días.',       category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-volgendeweek', dutch: 'volgende week', spanish: 'la semana que viene',      article: null, emoji: '➡️', color: '#0b7a4d', exampleNl: 'Wij werken volgende week.',        exampleEs: 'Trabajamos la semana que viene.',   category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-maand',     dutch: 'de maand',        spanish: 'el mes',                    article: 'de', emoji: '🗓️', color: '#1a7a40', exampleNl: 'Juni is een mooie maand.',         exampleEs: 'Junio es un mes bonito.',           category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-afspraak',  dutch: 'de afspraak',     spanish: 'la cita / el compromiso',   article: 'de', emoji: '🤝', color: '#0d6e33', exampleNl: 'Ik heb een afspraak op dinsdag.',  exampleEs: 'Tengo una cita el martes.',         category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-kalender',  dutch: 'de kalender',     spanish: 'el calendario',             article: 'de', emoji: '📅', color: '#2e7d52', exampleNl: 'De afspraak staat in de kalender.', exampleEs: 'La cita está en el calendario.',   category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-bezoeken',  dutch: 'bezoeken',        spanish: 'visitar',                   article: null, emoji: '🚪', color: '#0b7a4d', exampleNl: 'Ik bezoek mijn oma morgen.',       exampleEs: 'Visito a mi abuela mañana.',        category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l3v-zien',      dutch: 'zien',            spanish: 'ver',                       article: null, emoji: '👀', color: '#1a7a40', exampleNl: 'Wij zien onze vrienden dit weekend.', exampleEs: 'Vemos a nuestros amigos este finde.', category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l3v-jarig',     dutch: 'jarig zijn',      spanish: 'cumplir años',              article: null, emoji: '🎂', color: '#0d6e33', exampleNl: 'Mijn moeder is jarig in juni.',    exampleEs: 'Mi madre cumple años en junio.',    category: 'tijd', difficulty: 'A0' },
        { id: 'm2l3v-vakantie',  dutch: 'de vakantie',     spanish: 'las vacaciones',            article: 'de', emoji: '🏖️', color: '#2e7d52', exampleNl: 'Ik ga op vakantie in augustus.',   exampleEs: 'Me voy de vacaciones en agosto.',   category: 'tijd', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l3p-1',  dutch: 'Ik werk op maandag.',                spanish: 'Trabajo el lunes.',                     context: 'OP + día' },
        { id: 'm2l3p-2',  dutch: 'Ik zie mijn familie op zaterdag.',   spanish: 'Veo a mi familia el sábado.',           context: 'OP + día' },
        { id: 'm2l3p-3',  dutch: 'Mijn moeder is jarig in juni.',      spanish: 'Mi madre cumple años en junio.',        context: 'IN + mes' },
        { id: 'm2l3p-4',  dutch: 'Ik ga op vakantie in augustus.',     spanish: 'Me voy de vacaciones en agosto.',       context: 'IN + mes' },
        { id: 'm2l3p-5',  dutch: 'Ik werk vandaag.',                   spanish: 'Trabajo hoy.',                          context: 'Tiempo' },
        { id: 'm2l3p-6',  dutch: 'Ik bezoek mijn oma morgen.',         spanish: 'Visito a mi abuela mañana.',            context: 'Tiempo' },
        { id: 'm2l3p-7',  dutch: 'Ik bezoek mijn oma overmorgen.',     spanish: 'Visito a mi abuela pasado mañana.',     context: 'Tiempo' },
        { id: 'm2l3p-8',  dutch: 'Wij zien onze vrienden dit weekend.', spanish: 'Vemos a nuestros amigos este finde.',  context: 'Tiempo' },
        { id: 'm2l3p-9',  dutch: 'Wij werken volgende week.',          spanish: 'Trabajamos la semana que viene.',       context: 'Tiempo' },
        { id: 'm2l3p-10', dutch: 'Ik heb een afspraak op dinsdag.',    spanish: 'Tengo una cita el martes.',             context: 'Citas' },
        { id: 'm2l3p-11', dutch: 'Mijn ouders gaan op vakantie in september.', spanish: 'Mis padres se van de vacaciones en septiembre.', context: 'Combinado' },
      ],
    },
    {
      // Se queda el mejor dato del texto anterior (el calendario de cumpleaños
      // en el baño, que es verdad y encanta) pero sin el final que le hablaba
      // al alumno: "Dus, een tip voor jou: koop een agenda… Zo klinkt een
      // echte Nederlander!" Los días y los momentos salen del tema.
      type: 'lezen',
      title: 'De Nederlandse agenda',
      textNl: `In Nederland staat bijna alles in de agenda: het werk, de sport, de familie en de vakantie.

Een afspraak maken
Spontaan bij iemand langsgaan is niet gewoon. Mensen bellen of appen eerst. Ook voor een kopje koffie maken ze een afspraak.

De week
Van maandag tot vrijdag werken de meeste mensen. Op zaterdag doen ze boodschappen en sporten ze. Op zondag zien veel mensen hun familie.

De verjaardagskalender
Veel Nederlanders hebben een verjaardagskalender. Daarop staan alle verjaardagen van de familie. Die kalender hangt vaak op het toilet. Zo vergeet niemand een verjaardag.

De vakantie
Nederlanders plannen hun vakantie vroeg. In januari boeken veel mensen al hun zomervakantie.`,
      textEs: `En Países Bajos casi todo está en la agenda: el trabajo, el deporte, la familia y las vacaciones.

Quedar con alguien
Presentarse en casa de alguien sin avisar no es lo normal. La gente llama o escribe antes. Incluso para un café quedan con antelación.

La semana
De lunes a viernes trabaja la mayoría. El sábado hacen la compra y hacen deporte. El domingo mucha gente ve a su familia.

El calendario de cumpleaños
Muchos neerlandeses tienen un calendario de cumpleaños. Ahí están todos los cumpleaños de la familia. Ese calendario suele estar colgado en el baño. Así nadie se olvida de un cumpleaños.

Las vacaciones
Los neerlandeses planifican pronto sus vacaciones. En enero mucha gente ya reserva las vacaciones de verano.`,
      exercises: [
        { id: 'm2l3lz-1', type: 'multiple_choice', prompt: '¿Qué hay que hacer antes de ir a casa de alguien?', options: ['Llamar o escribir antes', 'Nada, se va sin avisar', 'Llevar un regalo', 'Ir un domingo'], correctAnswer: 'Llamar o escribir antes', explanation: '"Mensen bellen of appen eerst."' },
        { id: 'm2l3lz-2', type: 'multiple_choice', prompt: '¿Qué días trabaja la mayoría?', options: ['Van maandag tot vrijdag', 'Van maandag tot zaterdag', 'Alleen doordeweeks in de middag', 'Elke dag'], correctAnswer: 'Van maandag tot vrijdag', explanation: '"Van maandag tot vrijdag werken de meeste mensen."' },
        { id: 'm2l3lz-3', type: 'multiple_choice', prompt: '¿Qué se hace el sábado?', options: ['La compra y deporte', 'Ver a la familia', 'Trabajar', 'Reservar las vacaciones'], correctAnswer: 'La compra y deporte', explanation: '"Op zaterdag doen ze boodschappen en sporten ze."' },
        { id: 'm2l3lz-4', type: 'multiple_choice', prompt: '¿Y el domingo?', options: ['Ver a la familia', 'La compra', 'Deporte', 'Trabajar'], correctAnswer: 'Ver a la familia', explanation: '"Op zondag zien veel mensen hun familie."' },
        { id: 'm2l3lz-5', type: 'multiple_choice', prompt: '¿Dónde suele estar colgado el calendario de cumpleaños?', options: ['En el baño', 'En la cocina', 'En el salón', 'En la puerta'], correctAnswer: 'En el baño', explanation: '"Die kalender hangt vaak op het toilet." Es verdad, y sorprende a todo el mundo.' },
        { id: 'm2l3lz-6', type: 'multiple_choice', prompt: '¿Para qué sirve ese calendario?', options: ['Para no olvidar ningún cumpleaños', 'Para apuntar el trabajo', 'Para las vacaciones', 'Para la compra'], correctAnswer: 'Para no olvidar ningún cumpleaños', explanation: '"Zo vergeet niemand een verjaardag."' },
        { id: 'm2l3lz-7', type: 'multiple_choice', prompt: '¿En qué mes reserva mucha gente las vacaciones de verano?', options: ['En enero', 'En junio', 'En julio', 'En agosto'], correctAnswer: 'En enero', explanation: '"In januari boeken veel mensen al hun zomervakantie."' },
        { id: 'm2l3lz-8', type: 'true_false', prompt: 'En Países Bajos es normal presentarse en casa de alguien sin avisar.', correctAnswer: 'falso', explanation: '"Spontaan bij iemand langsgaan is niet gewoon."' },
        { id: 'm2l3lz-9', type: 'fill_blank', prompt: '___ zaterdag doen mensen boodschappen. (preposición de día)', correctAnswer: 'Op', hint: 'los días van con esta' },
        { id: 'm2l3lz-10', type: 'fill_blank', prompt: '___ januari boeken veel mensen hun vakantie. (preposición de mes)', correctAnswer: 'In', hint: 'los meses van con esta' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm2d3',
        title: 'De agenda van Anna',
        context: 'David en Anna plannen hun week. Negende ontmoeting.',
        lines: [
          { id: 'm2d3-1',  speaker: 'David', dutch: 'Hoi Anna! Wanneer zien we elkaar volgende week?',                       spanish: '¡Hola Anna! ¿Cuándo nos vemos la semana que viene?' },
          { id: 'm2d3-2',  speaker: 'Anna',  dutch: 'Momentje, ik pak mijn agenda… Op maandag werk ik.',                     spanish: 'Un momento, cojo mi agenda… El lunes trabajo.' },
          { id: 'm2d3-3',  speaker: 'David', dutch: 'Dinsdag dan?',                                                          spanish: '¿El martes entonces?' },
          { id: 'm2d3-4',  speaker: 'Anna',  dutch: 'Nee, op dinsdag bezoek ik mijn oma. Zij is jarig!',                     spanish: 'No, el martes visito a mi abuela. ¡Cumple años!' },
          { id: 'm2d3-5',  speaker: 'David', dutch: 'Gefeliciteerd! Hoe oud wordt ze?',                                      spanish: '¡Felicidades! ¿Cuántos cumple?' },
          { id: 'm2d3-6',  speaker: 'Anna',  dutch: 'Tachtig! De hele familie komt. Mijn ouders, mijn broer, iedereen.',     spanish: '¡Ochenta! Viene toda la familia. Mis padres, mi hermano, todos.' },
          { id: 'm2d3-7',  speaker: 'David', dutch: 'Wat gezellig! En woensdag?',                                            spanish: '¡Qué bonito! ¿Y el miércoles?' },
          { id: 'm2d3-8',  speaker: 'Anna',  dutch: 'Woensdag kan! Ik zet het in mijn agenda: David, woensdag.',             spanish: '¡El miércoles puede ser! Lo apunto en mi agenda: David, miércoles.' },
          { id: 'm2d3-9',  speaker: 'David', dutch: 'Sta ik nu in jouw agenda? Wat officieel!',                              spanish: '¿Ya estoy en tu agenda? ¡Qué oficial!' },
          { id: 'm2d3-10', speaker: 'Anna',  dutch: 'Haha, zo werkt Nederland! Zonder afspraak geen koffie.',                spanish: '¡Jaja, así funciona Países Bajos! Sin cita no hay café.' },
          { id: 'm2d3-11', speaker: 'David', dutch: 'En in augustus? Ik ga op vakantie naar Argentinië.',                    spanish: '¿Y en agosto? Me voy de vacaciones a Argentina.' },
          { id: 'm2d3-12', speaker: 'Anna',  dutch: 'Leuk! Dan zie je je familie weer. Hoe lang?',                           spanish: '¡Qué bien! Verás a tu familia otra vez. ¿Cuánto tiempo?' },
          { id: 'm2d3-13', speaker: 'David', dutch: 'Drie weken. Mijn zus is jarig in augustus!',                            spanish: 'Tres semanas. ¡Mi hermana cumple años en agosto!' },
          { id: 'm2d3-14', speaker: 'Anna',  dutch: 'Perfect gepland. Tot woensdag, David!',                                 spanish: 'Perfectamente planeado. ¡Hasta el miércoles, David!' },
          { id: 'm2d3-15', speaker: 'David', dutch: 'Tot woensdag! Het staat in mijn agenda.',                               spanish: '¡Hasta el miércoles! Está en mi agenda.' },
        ],
      },
      exercises: [
        { id: 'm2d3q-1', type: 'multiple_choice', prompt: '¿Qué hace Anna el lunes?', options: ['Trabaja', 'Visita a su abuela', 'Ve a David', 'Se va de vacaciones'], correctAnswer: 'Trabaja', explanation: '"Op maandag werk ik".' },
        { id: 'm2d3q-2', type: 'multiple_choice', prompt: '¿Qué hace el martes?', options: ['Visita a su abuela', 'Trabaja', 'Va al médico', 'Nada'], correctAnswer: 'Visita a su abuela', explanation: '"op dinsdag bezoek ik mijn oma. Zij is jarig!"' },
        { id: 'm2d3q-3', type: 'multiple_choice', prompt: '¿Cuántos años cumple la abuela?', options: ['tachtig', 'zeventig', 'negentig', 'vijfenzeventig'], correctAnswer: 'tachtig', explanation: '"Tachtig!" = ochenta.' },
        { id: 'm2d3q-4', type: 'multiple_choice', prompt: '¿Qué día quedan David y Anna?', options: ['El miércoles', 'El lunes', 'El martes', 'El jueves'], correctAnswer: 'El miércoles', explanation: '"Woensdag kan!" y Anna lo apunta en su agenda.' },
        { id: 'm2d3q-5', type: 'multiple_choice', prompt: '¿Cuánto tiempo se va David a Argentina?', options: ['Tres semanas', 'Dos semanas', 'Un mes', 'Diez días'], correctAnswer: 'Tres semanas', explanation: '"Drie weken".' },
        { id: 'm2d3q-6', type: 'multiple_choice', prompt: '¿En qué mes se va?', options: ['En agosto', 'En julio', 'En septiembre', 'En junio'], correctAnswer: 'En agosto', explanation: '"En in augustus? Ik ga op vakantie naar Argentinië".' },
        { id: 'm2d3q-7', type: 'true_false', prompt: 'En los Países Bajos se puede tomar un café sin haber quedado antes.', correctAnswer: 'falso', explanation: 'Anna lo dice medio en broma pero es verdad: "Zonder afspraak geen koffie".' },
        { id: 'm2d3q-8', type: 'fill_blank', prompt: 'Zij is ___! (cumple años)', correctAnswer: 'jarig', hint: 'no existe en español con una sola palabra', explanation: 'Jarig zijn = cumplir años. "Ik ben jarig" = es mi cumpleaños.' },
      ],
    },
    {
      // Spreken de la lección del calendario.
      //
      // Aquí el dibujo NO sirve: donderdag y dinsdag son el mismo dibujo, y
      // los meses no se dibujan. Y da igual, porque la dificultad de esta
      // lección no es el significado, es que los días y los meses SUENAN
      // parecido. Así que se entrena eso: se oye uno y hay que distinguirlo de
      // los tres que más se le parecen. Las dos últimas sí llevan dibujo,
      // porque cumpleaños y vacaciones sí se dibujan.
      type: 'spreken',
      title: 'Welke dag hoor je?',
      intro: 'Los días y los meses en neerlandés se parecen mucho entre ellos. Escucha y elige el que oyes. Repite el audio todas las veces que necesites.',
      exercises: [
        { id: 'm2l3sp-1', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "dinsdag"', options: ['dinsdag', 'donderdag', 'woensdag', 'maandag'], correctAnswer: 'dinsdag', explanation: 'Dinsdag (martes) y donderdag (jueves) empiezan parecido. El truco: dinsdag es corto, donderdag tiene una sílaba más.' },
        { id: 'm2l3sp-2', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "donderdag"', options: ['donderdag', 'dinsdag', 'woensdag', 'vrijdag'], correctAnswer: 'donderdag', explanation: 'Donder es "trueno": el jueves es el día del trueno, como Thursday.' },
        { id: 'm2l3sp-3', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "woensdag"', options: ['woensdag', 'dinsdag', 'donderdag', 'vrijdag'], correctAnswer: 'woensdag', explanation: 'Se pronuncia más corto de lo que se escribe: suena casi "wunsdach".' },
        { id: 'm2l3sp-4', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "zaterdag"', options: ['zaterdag', 'zondag', 'vrijdag', 'maandag'], correctAnswer: 'zaterdag', explanation: 'Zaterdag (sábado) y zondag (domingo) empiezan igual. Zaterdag es el largo.' },
        { id: 'm2l3sp-5', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "zondag"', options: ['zondag', 'zaterdag', 'maandag', 'woensdag'], correctAnswer: 'zondag', explanation: 'Zon es "sol": el domingo es el día del sol, como Sunday.' },
        { id: 'm2l3sp-6', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "juni"', options: ['juni', 'juli', 'januari', 'mei'], correctAnswer: 'juni', explanation: 'Junio y julio son la pareja que más se confunde, en neerlandés también. Por eso al teléfono los neerlandeses dicen "juni" y "juli" muy despacio.' },
        { id: 'm2l3sp-7', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "juli"', options: ['juli', 'juni', 'januari', 'april'], correctAnswer: 'juli' },
        { id: 'm2l3sp-8', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "januari"', options: ['januari', 'februari', 'juni', 'juli'], correctAnswer: 'januari', explanation: 'Januari y februari acaban igual. Lo que cambia está al principio.' },
        { id: 'm2l3sp-9', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "maart"', options: ['maart', 'mei', 'maandag', 'april'], correctAnswer: 'maart', explanation: 'Ojo con maart (marzo) y maandag (lunes): empiezan igual y son cosas distintas.' },
        { id: 'm2l3sp-10', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "augustus"', options: ['augustus', 'april', 'oktober', 'februari'], correctAnswer: 'augustus' },
        { id: 'm2l3sp-11', type: 'listen_choose_image', prompt: 'jarig zijn (cumplir años)', promptNl: 'jarig zijn', options: ['jarig zijn', 'de vakantie', 'de kalender', 'de afspraak'], optionImages: ['🎂', '🏖️', '📅', '🤝'], correctAnswer: 'jarig zijn', explanation: 'En neerlandés no se "tiene" cumpleaños: se ES jarig. Ik ben jarig in mei.' },
        { id: 'm2l3sp-12', type: 'listen_choose_image', prompt: 'de vakantie (las vacaciones)', promptNl: 'de vakantie', options: ['de vakantie', 'jarig zijn', 'de kalender', 'de afspraak'], optionImages: ['🏖️', '🎂', '📅', '🤝'], correctAnswer: 'de vakantie' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l3e-1',  type: 'multiple_choice', prompt: '¿Qué palabra usas para decir en qué DÍA haces algo?', options: ['op', 'in', 'om', 'bij'], correctAnswer: 'op', explanation: 'Op + día: Ik werk op maandag.' },
        { id: 'm2l3e-2',  type: 'multiple_choice', prompt: '¿Y para el MES?', options: ['in', 'op', 'om', 'naar'], correctAnswer: 'in', explanation: 'In + mes: Mijn moeder is jarig in juni.' },
        { id: 'm2l3e-3',  type: 'multiple_choice', prompt: '¿Qué significa "overmorgen"?', options: ['Pasado mañana', 'Ayer', 'Esta mañana', 'Anteayer'], correctAnswer: 'Pasado mañana', explanation: 'morgen = mañana · overmorgen = pasado mañana.' },
        { id: 'm2l3e-4',  type: 'multiple_choice', prompt: '"Mijn moeder is jarig in juni" significa…', options: ['Mi madre cumple años en junio', 'Mi madre trabaja en junio', 'Mi madre viaja en junio', 'Mi madre nació en Junio (ciudad)'], correctAnswer: 'Mi madre cumple años en junio', explanation: 'Jarig zijn = cumplir años.' },
        { id: 'm2l3e-5',  type: 'multiple_choice', prompt: '¿Dónde conviene poner el tiempo en la frase?', options: ['Al final', 'Al principio siempre', 'Entre sujeto y verbo', 'No se pone'], correctAnswer: 'Al final', explanation: 'S + V + resto + tiempo: Ik bezoek mijn oma morgen.' },
        // ── Verdadero / Falso ──
        { id: 'm2l3e-6',  type: 'true_false', prompt: '"Gisteren" significa ayer.', correctAnswer: 'verdadero', explanation: 'vandaag (hoy) · morgen (mañana) · gisteren (ayer).' },
        { id: 'm2l3e-7',  type: 'true_false', prompt: 'Se dice "Ik werk in maandag".', correctAnswer: 'falso', explanation: 'Con los días va OP: Ik werk op maandag.' },
        { id: 'm2l3e-8',  type: 'true_false', prompt: '"De afspraak" es la cita o el compromiso.', correctAnswer: 'verdadero', explanation: 'Palabra clave en Países Bajos: sin afspraak no hay café.' },
        // ── Completar ──
        { id: 'm2l3e-9',  type: 'fill_blank', prompt: 'Ik zie mijn familie ___ zaterdag. (día)', correctAnswer: 'op', hint: '¿op o in? Es un día' },
        { id: 'm2l3e-10', type: 'fill_blank', prompt: 'Ik ga op vakantie ___ augustus. (mes)', correctAnswer: 'in', hint: '¿op o in? Es un mes' },
        { id: 'm2l3e-11', type: 'fill_blank', prompt: 'Wij ___ onze vrienden dit weekend. (ver)', correctAnswer: 'zien', hint: 'plural → infinitivo' },
        { id: 'm2l3e-12', type: 'fill_blank', prompt: 'Ik ___ mijn oma morgen. (visitar)', correctAnswer: 'bezoek', hint: 'bezoeken → con ik va la raíz' },
        // ── Ordenar frases ──
        { id: 'm2l3e-13', type: 'order_sentence', prompt: 'Ordena: "Visito a mi abuela mañana."', options: ['Ik', 'bezoek', 'mijn', 'oma', 'morgen'], correctAnswer: 'Ik bezoek mijn oma morgen', alsoAccept: ['Ik bezoek morgen mijn oma'] },
        { id: 'm2l3e-14', type: 'order_sentence', prompt: 'Ordena: "Trabajamos hoy."', options: ['Wij', 'werken', 'vandaag'], correctAnswer: 'Wij werken vandaag' },
        { id: 'm2l3e-15', type: 'order_sentence', prompt: 'Ordena: "Veo a mi familia este fin de semana."', options: ['Ik', 'zie', 'mijn', 'familie', 'dit', 'weekend'], correctAnswer: 'Ik zie mijn familie dit weekend', alsoAccept: ['Ik zie dit weekend mijn familie'] },
        // ── Sopa de letras ──
        { id: 'm2l3e-16', type: 'word_scramble', prompt: '¿Cómo se dice "ayer"?', correctAnswer: 'gisteren' },
        { id: 'm2l3e-17', type: 'word_scramble', prompt: '¿Cómo se dice "la cita"?', correctAnswer: 'afspraak', hint: 'de …' },
        // ── Letras que faltan ──
        { id: 'm2l3e-18', type: 'letter_dash', prompt: 'Completa: "pasado mañana"', correctAnswer: 'overmorgen', hint: 'El día después de mañana' },
        { id: 'm2l3e-19', type: 'letter_dash', prompt: 'Completa: "las vacaciones"', correctAnswer: 'vakantie', hint: 'de …' },
        // ── Unir parejas ──
        { id: 'm2l3e-20', type: 'match_pairs', prompt: 'Une cada palabra de tiempo con su traducción', correctAnswer: '', pairs: [
          { left: 'vandaag', right: 'hoy' },
          { left: 'morgen', right: 'mañana' },
          { left: 'gisteren', right: 'ayer' },
          { left: 'overmorgen', right: 'pasado mañana' },
          { left: 'dit weekend', right: 'este fin de semana' },
          { left: 'volgende week', right: 'la semana que viene' },
        ] },
        { id: 'm2l3e-21', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de afspraak', right: 'la cita' },
          { left: 'de kalender', right: 'el calendario' },
          { left: 'bezoeken', right: 'visitar' },
          { left: 'zien', right: 'ver' },
          { left: 'jarig zijn', right: 'cumplir años' },
          { left: 'de vakantie', right: 'las vacaciones' },
        ] },
        // ── Emoji ──
        { id: 'm2l3e-22', type: 'emoji_choice', prompt: '¿Qué emoji representa "jarig zijn"?', options: ['🎂', '📅', '🏖️', '🤝'], correctAnswer: '🎂', explanation: 'Cumplir años → la tarta.' },
        { id: 'm2l3e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "de vakantie"?', options: ['🏖️', '🗓️', '🚪', '👀'], correctAnswer: '🏖️', explanation: 'De vakantie = las vacaciones.' },
        // ── El intruso ──
        { id: 'm2l3e-24', type: 'odd_one_out', prompt: '¿Cuál NO es una palabra de tiempo?', options: ['vandaag', 'morgen', 'gisteren', 'oma'], correctAnswer: 'oma', explanation: 'De oma es la abuela: a ella la VISITAS mañana.' },
        { id: 'm2l3e-25', type: 'odd_one_out', prompt: '¿Con cuál usas IN (las otras van con OP)?', options: ['maandag', 'zaterdag', 'juni', 'zondag'], correctAnswer: 'juni', explanation: 'Juni es un mes → in juni. Los días van con op.' },
        // ── Escribir ──
        { id: 'm2l3e-26', type: 'write_answer', prompt: 'Escribe en neerlandés: "Trabajo hoy"', correctAnswer: 'Ik werk vandaag', hint: 'S + V + tiempo' },
        { id: 'm2l3e-27', type: 'write_answer', prompt: 'Escribe la palabra para "cumplir años" (2 palabras)', correctAnswer: 'jarig zijn', hint: '… zijn' },
        // ── Escuchar ──
        { id: 'm2l3e-28', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Ik bezoek mijn oma morgen"', options: ['Ik bezoek mijn oma morgen', 'Ik bezoek mijn oma overmorgen', 'Ik bezoek mijn opa morgen', 'Ik zie mijn oma morgen'], correctAnswer: 'Ik bezoek mijn oma morgen' },
        { id: 'm2l3e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "overmorgen"', options: ['overmorgen', 'morgen', 'gisteren', 'vandaag'], correctAnswer: 'overmorgen' },
        { id: 'm2l3e-30', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij werken volgende week"', options: ['Trabajamos', 'la', 'semana', 'que', 'viene', 'pasada'], correctAnswer: 'Trabajamos la semana que viene' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm2l3e-34', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik bezoek mijn oma morgen"', options: ['Visito', 'a', 'mi', 'abuela', 'mañana', 'abuelo', 'ayer', 'Veo'], correctAnswer: 'Visito a mi abuela mañana' },
        { id: 'm2l3e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn moeder is jarig in juni"', options: ['Mi', 'madre', 'cumple', 'años', 'en', 'junio', 'padre', 'julio', 'trabaja'], correctAnswer: 'Mi madre cumple años en junio' },
        { id: 'm2l3e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik heb een afspraak op dinsdag"', options: ['Tengo', 'una', 'cita', 'el', 'martes', 'jueves', 'reunión', 'hago'], correctAnswer: 'Tengo una cita el martes' },
        { id: 'm2l3e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik ga op vakantie in augustus"', options: ['Me', 'voy', 'de', 'vacaciones', 'en', 'agosto', 'septiembre', 'trabajo', 'viaje'], correctAnswer: 'Me voy de vacaciones en agosto' },
        // ── Del pack de ejercicios del profe (parte 3: días, momentos y tiempo en la frase) ──
        { id: 'm2l3e-38', type: 'match_pairs', prompt: 'Une cada palabra de tiempo con su traducción', correctAnswer: '', pairs: [
          { left: 'gisteren', right: 'ayer' },
          { left: 'vandaag', right: 'hoy' },
          { left: 'morgen', right: 'mañana' },
          { left: 'volgende week', right: 'la semana que viene' },
          { left: '’s ochtends', right: 'por la mañana' },
          { left: '’s middags', right: 'por la tarde' },
        ] },
        { id: 'm2l3e-39', type: 'fill_blank', prompt: 'Ik ___ (bezoeken) mijn oma morgen.', correctAnswer: 'bezoek', hint: 'con ik, la raíz sola' },
        { id: 'm2l3e-40', type: 'fill_blank', prompt: 'Wij ___ (zien) onze familie dit weekend.', correctAnswer: 'zien', hint: 'wij → verbo entero' },
        { id: 'm2l3e-41', type: 'order_sentence', prompt: 'Ordena: "Visito a mi abuela mañana"', options: ['Ik', 'bezoek', 'mijn oma', 'morgen'], correctAnswer: 'Ik bezoek mijn oma morgen', alsoAccept: ['Ik bezoek morgen mijn oma'] },
        { id: 'm2l3e-42', type: 'order_sentence', prompt: 'Ordena: "Mi madre trabaja mañana"', options: ['Mijn moeder', 'werkt', 'morgen'], correctAnswer: 'Mijn moeder werkt morgen' },
        { id: 'm2l3e-43', type: 'multiple_choice', prompt: 'Corrige: "Ik morgen bezoek mijn oma"', options: ['Ik bezoek mijn oma morgen', 'Ik morgen bezoek mijn oma', 'Morgen ik bezoek mijn oma', 'Bezoek ik morgen oma'], correctAnswer: 'Ik bezoek mijn oma morgen', explanation: 'El verbo va en el lugar dos. El tiempo, al final (o al principio, pero entonces el verbo sigue segundo: "Morgen bezoek ik mijn oma").' },
        { id: 'm2l3e-44', type: 'multiple_choice', prompt: '¿Cuál es correcta?', options: ['Wij zien onze familie in augustus', 'Wij zien onze familie op augustus', 'Wij zien onze familie om augustus', 'Wij ziet onze familie in augustus'], correctAnswer: 'Wij zien onze familie in augustus', explanation: 'Los meses van con "in", y wij → zien.' },
        { id: 'm2l3e-45', type: 'true_false', prompt: '"Ik werk met mijn vriendin in woensdag" está bien.', correctAnswer: 'falso', explanation: 'Los días van con "op": op woensdag.' },
        { id: 'm2l3e-46', type: 'true_false', prompt: '"Mijn moeder werkt morgen" está bien.', correctAnswer: 'verdadero', explanation: 'Sujeto, verbo, tiempo. Perfecta.' },
        { id: 'm2l3e-47', type: 'multiple_choice', prompt: 'Corrige: "Wij ziet onze familie dit weekend"', options: ['Wij zien onze familie dit weekend', 'Wij ziet onze familie dit weekend', 'Wij zie onze familie dit weekend', 'Wij zient onze familie dit weekend'], correctAnswer: 'Wij zien onze familie dit weekend', explanation: 'Wij → zien (plural, verbo entero).' },
      ],
    },
    { type: 'review' },
  ],
};
const m2_les4: Lesson = {
  id: 'm2-les-4-lidwoorden',
  moduleId: 'familie-vrienden',
  title: 'Les 4 — Grammatica | Lidwoorden & bezit',
  subtitle: 'Los artículos de/het/een y todos los posesivos',
  order: 4,
  learningObjective: 'Usar de/het/een y los posesivos (mijn, jouw, zijn, haar, ons/onze…) en frases correctas',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Lidwoorden & bezit',
      intro: 'Hoy dominas dos piezas pequeñas pero potentes: los artículos (de, het, een) y los posesivos (mi, tu, su…). Con ellas hablas de tu familia y de quién es cada cosa.',
      objectives: [
        'Usar de / het / een',
        'Usar todos los posesivos',
        'Elegir bien entre ons y onze',
      ],
      sections: [
        {
          heading: '🏷️ Los artículos: de, het, een',
          body: '**de / het** = el/la · **een** = un/una. ¿Cuándo de y cuándo het? **No hay regla clara → memoriza cada palabra CON su artículo**, en bloques: *de vader, de moeder, de familie · het kind, het gezin · een vriend, een vriendin*.',
        },
        {
          heading: '🔑 Los posesivos',
          items: [
            { nl: 'mijn', es: 'mi' },
            { nl: 'jouw', es: 'tu' },
            { nl: 'zijn', es: 'su (de él)' },
            { nl: 'haar', es: 'su (de ella)' },
            { nl: 'uw', es: 'su (formal, de usted)' },
            { nl: 'ons / onze', es: 'nuestro/a' },
            { nl: 'jullie', es: 'vuestro/a' },
            { nl: 'hun', es: 'su (de ellos)' },
          ],
        },
        {
          heading: '⚖️ ¿Ons u onze?',
          body: '**Nuestro/a/os/as** es el único posesivo que en neerlandés tiene dos formas: **ons** y **onze**. Se usa **ons** cuando la palabra lleva *het*: *ons huis*, *ons gezin*. Se usa **onze** cuando la palabra lleva *de*: *onze moeder*, *onze auto*. Y como en plural todo lleva *de*, en plural es siempre **onze**: *onze families*, *onze landen*, *onze vrienden*.',
        },
        {
          heading: '👫 Zijn vs. haar · el error español',
          body: 'En español "su" vale para todo. En neerlandés depende del DUEÑO: **zijn** = de él · **haar** = de ella. *Zijn moeder* = la madre de él · *Haar moeder* = la madre de ella.',
        },
        {
          heading: '🚂 En la frase',
          body: 'El artículo o el posesivo va SIEMPRE delante de su sustantivo, dentro del tren S+V+R: *Mijn vader werkt in Nederland* · *Onze ouders wonen in Spanje* · *Jullie vrienden reizen in de zomer*.',
        },
      ],
      tip: 'Aprende cada palabra nueva CON su artículo (de moeder, het kind): te regala el ons/onze gratis: het huis → ONS huis · de moeder → ONZE moeder · plural → siempre ONZE.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l4v-jouw',   dutch: 'jouw',      spanish: 'tu',                        article: null,  emoji: '👉', color: '#0b7a4d', exampleNl: 'Jouw broer werkt in het weekend.',  exampleEs: 'Tu hermano trabaja el fin de semana.', category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-zijn',   dutch: 'zijn',      spanish: 'su (de él)',                article: null,  emoji: '👨', color: '#1a7a40', exampleNl: 'Dit zijn zijn vrienden.',           exampleEs: 'Estos son sus amigos (de él).',        category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-haar',   dutch: 'haar',      spanish: 'su (de ella)',              article: null,  emoji: '👩', color: '#0d6e33', exampleNl: 'Dit is haar zus.',                  exampleEs: 'Esta es su hermana (de ella).',        category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-uw',     dutch: 'uw',        spanish: 'su (formal, de usted)',     article: null,  emoji: '🎩', color: '#2e7d52', exampleNl: 'Is dit uw opa?',                    exampleEs: '¿Es este su abuelo (de usted)?',       category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-ons',    dutch: 'ons',       spanish: 'nuestro (con palabras het)', article: null, emoji: '🏠', color: '#0b7a4d', exampleNl: 'Dit is ons huis.',                  exampleEs: 'Esta es nuestra casa.',                category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-onze',   dutch: 'onze',      spanish: 'nuestro (con palabras de y plural)', article: null, emoji: '👥', color: '#1a7a40', exampleNl: 'Dit zijn onze ouders.',    exampleEs: 'Estos son nuestros padres.',           category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-hun',    dutch: 'hun',       spanish: 'su (de ellos)',             article: null,  emoji: '👪', color: '#0d6e33', exampleNl: 'Hun vader is arts.',                exampleEs: 'Su padre (de ellos) es médico.',       category: 'bezit', difficulty: 'A0' },
        { id: 'm2l4v-een',    dutch: 'een',       spanish: 'un / una',                  article: null,  emoji: '1️⃣', color: '#2e7d52', exampleNl: 'Ik heb een vriendin.',              exampleEs: 'Tengo una novia.',                     category: 'lidwoorden', difficulty: 'A0' },
        { id: 'm2l4v-hebben', dutch: 'hebben',    spanish: 'tener',                     article: null,  emoji: '🤲', color: '#0b7a4d', exampleNl: 'Ik heb een vriend.',                exampleEs: 'Tengo un novio.',                      category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l4v-reizen', dutch: 'reizen',    spanish: 'viajar',                    article: null,  emoji: '✈️', color: '#1a7a40', exampleNl: 'Jullie vrienden reizen in de zomer.', exampleEs: 'Vuestros amigos viajan en verano.',  category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l4v-zomer',  dutch: 'de zomer',  spanish: 'el verano',                 article: 'de',  emoji: '☀️', color: '#0d6e33', exampleNl: 'Mijn moeder werkt in de zomer.',    exampleEs: 'Mi madre trabaja en verano.',          category: 'tijd', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l4p-1',  dutch: 'Ik heb een vriend.',              spanish: 'Tengo un novio.',                       context: 'Artículo een' },
        { id: 'm2l4p-2',  dutch: 'De familie woont in Nederland.',  spanish: 'La familia vive en Países Bajos.',      context: 'Artículo de' },
        { id: 'm2l4p-3',  dutch: 'Het kind is vijf jaar.',          spanish: 'El niño tiene cinco años.',             context: 'Artículo het' },
        { id: 'm2l4p-4',  dutch: 'Dit is jouw broer.',              spanish: 'Este es tu hermano.',                   context: 'Posesivos' },
        { id: 'm2l4p-5',  dutch: 'Dit zijn zijn vrienden.',         spanish: 'Estos son sus amigos (de él).',         context: 'Posesivos' },
        { id: 'm2l4p-6',  dutch: 'Dit is haar zus.',                spanish: 'Esta es su hermana (de ella).',         context: 'Posesivos' },
        { id: 'm2l4p-7',  dutch: 'Dit zijn onze ouders.',           spanish: 'Estos son nuestros padres.',            context: 'Posesivos' },
        { id: 'm2l4p-8',  dutch: 'Dit is ons huis.',                spanish: 'Esta es nuestra casa.',                 context: 'Ons/onze' },
        { id: 'm2l4p-9',  dutch: 'Onze familie woont in Spanje.',   spanish: 'Nuestra familia vive en España.',       context: 'Ons/onze' },
        { id: 'm2l4p-10', dutch: 'Hun vader is arts.',              spanish: 'Su padre (de ellos) es médico.',        context: 'Posesivos' },
        { id: 'm2l4p-11', dutch: 'Jouw broer werkt in het weekend.', spanish: 'Tu hermano trabaja el fin de semana.', context: 'En la frase' },
        { id: 'm2l4p-12', dutch: 'Jullie vrienden reizen in de zomer.', spanish: 'Vuestros amigos viajan en verano.', context: 'En la frase' },
      ],
    },
    {
      // El anterior contaba la historia de dos casas y luego se paraba a
      // explicar por qué es "ons huis" pero "onze kat", y acababa con "Nu ken
      // jij ze allemaal!". Ahora es un texto sobre cómo se vive en Países
      // Bajos: las palabras de "de" y de "het" están por todas partes porque
      // una casa tiene habitaciones, no porque alguien las liste.
      type: 'lezen',
      title: 'Het Nederlandse huis',
      textNl: `Bijna elk huis in Nederland heeft grote ramen.

Het huis
Een Nederlands huis is vaak smal en hoog. De keuken is beneden en de slaapkamers zijn boven. De trap is smal en steil.

De gordijnen
In Nederland zijn de gordijnen vaak open. Mensen op straat zien de woonkamer, de bank en de lamp van de buren. In veel andere landen is dat anders.

Huren of kopen
Veel mensen huren hun huis. Andere mensen kopen een huis. Een huis kopen is duur: in Amsterdam kost een huis gemiddeld meer dan vijfhonderdduizend euro.

De tuin
De tuin is meestal klein, maar hij is belangrijk. Op zaterdag werkt half Nederland in de tuin. Wie geen tuin heeft, zet bloemen op het balkon.`,
      textEs: `Casi todas las casas de Países Bajos tienen ventanas grandes.

La casa
Una casa neerlandesa suele ser estrecha y alta. La cocina está abajo y los dormitorios arriba. La escalera es estrecha y empinada.

Las cortinas
En Países Bajos las cortinas suelen estar abiertas. La gente de la calle ve el salón, el sofá y la lámpara de los vecinos. En muchos otros países eso es distinto.

Alquilar o comprar
Mucha gente alquila su casa. Otros compran una casa. Comprar una casa es caro: en Ámsterdam una casa cuesta de media más de quinientos mil euros.

El jardín
El jardín suele ser pequeño, pero es importante. El sábado media Países Bajos trabaja en el jardín. Quien no tiene jardín, pone flores en el balcón.`,
      exercises: [
        { id: 'm2l4lz-1', type: 'multiple_choice', prompt: '¿Cómo es una casa neerlandesa típica?', options: ['Estrecha y alta', 'Ancha y baja', 'Grande y cuadrada', 'Siempre nueva'], correctAnswer: 'Estrecha y alta', explanation: '"Een Nederlands huis is vaak smal en hoog."' },
        { id: 'm2l4lz-2', type: 'multiple_choice', prompt: '¿Dónde está la cocina?', options: ['Abajo', 'Arriba', 'En el jardín', 'No lo dice'], correctAnswer: 'Abajo', explanation: '"De keuken is beneden en de slaapkamers zijn boven."' },
        { id: 'm2l4lz-3', type: 'multiple_choice', prompt: '¿Qué se ve desde la calle en muchas casas?', options: ['El salón, el sofá y la lámpara', 'La cocina', 'El jardín', 'Nada, las cortinas están cerradas'], correctAnswer: 'El salón, el sofá y la lámpara', explanation: 'Las cortinas suelen estar abiertas: "de gordijnen zijn vaak open".' },
        { id: 'm2l4lz-4', type: 'multiple_choice', prompt: '¿Cuánto cuesta de media una casa en Ámsterdam?', options: ['Más de quinientos mil euros', 'Unos cien mil euros', 'Unos cincuenta mil euros', 'No lo dice'], correctAnswer: 'Más de quinientos mil euros', explanation: '"gemiddeld meer dan vijfhonderdduizend euro".' },
        { id: 'm2l4lz-5', type: 'multiple_choice', prompt: '¿Qué día trabaja media Países Bajos en el jardín?', options: ['El sábado', 'El domingo', 'El viernes', 'Todos los días'], correctAnswer: 'El sábado', explanation: '"Op zaterdag werkt half Nederland in de tuin."' },
        { id: 'm2l4lz-6', type: 'multiple_choice', prompt: '¿Qué hace quien no tiene jardín?', options: ['Pone flores en el balcón', 'Va al parque', 'Alquila un jardín', 'Nada'], correctAnswer: 'Pone flores en el balcón', explanation: '"Wie geen tuin heeft, zet bloemen op het balkon."' },
        { id: 'm2l4lz-7', type: 'fill_blank', prompt: '___ keuken is beneden. (de / het)', correctAnswer: 'De', hint: 'de keuken' },
        { id: 'm2l4lz-8', type: 'fill_blank', prompt: '___ huis is smal en hoog. (de / het)', correctAnswer: 'Het', hint: 'het huis' },
        { id: 'm2l4lz-9', type: 'fill_blank', prompt: '___ balkon staat vol bloemen. (de / het)', correctAnswer: 'Het', hint: 'het balkon' },
        { id: 'm2l4lz-10', type: 'true_false', prompt: 'Todo el mundo compra su casa en Países Bajos.', correctAnswer: 'falso', explanation: '"Veel mensen huren hun huis."' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm2d4',
        title: 'Bij de ouders van Anna',
        context: 'David gaat mee naar het huis van de ouders van Anna. Tiende ontmoeting.',
        lines: [
          { id: 'm2d4-1',  speaker: 'David', dutch: 'Wauw, wat een mooi huis!',                                             spanish: '¡Guau, qué casa tan bonita!' },
          { id: 'm2d4-2',  speaker: 'Anna',  dutch: 'Dank je! Dit is ons huis: nou ja, het huis van mijn ouders.',         spanish: '¡Gracias! Esta es nuestra casa: bueno, la casa de mis padres.' },
          { id: 'm2d4-3',  speaker: 'David', dutch: 'Wat een licht hier! Zijn die ramen altijd zo groot?',                          spanish: '¡Qué luz hay aquí! ¿Las ventanas son siempre así de grandes?' },
          { id: 'm2d4-4',  speaker: 'Anna',  dutch: 'In oude huizen wel. Kom, dit is mijn moeder. Mama, dit is David.',              spanish: 'En las casas antiguas sí. Ven, esta es mi madre. Mamá, este es David.' },
          { id: 'm2d4-5',  speaker: 'David', dutch: 'Aangenaam, mevrouw! Uw huis is prachtig.',                              spanish: '¡Encantado, señora! Su casa (de usted) es preciosa.' },
          { id: 'm2d4-6',  speaker: 'Anna',  dutch: 'Kijk, mijn moeder lacht al. Je bent binnen.',              spanish: 'Mira, mi madre ya se ríe. Ya estás dentro.' },
          { id: 'm2d4-7',  speaker: 'David', dutch: 'En wie is dat op de foto? Haar vader?',                                 spanish: '¿Y quién es ese de la foto? ¿Su padre (de ella)?' },
          { id: 'm2d4-8',  speaker: 'Anna',  dutch: 'Ja, dat is haar vader: mijn opa dus. En dat is zijn hond, Max.',      spanish: 'Sí, es su padre, o sea, mi abuelo. Y ese es su perro (de él), Max.' },
          { id: 'm2d4-9',  speaker: 'David', dutch: 'Wat een grote hond. Slaapt hij ook binnen?',                     spanish: 'Qué perro tan grande. ¿Duerme también dentro?' },
          { id: 'm2d4-10', speaker: 'Anna',  dutch: 'Vroeger wel, nu niet meer. Kijk, dit zijn onze kamers, van mijn broer en mij.',          spanish: 'Antes sí, ahora ya no. Mira, estas son nuestras habitaciones, de mi hermano y mías.' },
          { id: 'm2d4-11', speaker: 'David', dutch: 'Twee kamers naast elkaar. Zingt hij nog steeds onder de douche?',                                spanish: 'Dos habitaciones al lado. ¿Sigue cantando en la ducha?' },
          { id: 'm2d4-12', speaker: 'Anna',  dutch: 'Elke ochtend! Blijf je eten? Mijn ouders koken vanavond.',            spanish: '¡Cada mañana! ¿Te quedas a cenar? Mis padres cocinan esta noche.' },
          { id: 'm2d4-13', speaker: 'David', dutch: 'Heel graag! Hun eten ruikt nu al lekker.',                              spanish: '¡Encantado! Su comida (de ellos) ya huele bien.' },
          { id: 'm2d4-14', speaker: 'Anna',  dutch: 'Dat is de kip van mijn vader. Kom, we gaan naar de keuken.',                     spanish: 'Es el pollo de mi padre. Ven, vamos a la cocina.' },
        ],
      },
      exercises: [
        { id: 'm2d4q-1', type: 'multiple_choice', prompt: '¿Por qué se dice "ons huis" y no "onze huis"?', options: ['Porque huis es palabra de het', 'Porque es plural', 'Porque es formal', 'Porque empieza por h'], correctAnswer: 'Porque huis es palabra de het', explanation: 'Ons va con het-woorden en singular; onze con de-woorden y con todos los plurales.' },
        { id: 'm2d4q-2', type: 'multiple_choice', prompt: '¿Cómo se dirige David a la madre de Anna?', options: ['De usted, con uw', 'De tú, con jouw', 'Por su nombre', 'No le habla'], correctAnswer: 'De usted, con uw', explanation: '"Uw huis is prachtig". Anna se ríe de lo educado que es.' },
        { id: 'm2d4q-3', type: 'multiple_choice', prompt: '¿Quién es el hombre de la foto?', options: ['El abuelo de Anna', 'El padre de David', 'Un vecino', 'El hermano de Anna'], correctAnswer: 'El abuelo de Anna', explanation: '"dat is haar vader: mijn opa dus".' },
        { id: 'm2d4q-4', type: 'multiple_choice', prompt: '¿Cómo se llama el perro?', options: ['Max', 'Rex', 'Bram', 'Loes'], correctAnswer: 'Max', explanation: '"dat is zijn hond, Max".' },
        { id: 'm2d4q-5', type: 'multiple_choice', prompt: '¿Qué hace David al final?', options: ['Se queda a cenar', 'Se va a casa', 'Llama a su familia', 'Saca al perro'], correctAnswer: 'Se queda a cenar', explanation: '"Blijf je eten?": "Heel graag!"' },
        { id: 'm2d4q-6', type: 'fill_blank', prompt: 'Dit zijn ___ kamers. (nuestras)', correctAnswer: 'onze', hint: 'es plural', explanation: 'En plural siempre onze, nunca ons.' },
        { id: 'm2d4q-7', type: 'multiple_choice', prompt: '¿Qué significa "hun eten"?', options: ['Su comida, de ellos', 'Su comida, de él', 'Nuestra comida', 'Vuestra comida'], correctAnswer: 'Su comida, de ellos', explanation: 'Hun = de ellos. Zijn = de él, haar = de ella.' },
        { id: 'm2d4q-8', type: 'multiple_choice', prompt: 'En "zijn hond, haar vader", ¿de quién es cada cosa?', options: ['El perro es de él y el padre de ella', 'Los dos son de ella', 'Los dos son de él', 'El perro es de ella y el padre de él'], correctAnswer: 'El perro es de él y el padre de ella', explanation: 'En neerlandés el posesivo cambia según QUIÉN posee, no según lo poseído. Al revés que en español.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l4e-1',  type: 'multiple_choice', prompt: '¿Cuál es la regla para saber si una palabra va con "de" o "het"?', options: ['No hay regla clara: se memoriza con cada palabra', 'Femenino = de, masculino = het', 'Las cortas van con het', 'Todas van con de'], correctAnswer: 'No hay regla clara: se memoriza con cada palabra', explanation: 'Por eso: aprende cada palabra CON su artículo, en bloques.' },
        { id: 'm2l4e-2',  type: 'multiple_choice', prompt: '"Su madre", hablando de ELLA, es…', options: ['haar moeder', 'zijn moeder', 'hun moeder', 'uw moeder'], correctAnswer: 'haar moeder', explanation: 'zijn = de él · haar = de ella · hun = de ellos · uw = de usted.' },
        { id: 'm2l4e-3',  type: 'multiple_choice', prompt: '¿"Ons" o "onze"? Nuestra casa (het huis):', options: ['ons huis', 'onze huis', 'onzen huis', 'ons huize'], correctAnswer: 'ons huis', explanation: 'Palabras de "het" → ons.' },
        { id: 'm2l4e-4',  type: 'multiple_choice', prompt: '¿"Ons" o "onze"? Nuestros padres (plural):', options: ['onze ouders', 'ons ouders', 'onzen ouders', 'ons oudere'], correctAnswer: 'onze ouders', explanation: 'El plural siempre lleva "de" → siempre onze.' },
        { id: 'm2l4e-5',  type: 'multiple_choice', prompt: '"Tengo un hermano" es…', options: ['Ik heb een broer.', 'Ik heb de broer.', 'Ik heb het broer.', 'Ik heb broer.'], correctAnswer: 'Ik heb een broer.', explanation: 'Algo no concreto → artículo indefinido een.' },
        // ── Verdadero / Falso ──
        { id: 'm2l4e-6',  type: 'true_false', prompt: '"Zijn" y "haar" significan los dos "su": la diferencia es de quién es.', correctAnswer: 'verdadero', explanation: 'zijn = de él · haar = de ella. El dueño decide.' },
        { id: 'm2l4e-7',  type: 'true_false', prompt: 'Con el plural puedes elegir entre ons y onze.', correctAnswer: 'falso', explanation: 'Plural → SIEMPRE onze (el plural siempre lleva "de").' },
        { id: 'm2l4e-8',  type: 'true_false', prompt: '"Uw" es el posesivo formal (de usted).', correctAnswer: 'verdadero', explanation: 'Uw opa = su abuelo (de usted). Como "u" pero posesivo.' },
        // ── Completar ──
        { id: 'm2l4e-9',  type: 'fill_blank', prompt: 'Dit is ___ zus. (de ella)', correctAnswer: 'haar', hint: '¿De él o de ella? Es de ella' },
        { id: 'm2l4e-10', type: 'fill_blank', prompt: 'Dit zijn ___ vrienden. (de él)', correctAnswer: 'zijn', hint: '¿De él o de ella? Es de él' },
        { id: 'm2l4e-11', type: 'fill_blank', prompt: 'Dit is ___ gezin. (nuestro, het gezin)', correctAnswer: 'ons', hint: '¿gezin es de-woord o het-woord?' },
        { id: 'm2l4e-12', type: 'fill_blank', prompt: '___ vader is arts. (de ellos)', correctAnswer: 'Hun', hint: 'su, hablando de varias personas' },
        { id: 'm2l4e-13', type: 'fill_blank', prompt: 'Ik heb ___ vriendin. (una)', correctAnswer: 'een', hint: 'El artículo indefinido' },
        // ── Ordenar frases ──
        { id: 'm2l4e-14', type: 'order_sentence', prompt: 'Ordena: "Mi padre trabaja en Países Bajos."', options: ['Mijn', 'vader', 'werkt', 'in', 'Nederland'], correctAnswer: 'Mijn vader werkt in Nederland' },
        { id: 'm2l4e-15', type: 'order_sentence', prompt: 'Ordena: "Nuestros padres viven en España."', options: ['Onze', 'ouders', 'wonen', 'in', 'Spanje'], correctAnswer: 'Onze ouders wonen in Spanje' },
        { id: 'm2l4e-16', type: 'order_sentence', prompt: 'Ordena: "Vuestros amigos viajan en verano."', options: ['Jullie', 'vrienden', 'reizen', 'in', 'de', 'zomer'], correctAnswer: 'Jullie vrienden reizen in de zomer' },
        // ── Sopa de letras ──
        { id: 'm2l4e-17', type: 'word_scramble', prompt: '¿Cómo se dice "tener"?', correctAnswer: 'hebben' },
        { id: 'm2l4e-18', type: 'word_scramble', prompt: '¿Cómo se dice "viajar"?', correctAnswer: 'reizen' },
        // ── Letras que faltan ──
        { id: 'm2l4e-19', type: 'letter_dash', prompt: 'Completa: "el verano"', correctAnswer: 'zomer', hint: 'de …' },
        { id: 'm2l4e-20', type: 'letter_dash', prompt: 'Completa: "nuestro (con palabras de y plural)"', correctAnswer: 'onze', hint: '… ouders' },
        // ── Unir parejas ──
        { id: 'm2l4e-21', type: 'match_pairs', prompt: 'Une cada posesivo con su significado', correctAnswer: '', pairs: [
          { left: 'jouw', right: 'tu' },
          { left: 'zijn', right: 'su (de él)' },
          { left: 'haar', right: 'su (de ella)' },
          { left: 'uw', right: 'su (de usted)' },
          { left: 'hun', right: 'su (de ellos)' },
          { left: 'jullie', right: 'vuestro' },
        ] },
        { id: 'm2l4e-22', type: 'match_pairs', prompt: 'Une cada palabra con su artículo (¡memoriza en bloques!)', correctAnswer: '', pairs: [
          { left: 'vader', right: 'de vader' },
          { left: 'kind', right: 'het kind' },
          { left: 'gezin', right: 'het gezin' },
          { left: 'familie', right: 'de familie' },
          { left: 'moeder', right: 'de moeder' },
        ] },
        // ── Emoji ──
        { id: 'm2l4e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "reizen"?', options: ['✈️', '☀️', '🤲', '🏠'], correctAnswer: '✈️', explanation: '"Reizen" = viajar.' },
        { id: 'm2l4e-24', type: 'emoji_choice', prompt: '¿Qué emoji representa "de zomer"?', options: ['☀️', '❄️', '🍂', '🌧️'], correctAnswer: '☀️', explanation: '"De zomer" = el verano.' },
        // ── El intruso ──
        { id: 'm2l4e-25', type: 'odd_one_out', prompt: '¿Cuál NO es un posesivo?', options: ['mijn', 'jouw', 'haar', 'een'], correctAnswer: 'een', explanation: '"Een" es el artículo un/una; los otros son posesivos.' },
        { id: 'm2l4e-26', type: 'odd_one_out', prompt: '¿Con cuál usas ONS? (con las otras, onze)', options: ['moeder', 'ouders', 'huis', 'familie'], correctAnswer: 'huis', explanation: 'Het huis → ons huis. Moeder, ouders y familie van con onze.' },
        // ── Escribir ──
        { id: 'm2l4e-27', type: 'write_answer', prompt: 'Escribe en neerlandés: "Tengo un novio"', correctAnswer: 'Ik heb een vriend', hint: 'hebben → con ik va la raíz' },
        { id: 'm2l4e-28', type: 'write_answer', prompt: '"Su hermana", hablando de ella: escribe el posesivo', correctAnswer: 'haar', hint: 'El dueño es una mujer' },
        // ── Escuchar ──
        { id: 'm2l4e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Dit is ons huis"', options: ['Dit is ons huis', 'Dit is onze huis', 'Dit is haar huis', 'Dit zijn onze huizen'], correctAnswer: 'Dit is ons huis' },
        { id: 'm2l4e-30', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "haar familie"', options: ['haar familie', 'hun familie', 'jouw familie', 'zijn familie'], correctAnswer: 'haar familie' },
        { id: 'm2l4e-31', type: 'listen_translate', prompt: 'Escucha y traduce: "Hun vader is arts"', options: ['Su', 'padre', 'es', 'médico', 'madre', 'Mi'], correctAnswer: 'Su padre es médico' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm2l4e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Dit is ons huis"', options: ['Esta', 'es', 'nuestra', 'casa', 'nuestro', 'coche', 'Este'], correctAnswer: 'Esta es nuestra casa' },
        { id: 'm2l4e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Onze familie woont in Spanje"', options: ['Nuestra', 'familia', 'vive', 'en', 'España', 'Nuestro', 'trabaja', 'Bélgica'], correctAnswer: 'Nuestra familia vive en España' },
        { id: 'm2l4e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Jouw broer werkt in het weekend"', options: ['Tu', 'hermano', 'trabaja', 'el', 'fin', 'de', 'semana', 'hermana', 'estudia', 'lunes'], correctAnswer: 'Tu hermano trabaja el fin de semana' },
        { id: 'm2l4e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Het kind is vijf jaar"', options: ['El', 'niño', 'tiene', 'cinco', 'años', 'seis', 'es', 'La'], correctAnswer: 'El niño tiene cinco años' },
        // ── Del pack de ejercicios del profe (parte 4: de/het, posesivos, ons/onze) ──
        { id: 'm2l4e-39', type: 'match_pairs', prompt: 'Une cada posesivo con su traducción', correctAnswer: '', pairs: [
          { left: 'jouw', right: 'tu' },
          { left: 'zijn', right: 'su (de él)' },
          { left: 'haar', right: 'su (de ella)' },
          { left: 'uw', right: 'su (de usted)' },
          { left: 'jullie', right: 'vuestro' },
          { left: 'hun', right: 'su (de ellos)' },
        ] },
        { id: 'm2l4e-40', type: 'fill_blank', prompt: '___ tante (de / het)', correctAnswer: 'de', hint: 'personas casi siempre "de"' },
        { id: 'm2l4e-41', type: 'fill_blank', prompt: '___ gezin (de / het)', correctAnswer: 'het', hint: 'excepción: het gezin' },
        { id: 'm2l4e-42', type: 'fill_blank', prompt: '___ neef (de / het)', correctAnswer: 'de', hint: 'el primo / el sobrino' },
        { id: 'm2l4e-43', type: 'fill_blank', prompt: 'Dit is ___ oom. (yo)', correctAnswer: 'mijn' },
        { id: 'm2l4e-44', type: 'fill_blank', prompt: 'Dit is ___ tante. (ella)', correctAnswer: 'haar', hint: 'de ella' },
        { id: 'm2l4e-45', type: 'fill_blank', prompt: 'Dit is ___ broer. (él)', correctAnswer: 'zijn', hint: 'de él' },
        { id: 'm2l4e-46', type: 'fill_blank', prompt: '___ huis (nuestro: ons / onze)', correctAnswer: 'ons', hint: 'huis es palabra de "het"' },
        { id: 'm2l4e-47', type: 'fill_blank', prompt: '___ kinderen (nuestro: ons / onze)', correctAnswer: 'onze', hint: 'Mira si kinderen es de o het (los plurales siempre son de)' },
        { id: 'm2l4e-48', type: 'fill_blank', prompt: '___ dorp (nuestro: ons / onze)', correctAnswer: 'ons', hint: 'het dorp = el pueblo' },
        { id: 'm2l4e-49', type: 'multiple_choice', prompt: 'Corrige: "Ons familie is groot"', options: ['Onze familie is groot', 'Ons familie is groot', 'Onze familie zijn groot', 'Ons familie zijn groot'], correctAnswer: 'Onze familie is groot', explanation: 'De familie → onze. Ons solo con palabras de "het" en singular.' },
        { id: 'm2l4e-50', type: 'multiple_choice', prompt: 'Corrige: "Dit is tante mijn"', options: ['Dit is mijn tante', 'Dit is tante mijn', 'Dit mijn is tante', 'Mijn is dit tante'], correctAnswer: 'Dit is mijn tante', explanation: 'El posesivo va DELANTE del nombre, como en español.' },
        { id: 'm2l4e-51', type: 'multiple_choice', prompt: 'Corrige: "Ik heb de partner"', options: ['Ik heb een partner', 'Ik heb de partner', 'Ik heb het partner', 'Ik heb partner'], correctAnswer: 'Ik heb een partner', explanation: 'Cuando dices que tienes pareja, en general: "een".' },
      ],
    },
    { type: 'review' },
  ],
};
const m2_les5: Lesson = {
  id: 'm2-les-5-voorzetsels',
  moduleId: 'familie-vrienden',
  title: 'Les 5 — Grammatica | Om, op, in',
  subtitle: 'Las preposiciones del tiempo y tu rutina',
  order: 5,
  learningObjective: 'Decir cuándo pasa algo con om (hora), op (día) e in (mes/periodo), y contar tu rutina',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Om, op, in',
      intro: 'La lección 3 te dio los días y los meses. Hoy completas el sistema del tiempo con las tres preposiciones: om, op, in, y las partes del día. Al final puedes contar tu rutina entera.',
      objectives: [
        'Usar om (hora), op (día) e in (mes/periodo)',
        'Decir cuándo pasa algo',
        'Contar tu rutina diaria',
      ],
      sections: [
        {
          heading: '🕗 OM + hora → "a las"',
          body: '*Ik werk om 8 uur* · *Ik eet om 7 uur*. Siempre que digas una HORA, usa **om**.',
        },
        {
          heading: '📅 OP + día → "el …"',
          body: '*Ik werk op maandag* · *Wij eten samen op zondag*. En español dices "el lunes" (sin preposición); en neerlandés hace falta **op**.',
        },
        {
          heading: '🗓️ IN + mes / periodo / parte del día → "en"',
          body: '*Mijn moeder is jarig in juni* · *Ik werk in de ochtend*. Como el inglés "in the morning". Las partes del día: **de ochtend** (la mañana), **de middag** (el mediodía/tarde), **de avond** (la tarde-noche), **de nacht** (la noche).',
        },
        {
          heading: '⚠️ Los 4 errores típicos del hispanohablante',
          items: [
            { nl: '❌ Ik werk de maandag → ✔ op maandag', es: '"el lunes" lleva OP, no artículo' },
            { nl: '❌ Ik eet op 7 uur → ✔ om 7 uur', es: 'con horas es OM (op y om se parecen, ¡ojo!)' },
            { nl: '❌ Wij zien elkaar om zondag → ✔ op zondag', es: 'con días es OP' },
            { nl: '❌ Ik werk op de ochtend → ✔ in de ochtend', es: '"por la mañana" lleva IN' },
          ],
        },
        {
          heading: '🔁 Tu rutina',
          body: 'Con om/op/in ya puedes contar el día entero: *Ik word wakker om 7 uur* (me despierto) · *Ik ontbijt om 8 uur* (desayuno) · *Ik werk op maandag* · *Ik sport in de avond* · *Ik ga naar bed om 11 uur* (me voy a la cama).',
        },
      ],
      tip: 'El truco de bolsillo: **OM → a las (hora) · OP → el (día) · IN → en (mes, periodo, parte del día)**. Tres palabritas, todo el tiempo del mundo.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l5v-om',        dutch: 'om',              spanish: '"a las" (+ hora)',            article: null, emoji: '🕗', color: '#0b7a4d', exampleNl: 'Ik werk om 8 uur.',            exampleEs: 'Trabajo a las 8.',                 category: 'voorzetsels', difficulty: 'A0' },
        { id: 'm2l5v-op',        dutch: 'op',              spanish: '"el" (+ día)',                article: null, emoji: '📅', color: '#1a7a40', exampleNl: 'Ik werk op maandag.',          exampleEs: 'Trabajo el lunes.',                category: 'voorzetsels', difficulty: 'A0' },
        { id: 'm2l5v-in',        dutch: 'in',              spanish: '"en" (+ mes / periodo)',      article: null, emoji: '🗓️', color: '#0d6e33', exampleNl: 'Ik ben jarig in januari.',     exampleEs: 'Cumplo años en enero.',            category: 'voorzetsels', difficulty: 'A0' },
        { id: 'm2l5v-uur',       dutch: 'het uur',         spanish: 'la hora',                     article: 'het', emoji: '⏰', color: '#2e7d52', exampleNl: 'Ik eet om 7 uur.',            exampleEs: 'Como a las 7.',                    category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-ochtend',   dutch: 'de ochtend',      spanish: 'la mañana',                   article: 'de', emoji: '🌅', color: '#0b7a4d', exampleNl: 'Ik studeer in de ochtend.',    exampleEs: 'Estudio por la mañana.',           category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-middag',    dutch: 'de middag',       spanish: 'el mediodía / la tarde',      article: 'de', emoji: '☀️', color: '#1a7a40', exampleNl: 'Ik sport in de middag.',       exampleEs: 'Hago deporte por la tarde.',        category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-avond',     dutch: 'de avond',        spanish: 'la tarde-noche',              article: 'de', emoji: '🌆', color: '#0d6e33', exampleNl: 'Wij eten in de avond.',        exampleEs: 'Cenamos por la tarde-noche.',      category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-nacht',     dutch: 'de nacht',        spanish: 'la noche',                    article: 'de', emoji: '🌙', color: '#2e7d52', exampleNl: 'De baby slaapt in de nacht.',  exampleEs: 'El bebé duerme por la noche.',     category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-routine',   dutch: 'de routine',      spanish: 'la rutina',                   article: 'de', emoji: '🔁', color: '#0b7a4d', exampleNl: 'Mijn routine op maandag is simpel.', exampleEs: 'Mi rutina del lunes es simple.', category: 'tijd', difficulty: 'A0' },
        { id: 'm2l5v-wakker',    dutch: 'wakker worden',   spanish: 'despertarse',                 article: null, emoji: '⏰', color: '#1a7a40', exampleNl: 'Ik word wakker om 7 uur.',     exampleEs: 'Me despierto a las 7.',            category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm2l5v-naarbed',   dutch: 'naar bed gaan',   spanish: 'irse a la cama',              article: null, emoji: '🛏️', color: '#0d6e33', exampleNl: 'Ik ga naar bed om 11 uur.',    exampleEs: 'Me voy a la cama a las 11.',       category: 'werkwoorden', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l5p-1',  dutch: 'Ik werk om 8 uur.',                 spanish: 'Trabajo a las 8.',                       context: 'OM + hora' },
        { id: 'm2l5p-2',  dutch: 'Ik eet om 7 uur.',                  spanish: 'Como a las 7.',                          context: 'OM + hora' },
        { id: 'm2l5p-3',  dutch: 'Wij eten samen op zondag.',         spanish: 'Comemos juntos el domingo.',             context: 'OP + día' },
        { id: 'm2l5p-4',  dutch: 'Ik werk niet op zaterdag.',         spanish: 'No trabajo el sábado.',                  context: 'OP + día' },
        { id: 'm2l5p-5',  dutch: 'Mijn oma is jarig in maart.',       spanish: 'Mi abuela cumple años en marzo.',        context: 'IN + mes' },
        { id: 'm2l5p-6',  dutch: 'Ik werk in de ochtend.',            spanish: 'Trabajo por la mañana.',                 context: 'IN + parte del día' },
        { id: 'm2l5p-7',  dutch: 'Ik sport in de avond.',             spanish: 'Hago deporte por la tarde-noche.',       context: 'IN + parte del día' },
        { id: 'm2l5p-8',  dutch: 'Wij eten op zondag bij mijn ouders.', spanish: 'El domingo comemos en casa de mis padres.', context: 'Combinado' },
        { id: 'm2l5p-9',  dutch: 'Ik werk op maandag om 8 uur.',      spanish: 'El lunes trabajo a las 8.',              context: 'Combinado' },
        { id: 'm2l5p-10', dutch: 'Ik word wakker om 7 uur.',          spanish: 'Me despierto a las 7.',                  context: 'Rutina' },
        { id: 'm2l5p-11', dutch: 'Ik ga naar bed om 11 uur.',         spanish: 'Me voy a la cama a las 11.',             context: 'Rutina' },
        { id: 'm2l5p-12', dutch: 'Wij zien onze familie in het weekend.', spanish: 'Vemos a nuestra familia el fin de semana.', context: 'Combinado' },
      ],
    },
    {
      // Este texto ya iba por buen camino: el reloj neerlandés es un tema de
      // verdad y trae las horas puestas. Lo que sobraba era hablarle al
      // lector ("Voor veel Spaanstaligen is dat lunchtijd", "Kom je om 8 uur…?").
      // Ahora son datos, y hay más horas concretas que localizar.
      type: 'lezen',
      title: 'De Nederlandse klok',
      textNl: `Nederland leeft op de klok. Alles heeft een vaste tijd.

De ochtend
Veel Nederlanders staan om 7 uur op. Ze ontbijten om half 8: brood met kaas of met hagelslag. De scholen beginnen om half 9.

De lunch
De lunch is om 12 uur. Op het werk eten mensen dan weer brood. De pauze duurt een half uur.

Het avondeten
Nederlanders eten vroeg. Om 6 uur staat het eten op tafel. Om 8 uur is de keuken al schoon.

Het weekend
In het weekend is de klok minder streng. Op zaterdag doen mensen boodschappen. Op zondag slapen veel mensen uit.`,
      textEs: `Países Bajos vive según el reloj. Todo tiene una hora fija.

La mañana
Muchos neerlandeses se levantan a las 7. Desayunan a las 7 y media: pan con queso o con hagelslag (fideos de chocolate). Los colegios empiezan a las 8 y media.

La comida
La comida es a las 12. En el trabajo la gente come otra vez pan. La pausa dura media hora.

La cena
Los neerlandeses cenan pronto. A las 6 está la comida en la mesa. A las 8 la cocina ya está recogida.

El fin de semana
El fin de semana el reloj es menos estricto. El sábado la gente hace la compra. El domingo mucha gente duerme hasta tarde.`,
      exercises: [
        { id: 'm2l5lz-1', type: 'multiple_choice', prompt: '¿A qué hora se levanta mucha gente?', options: ['A las 7', 'A las 8', 'A las 6', 'A las 9'], correctAnswer: 'A las 7', explanation: '"Veel Nederlanders staan om 7 uur op."' },
        { id: 'm2l5lz-2', type: 'multiple_choice', prompt: '¿A qué hora se desayuna?', options: ['A las 7 y media', 'A las 8 y media', 'A las 7', 'A las 8'], correctAnswer: 'A las 7 y media', explanation: '"Ze ontbijten om half 8." Ojo: "half 8" es las 7 y media, no las 8 y media.' },
        { id: 'm2l5lz-3', type: 'multiple_choice', prompt: '¿A qué hora empiezan los colegios?', options: ['A las 8 y media', 'A las 9', 'A las 7 y media', 'A las 9 y media'], correctAnswer: 'A las 8 y media', explanation: '"De scholen beginnen om half 9."' },
        { id: 'm2l5lz-4', type: 'multiple_choice', prompt: '¿Cuánto dura la pausa de la comida?', options: ['Media hora', 'Una hora', 'Dos horas', 'Quince minutos'], correctAnswer: 'Media hora', explanation: '"De pauze duurt een half uur."' },
        { id: 'm2l5lz-5', type: 'multiple_choice', prompt: '¿A qué hora se cena?', options: ['A las 6', 'A las 8', 'A las 10', 'A las 7'], correctAnswer: 'A las 6', explanation: '"Om 6 uur staat het eten op tafel." Para un español es la hora de merendar.' },
        { id: 'm2l5lz-6', type: 'multiple_choice', prompt: '¿Qué pasa a las 8 de la tarde?', options: ['La cocina ya está recogida', 'Se sientan a cenar', 'Empieza la cena', 'Se acuestan'], correctAnswer: 'La cocina ya está recogida', explanation: '"Om 8 uur is de keuken al schoon."' },
        { id: 'm2l5lz-7', type: 'true_false', prompt: 'El fin de semana el horario es igual de estricto.', correctAnswer: 'falso', explanation: '"In het weekend is de klok minder streng."' },
        { id: 'm2l5lz-8', type: 'fill_blank', prompt: 'Ze ontbijten ___ half 8. (preposición de hora)', correctAnswer: 'om', hint: 'con horas siempre esta' },
        { id: 'm2l5lz-9', type: 'fill_blank', prompt: '___ zondag slapen veel mensen uit. (preposición de día)', correctAnswer: 'Op', hint: 'con días' },
        { id: 'm2l5lz-10', type: 'fill_blank', prompt: '___ het weekend is de klok minder streng. (preposición)', correctAnswer: 'In', hint: 'in het weekend' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm2d5',
        title: 'De routine van David',
        context: 'David vertelt zijn dagritme en ontdekt het Nederlandse avondeten. Elfde ontmoeting.',
        lines: [
          { id: 'm2d5-1',  speaker: 'David', dutch: 'Anna, ik heb een vraag. Wanneer eten jullie in Nederland?',            spanish: 'Anna, tengo una pregunta. ¿Cuándo cenáis en Países Bajos?' },
          { id: 'm2d5-2',  speaker: 'Anna',  dutch: 'Om 6 uur in de avond. Hoezo?',                                          spanish: 'A las 6 de la tarde. ¿Por qué?' },
          { id: 'm2d5-3',  speaker: 'David', dutch: 'Om 6 uur?! In Argentinië eten wij om 10 uur!',                          spanish: '¿¡A las 6!? ¡En Argentina cenamos a las 10!' },
          { id: 'm2d5-4',  speaker: 'Anna',  dutch: 'Haha! Om 10 uur slaap ik al bijna. Vertel eens: jouw routine?',        spanish: '¡Jaja! A las 10 yo ya casi duermo. Cuenta: ¿tu rutina?' },
          { id: 'm2d5-5',  speaker: 'David', dutch: 'Ik word wakker om 8 uur. Ik ontbijt om half 9.',                        spanish: 'Me despierto a las 8. Desayuno a las 8 y media.' },
          { id: 'm2d5-6',  speaker: 'Anna',  dutch: 'En dan?',                                                               spanish: '¿Y luego?' },
          { id: 'm2d5-7',  speaker: 'David', dutch: 'Ik werk in de ochtend en in de middag. Ik sport in de avond.',          spanish: 'Trabajo por la mañana y por la tarde. Hago deporte por la tarde-noche.' },
          { id: 'm2d5-8',  speaker: 'Anna',  dutch: 'Dat is een vol schema. En op zondag?',                         spanish: 'Vaya agenda. ¿Y el domingo?' },
          { id: 'm2d5-9',  speaker: 'David', dutch: 'Op zondag bel ik mijn familie in Argentinië. Om 3 uur: voor hun ontbijt!', spanish: 'El domingo llamo a mi familia en Argentina. A las 3: ¡para su desayuno!' },
          { id: 'm2d5-10', speaker: 'Anna',  dutch: 'Slim! En wanneer ga je naar bed?',                                      spanish: '¡Listo! ¿Y cuándo te vas a la cama?' },
          { id: 'm2d5-11', speaker: 'David', dutch: 'Om 12 uur in de nacht. Argentijnse routine!',                           spanish: 'A las 12 de la noche. ¡Rutina argentina!' },
          { id: 'm2d5-12', speaker: 'Anna',  dutch: 'Twaalf uur! Dan slaap ik al drie uur.',                  spanish: '¡Las doce! Yo a esa hora llevo tres horas durmiendo.' },
          { id: 'm2d5-13', speaker: 'David', dutch: 'In Argentinië begint de avond dan pas.',                            spanish: 'En Argentina la noche empieza justo entonces.' },
          { id: 'm2d5-14', speaker: 'Anna',  dutch: 'Dan eten we morgen samen: om 6 uur, Nederlandse tijd!',       spanish: 'Pues mañana cenamos juntos: ¡a las 6, hora neerlandesa!' },
          { id: 'm2d5-15', speaker: 'David', dutch: 'Deal. Maar ik neem een tweede diner om 10 uur, hoor!',                  spanish: 'Trato hecho. ¡Pero yo me tomo una segunda cena a las 10, eh!' },
        ],
      },
      exercises: [
        { id: 'm2d5q-1', type: 'multiple_choice', prompt: 'Hoe laat eten ze in Nederland?', options: ['Om 6 uur', 'Om 8 uur', 'Om 10 uur', 'Om 7 uur'], correctAnswer: 'Om 6 uur', explanation: '"Om 6 uur in de avond". En el Lezen lo leíste; aquí lo oyes.' },
        { id: 'm2d5q-2', type: 'multiple_choice', prompt: '¿Y en Argentina, según David?', options: ['A las 10', 'A las 8', 'A las 9', 'A las 6'], correctAnswer: 'A las 10', explanation: '"In Argentinië eten wij om 10 uur!"' },
        { id: 'm2d5q-3', type: 'multiple_choice', prompt: '¿A qué hora desayuna David?', options: ['A las 8:30', 'A las 8:00', 'A las 9:00', 'A las 7:30'], correctAnswer: 'A las 8:30', explanation: '"Ik ontbijt om half 9" = a las ocho y media.' },
        { id: 'm2d5q-4', type: 'multiple_choice', prompt: '¿Qué hace los domingos?', options: ['Llama a su familia', 'Trabaja', 'Hace deporte', 'Cocina'], correctAnswer: 'Llama a su familia', explanation: '"Op zondag bel ik mijn familie in Argentinië".' },
        { id: 'm2d5q-5', type: 'multiple_choice', prompt: '¿Qué preposición se usa con las horas?', options: ['om', 'op', 'in', 'aan'], correctAnswer: 'om', explanation: 'Om con horas, op con días, in con partes del día y meses.' },
        { id: 'm2d5q-6', type: 'true_false', prompt: '"Ik eet op 6 uur" está bien dicho.', correctAnswer: 'falso', explanation: 'Con horas es om: "ik eet om 6 uur". Es la prueba que le pone Anna.' },
        { id: 'm2d5q-7', type: 'fill_blank', prompt: 'Ik sport ___ de avond. (por la tarde-noche)', correctAnswer: 'in', hint: 'con partes del día', explanation: 'In de ochtend, in de middag, in de avond.' },
        { id: 'm2d5q-8', type: 'multiple_choice', prompt: '¿A qué hora se acuesta David?', options: ['A las 12 de la noche', 'A las 10', 'A las 11', 'A la 1'], correctAnswer: 'A las 12 de la noche', explanation: '"Om 12 uur in de nacht. Argentijnse routine!"' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l5e-1',  type: 'multiple_choice', prompt: '¿Qué preposición va con las HORAS?', options: ['om', 'op', 'in', 'naar'], correctAnswer: 'om', explanation: 'OM + hora: Ik werk om 8 uur.' },
        { id: 'm2l5e-2',  type: 'multiple_choice', prompt: '¿Y con los DÍAS?', options: ['op', 'om', 'in', 'bij'], correctAnswer: 'op', explanation: 'OP + día: Ik werk op maandag.' },
        { id: 'm2l5e-3',  type: 'multiple_choice', prompt: '¿Y con los meses y las partes del día?', options: ['in', 'om', 'op', 'uit'], correctAnswer: 'in', explanation: 'IN + mes/periodo: in juni, in de ochtend.' },
        { id: 'm2l5e-4',  type: 'multiple_choice', prompt: '¿Cuál es la frase CORRECTA?', options: ['Ik eet om 7 uur.', 'Ik eet op 7 uur.', 'Ik eet in 7 uur.', 'Ik eet de 7 uur.'], correctAnswer: 'Ik eet om 7 uur.', explanation: 'Hora → om. El clásico error es "op 7 uur".' },
        { id: 'm2l5e-5',  type: 'multiple_choice', prompt: '"Trabajo por la mañana" es…', options: ['Ik werk in de ochtend.', 'Ik werk op de ochtend.', 'Ik werk om de ochtend.', 'Ik werk de ochtend.'], correctAnswer: 'Ik werk in de ochtend.', explanation: 'Parte del día → in (como el inglés "in the morning").' },
        // ── Verdadero / Falso ──
        { id: 'm2l5e-6',  type: 'true_false', prompt: '"Ik werk de maandag" es correcto, como "el lunes" en español.', correctAnswer: 'falso', explanation: 'En neerlandés hace falta OP: Ik werk op maandag.' },
        { id: 'm2l5e-7',  type: 'true_false', prompt: '"De avond" es la tarde-noche (después de las 18:00).', correctAnswer: 'verdadero', explanation: 'ochtend → middag → avond → nacht.' },
        { id: 'm2l5e-8',  type: 'true_false', prompt: '"Wakker worden" significa irse a la cama.', correctAnswer: 'falso', explanation: 'Wakker worden = despertarse; naar bed gaan = irse a la cama.' },
        // ── Completar (el corazón: elegir preposición) ──
        { id: 'm2l5e-9',  type: 'fill_blank', prompt: 'Ik werk ___ 8 uur.', correctAnswer: 'om', hint: '¿Hora, día o periodo?' },
        { id: 'm2l5e-10', type: 'fill_blank', prompt: 'Wij eten samen ___ zondag.', correctAnswer: 'op', hint: '¿Hora, día o periodo?' },
        { id: 'm2l5e-11', type: 'fill_blank', prompt: 'Mijn moeder is jarig ___ mei.', correctAnswer: 'in', hint: '¿Hora, día o periodo?' },
        { id: 'm2l5e-12', type: 'fill_blank', prompt: 'Ik studeer ___ de ochtend.', correctAnswer: 'in', hint: 'Parte del día' },
        { id: 'm2l5e-13', type: 'fill_blank', prompt: 'Ik werk op maandag ___ 8 uur. (combinada)', correctAnswer: 'om', hint: 'Lo segundo es una hora' },
        // ── Ordenar frases ──
        { id: 'm2l5e-14', type: 'order_sentence', prompt: 'Ordena: "Visito a mis padres el domingo."', options: ['Ik', 'bezoek', 'mijn', 'ouders', 'op', 'zondag'], correctAnswer: 'Ik bezoek mijn ouders op zondag', alsoAccept: ['Ik bezoek op zondag mijn ouders'] },
        { id: 'm2l5e-15', type: 'order_sentence', prompt: 'Ordena: "Trabajo a las 7."', options: ['Ik', 'werk', 'om', '7', 'uur'], correctAnswer: 'Ik werk om 7 uur' },
        { id: 'm2l5e-16', type: 'order_sentence', prompt: 'Ordena: "Me voy a la cama a las 11."', options: ['Ik', 'ga', 'naar', 'bed', 'om', '11', 'uur'], correctAnswer: 'Ik ga naar bed om 11 uur', alsoAccept: ['Ik ga om 11 uur naar bed'] },
        // ── Sopa de letras ──
        { id: 'm2l5e-17', type: 'word_scramble', prompt: '¿Cómo se dice "la mañana" (parte del día)?', correctAnswer: 'ochtend', hint: 'de …' },
        { id: 'm2l5e-18', type: 'word_scramble', prompt: '¿Cómo se dice "la rutina"?', correctAnswer: 'routine', hint: 'de …' },
        // ── Letras que faltan ──
        { id: 'm2l5e-19', type: 'letter_dash', prompt: 'Completa: "la tarde-noche"', correctAnswer: 'avond', hint: 'de … (desde las 18:00)' },
        { id: 'm2l5e-20', type: 'letter_dash', prompt: 'Completa: "el mediodía / la tarde"', correctAnswer: 'middag', hint: 'de … (12:00–18:00)' },
        // ── Unir parejas ──
        { id: 'm2l5e-21', type: 'match_pairs', prompt: 'Une cada preposición con su uso', correctAnswer: '', pairs: [
          { left: 'om', right: 'a las (hora)' },
          { left: 'op', right: 'el (día)' },
          { left: 'in', right: 'en (mes / periodo)' },
          { left: 'het uur', right: 'la hora' },
          { left: 'de routine', right: 'la rutina' },
        ] },
        { id: 'm2l5e-22', type: 'match_pairs', prompt: 'Une cada parte del día con su traducción', correctAnswer: '', pairs: [
          { left: 'de ochtend', right: 'la mañana' },
          { left: 'de middag', right: 'el mediodía / la tarde' },
          { left: 'de avond', right: 'la tarde-noche' },
          { left: 'de nacht', right: 'la noche' },
          { left: 'wakker worden', right: 'despertarse' },
          { left: 'naar bed gaan', right: 'irse a la cama' },
        ] },
        // ── Emoji ──
        { id: 'm2l5e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "de nacht"?', options: ['🌙', '🌅', '☀️', '🌆'], correctAnswer: '🌙', explanation: '"De nacht" = la noche.' },
        { id: 'm2l5e-24', type: 'emoji_choice', prompt: '¿Qué emoji representa "naar bed gaan"?', options: ['🛏️', '⏰', '🔁', '🍽️'], correctAnswer: '🛏️', explanation: 'Irse a la cama.' },
        // ── El intruso ──
        { id: 'm2l5e-25', type: 'odd_one_out', prompt: '¿Con cuál usas OM? (con las otras, otra preposición)', options: ['8 uur', 'maandag', 'juni', 'de ochtend'], correctAnswer: '8 uur', explanation: 'Solo la hora lleva om; maandag → op, juni/ochtend → in.' },
        { id: 'm2l5e-26', type: 'odd_one_out', prompt: '¿Cuál NO es una parte del día?', options: ['de ochtend', 'de middag', 'de avond', 'de afspraak'], correctAnswer: 'de afspraak', explanation: 'De afspraak es la cita (lección 3).' },
        // ── Escribir ──
        { id: 'm2l5e-27', type: 'write_answer', prompt: 'Escribe en neerlandés: "Trabajo el lunes"', correctAnswer: 'Ik werk op maandag', hint: 'Día → ¿qué preposición?' },
        { id: 'm2l5e-28', type: 'write_answer', prompt: 'Escribe la preposición: "Ik eet ___ 6 uur"', correctAnswer: 'om', hint: 'Es una hora' },
        // ── Escuchar ──
        { id: 'm2l5e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Ik werk om 8 uur"', options: ['Ik werk om 8 uur', 'Ik werk op 8 uur', 'Ik eet om 8 uur', 'Ik werk om 9 uur'], correctAnswer: 'Ik werk om 8 uur' },
        { id: 'm2l5e-30', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "in de ochtend"', options: ['in de ochtend', 'in de avond', 'in de middag', 'in de nacht'], correctAnswer: 'in de ochtend' },
        { id: 'm2l5e-31', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik word wakker om 7 uur"', options: ['Me', 'despierto', 'a', 'las', '7', 'duermo'], correctAnswer: 'Me despierto a las 7' },
        // ── Escuchar y traducir (frases de la lección) ──
        { id: 'm2l5e-34', type: 'true_false', prompt: '"Ik eet op 6 uur" es correcto.', correctAnswer: 'falso', explanation: 'Con horas es OM: ik eet om 6 uur. Op es para los días.' },
        { id: 'm2l5e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik werk op maandag om 8 uur"', options: ['El', 'lunes', 'trabajo', 'a', 'las', '8', 'martes', '9', 'como'], correctAnswer: 'El lunes trabajo a las 8', alsoAccept: ['Trabajo el lunes a las 8'] },
        { id: 'm2l5e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik sport in de avond"', options: ['Hago', 'deporte', 'por', 'la', 'tarde', 'mañana', 'trabajo', 'noche'], correctAnswer: 'Hago deporte por la tarde', alsoAccept: ['Hago deporte por la noche'] },
        { id: 'm2l5e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij eten samen op zondag"', options: ['Comemos', 'juntos', 'el', 'domingo', 'sábado', 'solos', 'Cenamos'], correctAnswer: 'Comemos juntos el domingo', alsoAccept: ['Cenamos juntos el domingo'] },
        { id: 'm2l5e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik werk niet op zaterdag"', options: ['No', 'trabajo', 'el', 'sábado', 'domingo', 'estudio', 'sí'], correctAnswer: 'No trabajo el sábado' },
        // ── Del pack de ejercicios del profe (parte 5: om / op / in) ──
        { id: 'm2l5e-39', type: 'fill_blank', prompt: 'Ik werk ___ maandag.', correctAnswer: 'op', hint: 'días' },
        { id: 'm2l5e-40', type: 'fill_blank', prompt: 'Ik eet ___ 7 uur.', correctAnswer: 'om', hint: 'horas' },
        { id: 'm2l5e-41', type: 'fill_blank', prompt: 'Mijn vader is jarig ___ april.', correctAnswer: 'in', hint: 'meses' },
        { id: 'm2l5e-42', type: 'fill_blank', prompt: 'Ik studeer ___ de avond.', correctAnswer: 'in', hint: 'momentos del día' },
        { id: 'm2l5e-43', type: 'fill_blank', prompt: 'Wij zien onze familie ___ het weekend.', correctAnswer: 'in', hint: 'in het weekend' },
        { id: 'm2l5e-44', type: 'multiple_choice', prompt: 'Corrige: "Ik werk in maandag"', options: ['Ik werk op maandag', 'Ik werk om maandag', 'Ik werk in maandag', 'Ik werk maandag op'], correctAnswer: 'Ik werk op maandag', explanation: 'Días → op.' },
        { id: 'm2l5e-45', type: 'multiple_choice', prompt: 'Corrige: "Mijn vader is jarig op mei"', options: ['Mijn vader is jarig in mei', 'Mijn vader is jarig om mei', 'Mijn vader is jarig op mei', 'Mijn vader is jarig mei'], correctAnswer: 'Mijn vader is jarig in mei', explanation: 'Meses → in.' },
        { id: 'm2l5e-46', type: 'multiple_choice', prompt: 'Corrige: "Ik werk om de avond"', options: ['Ik werk in de avond', 'Ik werk op de avond', 'Ik werk om de avond', 'Ik werk de avond'], correctAnswer: 'Ik werk in de avond', explanation: 'Momentos del día → in. También vale "’s avonds".' },
        { id: 'm2l5e-47', type: 'fill_blank', prompt: 'Ik werk ___ maandag ___ 8 uur.', correctAnswer: 'op om', hint: 'día, luego hora' },
        { id: 'm2l5e-48', type: 'fill_blank', prompt: 'Ik studeer ___ de ochtend ___ 9 uur.', correctAnswer: 'in om', hint: 'momento del día, luego hora' },
        { id: 'm2l5e-49', type: 'order_sentence', prompt: 'Ordena: "Mi madre cumple años en junio"', options: ['Mijn moeder', 'is', 'jarig', 'in juni'], correctAnswer: 'Mijn moeder is jarig in juni', alsoAccept: ['Mijn moeder is in juni jarig'] },
        { id: 'm2l5e-50', type: 'write_answer', prompt: 'Responde con frase entera: "Hoe laat werk je op maandag?" (a las 8)', correctAnswer: 'Ik werk om 8 uur', hint: 'Contesta con el verbo de la pregunta · la hora va con om … uur' },
      ],
    },
    { type: 'review' },
  ],
};
const m2_les6: Lesson = {
  id: 'm2-les-6-uitspraak-tweeklanken',
  moduleId: 'familie-vrienden',
  title: 'Les 6 — Uitspraak | ei, ij & ui',
  subtitle: 'Los diptongos + el gran repaso del módulo 2',
  order: 6,
  learningObjective: 'Distinguir y pronunciar ei/ij y ui, y repasar todo el módulo 2',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Ei, ij & ui + gran repaso',
      intro: 'Última lección del módulo: los dos sonidos más neerlandeses que existen: ei/ij y ui, y un repaso de todo lo aprendido sobre familia y relaciones.',
      objectives: [
        'Oír la diferencia entre ei/ij y ui',
        'Pronunciarlos mejor',
        'Repasar todo el módulo 2',
      ],
      sections: [
        {
          heading: '🗣️ Ei / ij · el mismo sonido',
          body: '**Ei** e **ij** se pronuncian IGUAL: parecido al "ei" español de "peine" o al "ay" inglés de "say". Palabras: *eigen* (propio), *klein* (pequeño), *meisje* (chica), *blijven* (quedarse), *mijn*, *jarig*. Que se escriba ei o ij… se memoriza con cada palabra.',
        },
        {
          heading: '👄 Ui · el sonido que no existe en español',
          body: 'El **ui** es 100% neerlandés: no existe en español. Sale desde la garganta, entre "au" y "eu". Palabras: *huis* (casa), *buiten* (fuera), *tuin* (jardín), *huisarts* (médico de cabecera). Solo hay una manera de aprenderlo: ¡escuchar y repetir muchas veces!',
        },
        {
          heading: '📚 Gran repaso del módulo 2',
          items: [
            { nl: 'Les 1', es: 'la familia (vader, moeder, broer…) · gezin vs familie · Dit is / Dit zijn' },
            { nl: 'Les 2', es: 'la frase-tren: S + V(2º) + Resto · el sujeto SIEMPRE' },
            { nl: 'Les 3', es: 'días (op), meses (in), palabras de tiempo · jarig zijn' },
            { nl: 'Les 4', es: 'de/het/een · posesivos (mijn, jouw, zijn, haar, ons/onze, hun)' },
            { nl: 'Les 5', es: 'om (hora) · op (día) · in (mes/periodo) · tu rutina' },
          ],
        },
      ],
      tip: 'Para el ui: di "casa" en neerlandés: huis: como si el sonido te saliera de la garganta bostezando un poco. ¿Suena raro? ¡Entonces lo estás haciendo bien! 😄',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2l6v-klein',    dutch: 'klein',        spanish: 'pequeño/a',                     article: null,  emoji: '🐜', color: '#0b7a4d', exampleNl: 'Ons huis is klein.',            exampleEs: 'Nuestra casa es pequeña.',          category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-eigen',    dutch: 'eigen',        spanish: 'propio/a',                      article: null,  emoji: '🔐', color: '#1a7a40', exampleNl: 'Mijn eigen kamer.',             exampleEs: 'Mi propia habitación.',             category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-meisje',   dutch: 'het meisje',   spanish: 'la chica',                      article: 'het', emoji: '👧', color: '#0d6e33', exampleNl: 'Het meisje zingt mooi.',        exampleEs: 'La chica canta bonito.',            category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-jongen',   dutch: 'de jongen',    spanish: 'el chico',                      article: 'de',  emoji: '👦', color: '#2e7d52', exampleNl: 'De jongen is klein.',           exampleEs: 'El chico es pequeño.',              category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-blijven',  dutch: 'blijven',      spanish: 'quedarse',                      article: null,  emoji: '🪑', color: '#0b7a4d', exampleNl: 'Ik blijf thuis vandaag.',       exampleEs: 'Hoy me quedo en casa.',             category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-ei',       dutch: 'het ei',       spanish: 'el huevo',                      article: 'het', emoji: '🥚', color: '#1a7a40', exampleNl: 'Ik eet een ei bij het ontbijt.', exampleEs: 'Como un huevo en el desayuno.',    category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-ijs',      dutch: 'het ijs',      spanish: 'el helado / el hielo',          article: 'het', emoji: '🍦', color: '#0d6e33', exampleNl: 'De kinderen eten een ijsje.',   exampleEs: 'Los niños comen un helado.',        category: 'ei-ij', difficulty: 'A0' },
        { id: 'm2l6v-huis',     dutch: 'het huis',     spanish: 'la casa',                       article: 'het', emoji: '🏠', color: '#2e7d52', exampleNl: 'Mijn huis is in Nederland.',    exampleEs: 'Mi casa está en Países Bajos.',     category: 'ui', difficulty: 'A0' },
        { id: 'm2l6v-buiten',   dutch: 'buiten',       spanish: 'fuera / afuera',                article: null,  emoji: '🌤️', color: '#0b7a4d', exampleNl: 'De kinderen spelen buiten.',    exampleEs: 'Los niños juegan fuera.',           category: 'ui', difficulty: 'A0' },
        { id: 'm2l6v-tuin',     dutch: 'de tuin',      spanish: 'el jardín',                     article: 'de',  emoji: '🌷', color: '#1a7a40', exampleNl: 'De tuin van Els is mooi.',      exampleEs: 'El jardín de Els es bonito.',       category: 'ui', difficulty: 'A0' },
        { id: 'm2l6v-huisarts', dutch: 'de huisarts',  spanish: 'el médico de cabecera',         article: 'de',  emoji: '🩺', color: '#0d6e33', exampleNl: 'Mijn huisarts woont dichtbij.', exampleEs: 'Mi médico de cabecera vive cerca.', category: 'ui', difficulty: 'A0' },
        { id: 'm2l6v-dichtbij', dutch: 'dichtbij',     spanish: 'cerca',                         article: null,  emoji: '📍', color: '#2e7d52', exampleNl: 'De winkel is dichtbij.',        exampleEs: 'La tienda está cerca.',             category: 'ui', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2l6p-1',  dutch: 'Mijn huis is in Nederland.',        spanish: 'Mi casa está en Países Bajos.',        context: 'Sonido ui + ij' },
        { id: 'm2l6p-2',  dutch: 'Ons huis is klein.',                spanish: 'Nuestra casa es pequeña.',             context: 'Sonido ui + ei' },
        { id: 'm2l6p-3',  dutch: 'De kinderen spelen buiten.',        spanish: 'Los niños juegan fuera.',              context: 'Sonido ui' },
        { id: 'm2l6p-4',  dutch: 'De tuin is mooi.',                  spanish: 'El jardín es bonito.',                 context: 'Sonido ui' },
        { id: 'm2l6p-5',  dutch: 'Mijn huisarts woont dichtbij.',     spanish: 'Mi médico de cabecera vive cerca.',    context: 'Sonido ui' },
        { id: 'm2l6p-6',  dutch: 'Het meisje is klein.',              spanish: 'La chica es pequeña.',                 context: 'Sonido ei/ij' },
        { id: 'm2l6p-7',  dutch: 'Ik blijf thuis vandaag.',           spanish: 'Hoy me quedo en casa.',                context: 'Sonido ei/ij' },
        { id: 'm2l6p-8',  dutch: 'Ik heb mijn eigen kamer.',          spanish: 'Tengo mi propia habitación.',          context: 'Sonido ei/ij' },
        { id: 'm2l6p-9',  dutch: 'Ik eet een ei bij het ontbijt.',    spanish: 'Como un huevo en el desayuno.',        context: 'Sonido ei/ij' },
        { id: 'm2l6p-10', dutch: 'De kinderen eten een ijsje.',       spanish: 'Los niños comen un helado.',           context: 'Sonido ei/ij' },
        { id: 'm2l6p-11', dutch: 'Mijn kleine nichtje blijft thuis.', spanish: 'Mi sobrinita se queda en casa.',       context: 'Combinado' },
      ],
    },
    {
      // El anterior era el jardín de Els y terminaba diciendo "Luister goed
      // naar de klanken van dit verhaal", con media frase en español dentro
      // del neerlandés ("y también", "Twee sonidos"). El TTS leía eso en
      // neerlandés. Ahora es un texto sobre la bici, que viene cargado de
      // ij/ei/ui sin que nadie tenga que señalarlos.
      type: 'lezen',
      title: 'Iedereen op de fiets',
      textNl: `In Nederland rijdt bijna iedereen op de fiets.

Er zijn in Nederland meer fietsen dan mensen: ongeveer drieëntwintig miljoen. Kinderen rijden naar school, ouders rijden van huis naar hun werk, en oude mensen rijden naar de winkel.

Elke dag op de fiets
Nederlanders fietsen gemiddeld drie kilometer per dag. Dat is niet ver, maar het is elke dag. Meer dan een kwart van alle reizen in Nederland gaat op de fiets.

Regen is geen probleem
Het weer is geen reden om binnen te blijven. Bij regen trekken mensen een jas aan en ze rijden gewoon door.

De grootste fietsenstalling
Bij het station van Utrecht staat de grootste fietsenstalling van de wereld. Daar is plaats voor meer dan twaalfduizend fietsen.`,
      textEs: `En Países Bajos casi todo el mundo va en bici.

Hay más bicis que personas: unos veintitrés millones. Los niños van en bici al colegio, los padres van de casa al trabajo, y los mayores van a la tienda.

Cada día en bici
Los neerlandeses pedalean de media tres kilómetros al día. No es mucho, pero es todos los días. Más de una cuarta parte de todos los desplazamientos del país se hacen en bici.

La lluvia no es problema
El tiempo no es razón para quedarse dentro. Cuando llueve, la gente se pone un abrigo y sigue pedaleando.

El aparcamiento de bicis más grande
Junto a la estación de Utrecht está el aparcamiento de bicis más grande del mundo. Ahí caben más de doce mil bicis.`,
      exercises: [
        { id: 'm2l6lz-1', type: 'multiple_choice', prompt: '¿Cuántas bicis hay en Países Bajos?', options: ['Unos veintitrés millones', 'Unos doce mil', 'Unos tres millones', 'No lo dice'], correctAnswer: 'Unos veintitrés millones', explanation: '"ongeveer drieëntwintig miljoen".' },
        { id: 'm2l6lz-2', type: 'multiple_choice', prompt: '¿Cuántos kilómetros pedalean al día de media?', options: ['Tres', 'Trece', 'Treinta', 'Uno'], correctAnswer: 'Tres', explanation: '"gemiddeld drie kilometer per dag".' },
        { id: 'm2l6lz-3', type: 'multiple_choice', prompt: '¿Qué parte de los desplazamientos se hace en bici?', options: ['Más de una cuarta parte', 'La mitad', 'Casi todos', 'Muy pocos'], correctAnswer: 'Más de una cuarta parte', explanation: '"Meer dan een kwart van alle reizen".' },
        { id: 'm2l6lz-4', type: 'multiple_choice', prompt: '¿Qué hace la gente cuando llueve?', options: ['Se pone un abrigo y sigue en bici', 'Coge el coche', 'Se queda en casa', 'Coge el tren'], correctAnswer: 'Se pone un abrigo y sigue en bici', explanation: '"Bij regen trekken mensen een jas aan en ze rijden gewoon door."' },
        { id: 'm2l6lz-5', type: 'multiple_choice', prompt: '¿Dónde está el aparcamiento de bicis más grande del mundo?', options: ['En la estación de Utrecht', 'En Ámsterdam', 'En Róterdam', 'En La Haya'], correctAnswer: 'En la estación de Utrecht', explanation: '"Bij het station van Utrecht": es de verdad el más grande del mundo.' },
        { id: 'm2l6lz-6', type: 'multiple_choice', prompt: '¿Para cuántas bicis hay sitio allí?', options: ['Más de doce mil', 'Más de mil', 'Más de cien mil', 'No lo dice'], correctAnswer: 'Más de doce mil', explanation: '"plaats voor meer dan twaalfduizend fietsen".' },
        { id: 'm2l6lz-7', type: 'true_false', prompt: 'Hay más personas que bicis en Países Bajos.', correctAnswer: 'falso', explanation: 'Al revés: "meer fietsen dan mensen".' },
        { id: 'm2l6lz-8', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "Ze rijden van huis naar hun werk"', options: ['Ze rijden van huis naar hun werk', 'Ze rijden van huis naar hun school', 'Ze reizen van huis naar hun werk', 'Ze rijden van hier naar hun werk'], correctAnswer: 'Ze rijden van huis naar hun werk' },
        { id: 'm2l6lz-9', type: 'odd_one_out', prompt: 'De estas palabras del texto, ¿cuál NO lleva el sonido ui?', options: ['rijden', 'huis', 'buiten', 'duizend'], correctAnswer: 'rijden', explanation: 'Rijden lleva ij; huis, buiten y duizend llevan ui.' },
        { id: 'm2l6lz-10', type: 'odd_one_out', prompt: '¿Cuál NO lleva el sonido ei/ij?', options: ['huis', 'rijden', 'zijn', 'blijven'], correctAnswer: 'huis', explanation: 'Huis lleva ui; los otros tres llevan ij.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm2d6',
        title: 'Klanken in de tuin',
        context: 'David en Anna oefenen ei/ij en ui in de tuin van Els. Twaalfde ontmoeting: einde van module 2!',
        lines: [
          { id: 'm2d6-1',  speaker: 'David', dutch: 'Anna, help! Ik kan de "ui" niet zeggen. Höis? Hoeis?',                  spanish: 'Anna, ¡socorro! No me sale el "ui". ¿Höis? ¿Hoeis?' },
          { id: 'm2d6-2',  speaker: 'Anna',  dutch: 'Haha! Huis. Het komt uit je keel, alsof je een beetje gaapt.',          spanish: '¡Jaja! Huis. Sale de la garganta, como si bostezaras un poco.' },
          { id: 'm2d6-3',  speaker: 'David', dutch: 'Huis… huis! En de tuin van Els is… een tuin!',                          spanish: 'Huis… ¡huis! Y el jardín de Els es… ¡una tuin!' },
          { id: 'm2d6-4',  speaker: 'Anna',  dutch: 'Ja! En nu ei en ij: mijn, klein, meisje.',                              spanish: '¡Sí! Y ahora ei e ij: mijn, klein, meisje.' },
          { id: 'm2d6-5',  speaker: 'David', dutch: 'Die zijn makkelijk. Ze klinken bijna Spaans. Mijn kleine huis!',      spanish: 'Esos son fáciles: suenan casi como "peine" en español. ¡Mi pequeña casa!' },
          { id: 'm2d6-6',  speaker: 'Anna',  dutch: 'Perfect! Test: wat eet je bij het ontbijt: een ei of een ui?',         spanish: '¡Perfecto! Prueba: ¿qué comes en el desayuno: un "ei" o un "ui"?' },
          { id: 'm2d6-7',  speaker: 'David', dutch: 'Een ei! Een ui is een cebolla: die eet ik niet als ontbijt!',          spanish: '¡Un huevo (ei)! Un "ui" es una cebolla: ¡esa no me la como de desayuno!' },
          { id: 'm2d6-8',  speaker: 'Anna',  dutch: 'Haha! Goed zo. Zeg eens iets over Anna, in het Nederlands.',          spanish: '¡Jaja! Muy bien. Dime algo sobre Anna, en neerlandés.' },
          { id: 'm2d6-9',  speaker: 'David', dutch: 'Klaar! Dit is mijn vriendin Anna. Haar familie woont in Groningen.',    spanish: '¡Listo! Esta es mi amiga Anna. Su familia vive en Groninga.' },
          { id: 'm2d6-10', speaker: 'Anna',  dutch: 'Een vriendin, hè? Niet mijn vriendin?',                                 spanish: '"Een vriendin", ¿eh? ¿No "mijn vriendin"?' },
          { id: 'm2d6-11', speaker: 'David', dutch: 'Eh… ik bezoek haar oma op dinsdag, ik eet om 6 uur, en ik blijf in Nederland!', spanish: 'Eh… ¡visito a su abuela el martes, ceno a las 6 y me quedo en Países Bajos!' },
          { id: 'm2d6-12', speaker: 'Anna',  dutch: 'Haha! Perfecte zinnen, perfecte klanken. Je bent er bijna.',           spanish: '¡Jaja! Frases perfectas, sonidos perfectos. Ya casi estás.' },
          { id: 'm2d6-13', speaker: 'David', dutch: 'En dat vieren we met een ijsje: buiten, in de tuin!',                  spanish: '¡Y lo celebramos con un helado: fuera, en el jardín!' },
          { id: 'm2d6-14', speaker: 'Anna',  dutch: 'Gezellig! Op naar module 3!',                                           spanish: '¡Qué bien! ¡Vamos a por el módulo 3!' },
        ],
      },
      exercises: [
        { id: 'm2d6q-1', type: 'multiple_choice', prompt: '¿Qué sonido le cuesta a David?', options: ['La ui', 'La ei', 'La ij', 'La g'], correctAnswer: 'La ui', explanation: '"Ik kan de ui niet zeggen".' },
        { id: 'm2d6q-2', type: 'multiple_choice', prompt: '¿A qué se parece el sonido ei/ij en español?', options: ['A "peine"', 'A "puente"', 'A "hueso"', 'A "jarra"'], correctAnswer: 'A "peine"', explanation: 'David dice que suenan casi a español ("Ze klinken bijna Spaans"): es el sonido de "peine".' },
        { id: 'm2d6q-3', type: 'multiple_choice', prompt: '¿Qué se come en el desayuno, "een ei" o "een ui"?', options: ['Een ei', 'Een ui', 'Los dos', 'Ninguno'], correctAnswer: 'Een ei', explanation: 'Ei = huevo. Ui = cebolla. Cambiar el sonido cambia el desayuno entero.' },
        { id: 'm2d6q-4', type: 'multiple_choice', prompt: '¿De dónde sale el sonido "ui" según Anna?', options: ['De la garganta, como si bostezaras', 'De los labios', 'De la nariz', 'De los dientes'], correctAnswer: 'De la garganta, como si bostezaras', explanation: '"Het komt uit je keel, alsof je een beetje gaapt".' },
        { id: 'm2d6q-5', type: 'true_false', prompt: 'David dice "mijn vriendin Anna".', correctAnswer: 'verdadero', explanation: 'Sí lo dice: "Dit is mijn vriendin Anna". Y Anna le corrige enseguida: era "een vriendin", una amiga. Justo la trampa de la lección 1.' },
        { id: 'm2d6q-6', type: 'fill_blank', prompt: 'Wat eet je bij het ___? (el desayuno)', correctAnswer: 'ontbijt', hint: 'la primera comida del día', explanation: 'Het ontbijt = el desayuno. Ontbijten = desayunar.' },
        { id: 'm2d6q-7', type: 'multiple_choice', prompt: '¿Cómo celebran el final del módulo?', options: ['Con un helado en el jardín', 'Con un café', 'Con una cena', 'Con una cerveza'], correctAnswer: 'Con un helado en el jardín', explanation: '"dat vieren we met een ijsje: buiten, in de tuin!"' },
        { id: 'm2d6q-8', type: 'multiple_choice', prompt: '¿Dónde vive la familia de Anna?', options: ['En Groninga', 'En Ámsterdam', 'En Utrecht', 'En Argentina'], correctAnswer: 'En Groninga', explanation: '"Haar familie woont in Groningen".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // ── Opción múltiple ──
        { id: 'm2l6e-1',  type: 'multiple_choice', prompt: '¿Cómo se pronuncian "ei" e "ij"?', options: ['Igual: como el "ei" de "peine"', 'Distinto: ei suave, ij fuerte', 'Como la i española', 'Como "ui"'], correctAnswer: 'Igual: como el "ei" de "peine"', explanation: 'Ei e ij suenan IGUAL; la escritura se memoriza por palabra.' },
        { id: 'm2l6e-2',  type: 'multiple_choice', prompt: '¿Qué tiene de especial el sonido "ui"?', options: ['No existe en español: sale de la garganta', 'Es igual que "ui" en "cuidado"', 'Es una u larga', 'Suena como "oi"'], correctAnswer: 'No existe en español: sale de la garganta', explanation: 'Es EL sonido neerlandés. Solo se aprende escuchando y repitiendo.' },
        { id: 'm2l6e-3',  type: 'multiple_choice', prompt: '¿Qué significa "de huisarts"?', options: ['El médico de cabecera', 'El dentista', 'El vecino', 'El arquitecto'], correctAnswer: 'El médico de cabecera', explanation: 'Huis (casa) + arts (médico): tu médico de siempre. Palabra clave en NL.' },
        { id: 'm2l6e-4',  type: 'multiple_choice', prompt: '"Het ei" y "de ui": ¿cuál es el huevo?', options: ['het ei', 'de ui', 'los dos', 'ninguno'], correctAnswer: 'het ei', explanation: 'Het ei = el huevo · de ui = la cebolla. ¡No los confundas en el súper!' },
        { id: 'm2l6e-5',  type: 'multiple_choice', prompt: '¿Qué significa "blijven"?', options: ['Quedarse', 'Irse', 'Jugar', 'Buscar'], correctAnswer: 'Quedarse', explanation: 'Ik blijf thuis = me quedo en casa.' },
        // ── Verdadero / Falso ──
        { id: 'm2l6e-6',  type: 'true_false', prompt: '"Ei" e "ij" se escriben distinto pero suenan igual.', correctAnswer: 'verdadero', explanation: 'Por eso la escritura se aprende palabra a palabra.' },
        { id: 'm2l6e-7',  type: 'true_false', prompt: 'El sonido "ui" existe también en español.', correctAnswer: 'falso', explanation: 'Es exclusivo del neerlandés: sale desde la garganta.' },
        { id: 'm2l6e-8',  type: 'true_false', prompt: '"Dichtbij" significa lejos.', correctAnswer: 'falso', explanation: 'Dichtbij = cerca. "Mijn huisarts woont dichtbij."' },
        // ── Completar ──
        { id: 'm2l6e-9',  type: 'fill_blank', prompt: 'De kinderen spelen ___. (fuera)', correctAnswer: 'buiten', hint: 'Sonido ui' },
        { id: 'm2l6e-10', type: 'fill_blank', prompt: 'Het ___ zingt mooi. (la chica)', correctAnswer: 'meisje', hint: 'Sonido ei/ij · palabra het' },
        { id: 'm2l6e-11', type: 'fill_blank', prompt: 'Ik ___ thuis vandaag. (quedarse)', correctAnswer: 'blijf', hint: 'blijven → con ik va la raíz' },
        { id: 'm2l6e-12', type: 'fill_blank', prompt: 'Ons huis is ___. (pequeña)', correctAnswer: 'klein', hint: 'Sonido ei' },
        // ── Ordenar frases ──
        { id: 'm2l6e-13', type: 'order_sentence', prompt: 'Ordena: "Mi casa está en Países Bajos."', options: ['Mijn', 'huis', 'is', 'in', 'Nederland'], correctAnswer: 'Mijn huis is in Nederland' },
        { id: 'm2l6e-14', type: 'order_sentence', prompt: 'Ordena: "Mi médico de cabecera vive cerca."', options: ['Mijn', 'huisarts', 'woont', 'dichtbij'], correctAnswer: 'Mijn huisarts woont dichtbij' },
        // ── Sopa de letras ──
        { id: 'm2l6e-15', type: 'word_scramble', prompt: '¿Cómo se dice "el jardín"?', correctAnswer: 'tuin', hint: 'de …' },
        { id: 'm2l6e-16', type: 'word_scramble', prompt: '¿Cómo se dice "quedarse"?', correctAnswer: 'blijven' },
        // ── Letras que faltan ──
        { id: 'm2l6e-17', type: 'letter_dash', prompt: 'Completa: "fuera"', correctAnswer: 'buiten', hint: 'De kinderen spelen …' },
        { id: 'm2l6e-18', type: 'letter_dash', prompt: 'Completa: "el médico de cabecera"', correctAnswer: 'huisarts', hint: 'de … (casa + médico)' },
        // ── Unir parejas ──
        { id: 'm2l6e-19', type: 'match_pairs', prompt: 'Une cada palabra con su traducción (sonido ei/ij)', correctAnswer: '', pairs: [
          { left: 'klein', right: 'pequeño' },
          { left: 'eigen', right: 'propio' },
          { left: 'het meisje', right: 'la chica' },
          { left: 'blijven', right: 'quedarse' },
          { left: 'het ei', right: 'el huevo' },
          { left: 'het ijs', right: 'el helado' },
        ] },
        { id: 'm2l6e-20', type: 'match_pairs', prompt: 'Une cada palabra con su traducción (sonido ui)', correctAnswer: '', pairs: [
          { left: 'het huis', right: 'la casa' },
          { left: 'buiten', right: 'fuera' },
          { left: 'de tuin', right: 'el jardín' },
          { left: 'de huisarts', right: 'el médico de cabecera' },
          { left: 'dichtbij', right: 'cerca' },
        ] },
        // ── Emoji ──
        { id: 'm2l6e-21', type: 'emoji_choice', prompt: '¿Qué emoji representa "de tuin"?', options: ['🌷', '🏠', '🥚', '🍦'], correctAnswer: '🌷', explanation: '"De tuin" = el jardín (¡con tulipanes, claro!).' },
        { id: 'm2l6e-22', type: 'emoji_choice', prompt: '¿Qué emoji representa "het ei"?', options: ['🥚', '🧅', '🍦', '👧'], correctAnswer: '🥚', explanation: 'Het ei = el huevo (¡la cebolla es "de ui"!).' },
        // ── El intruso ──
        { id: 'm2l6e-23', type: 'odd_one_out', prompt: '¿Cuál NO lleva el sonido ui?', options: ['huis', 'tuin', 'buiten', 'klein'], correctAnswer: 'klein', explanation: 'Klein lleva ei; huis, tuin y buiten llevan ui.' },
        { id: 'm2l6e-24', type: 'odd_one_out', prompt: '¿Cuál NO lleva el sonido ei/ij?', options: ['meisje', 'blijven', 'eigen', 'huisarts'], correctAnswer: 'huisarts', explanation: 'Huisarts lleva ui; los otros llevan ei/ij.' },
        // ── Escribir ──
        { id: 'm2l6e-25', type: 'write_answer', prompt: 'Escribe en neerlandés: "El jardín es bonito"', correctAnswer: 'De tuin is mooi', hint: 'Sin punto final' },
        { id: 'm2l6e-26', type: 'write_answer', prompt: '¿"Ei" o "ui"? Escribe la palabra para EL HUEVO', correctAnswer: 'ei', hint: 'La cebolla es la otra' },
        // ── Escuchar (el corazón de esta lección) ──
        { id: 'm2l6e-27', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "huis"', options: ['huis', 'hees', 'hais', 'hoos'], correctAnswer: 'huis' },
        { id: 'm2l6e-28', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "klein"', options: ['klein', 'kloon', 'kluin', 'kleun'], correctAnswer: 'klein' },
        { id: 'm2l6e-29', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "buiten"', options: ['buiten', 'beten', 'boten', 'bijten'], correctAnswer: 'buiten' },
        { id: 'm2l6e-30', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn huisarts woont dichtbij"', options: ['Mi', 'médico', 'de', 'cabecera', 'vive', 'cerca', 'lejos'], correctAnswer: 'Mi médico de cabecera vive cerca' },
        // ── Gran repaso del módulo ──
        { id: 'm2l6e-31', type: 'multiple_choice', prompt: 'REPASO: "Estos son nuestros padres" es…', options: ['Dit zijn onze ouders.', 'Dit is onze ouders.', 'Dit zijn ons ouders.', 'Deze zijn onze ouders.'], correctAnswer: 'Dit zijn onze ouders.', explanation: 'Varias personas → dit zijn; plural → onze (lecciones 1 y 4).' },
        { id: 'm2l6e-32', type: 'fill_blank', prompt: 'REPASO: Ik bezoek mijn oma ___ zondag ___ 3 uur.', correctAnswer: 'op om', hint: 'Día y hora (lecciones 3 y 5)', explanation: 'Día → op · hora → om.' },
        { id: 'm2l6e-33', type: 'multiple_choice', prompt: 'REPASO: ¿cuál es la frase-tren correcta?', options: ['Mijn zus woont in Madrid.', 'Mijn zus in Madrid woont.', 'Woont mijn zus in Madrid.', 'In Madrid mijn zus woont.'], correctAnswer: 'Mijn zus woont in Madrid.', explanation: 'S + V(2º) + Resto (lección 2).' },
        { id: 'm2l6e-34', type: 'true_false', prompt: 'REPASO: "haar familie" es la familia de él.', correctAnswer: 'falso', explanation: 'Haar = de ella; zijn = de él (lección 4).' },
        { id: 'm2l6e-35', type: 'listen_translate', prompt: 'Escucha y traduce: "Ons huis is klein"', options: ['Nuestra', 'casa', 'es', 'pequeña', 'grande', 'jardín', 'Nuestro'], correctAnswer: 'Nuestra casa es pequeña' },
        { id: 'm2l6e-36', type: 'listen_translate', prompt: 'Escucha y traduce: "De kinderen spelen buiten"', options: ['Los', 'niños', 'juegan', 'fuera', 'dentro', 'comen', 'Las'], correctAnswer: 'Los niños juegan fuera' },
        { id: 'm2l6e-37', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik eet een ei bij het ontbijt"', options: ['Como', 'un', 'huevo', 'en', 'el', 'desayuno', 'cebolla', 'almuerzo', 'bebo'], correctAnswer: 'Como un huevo en el desayuno' },
        { id: 'm2l6e-38', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik blijf thuis vandaag"', options: ['Hoy', 'me', 'quedo', 'en', 'casa', 'salgo', 'mañana', 'trabajo'], correctAnswer: 'Hoy me quedo en casa', alsoAccept: ['Me quedo en casa hoy'] },
        // ── Del pack de ejercicios del profe (parte final: el gran repaso del módulo) ──
        { id: 'm2l6e-39', type: 'match_pairs', prompt: 'REPASO: al neerlandés, con su artículo', correctAnswer: '', pairs: [
          { left: 'la madre', right: 'de moeder' },
          { left: 'el hermano', right: 'de broer' },
          { left: 'la casa', right: 'het huis' },
          { left: 'el trabajo', right: 'het werk' },
          { left: 'los hijos', right: 'de kinderen' },
          { left: 'la amiga', right: 'de vriendin' },
        ] },
        { id: 'm2l6e-40', type: 'order_sentence', prompt: 'REPASO: "Comemos juntos el domingo"', options: ['Wij', 'eten', 'samen', 'op zondag'], correctAnswer: 'Wij eten samen op zondag', alsoAccept: ['Wij eten op zondag samen'] },
        { id: 'm2l6e-41', type: 'fill_blank', prompt: 'REPASO: Ik ___ (hebben) een vriend.', correctAnswer: 'heb', hint: 'hebben con ik' },
        { id: 'm2l6e-42', type: 'fill_blank', prompt: 'REPASO: Mijn broer ___ (studeren) in Amsterdam.', correctAnswer: 'studeert', hint: 'raíz + t' },
        { id: 'm2l6e-43', type: 'fill_blank', prompt: 'REPASO: Dit is ___ vader. (su padre, de ella)', correctAnswer: 'haar' },
        { id: 'm2l6e-44', type: 'fill_blank', prompt: 'REPASO: Dit is ___ broer. (su hermano, de él)', correctAnswer: 'zijn' },
        { id: 'm2l6e-45', type: 'multiple_choice', prompt: 'REPASO: Corrige "Dit zijn ons ouders"', options: ['Dit zijn onze ouders', 'Dit zijn ons ouders', 'Dit is onze ouders', 'Dit is ons ouders'], correctAnswer: 'Dit zijn onze ouders', explanation: 'Plural → onze, y dit zijn.' },
        { id: 'm2l6e-46', type: 'multiple_choice', prompt: 'REPASO: Corrige "Dit is de moeder mijn"', options: ['Dit is mijn moeder', 'Dit is de mijn moeder', 'Dit is moeder mijn', 'Dit mijn moeder is'], correctAnswer: 'Dit is mijn moeder', explanation: 'Posesivo delante, y sin artículo.' },
        { id: 'm2l6e-47', type: 'fill_blank', prompt: 'REPASO: Mijn moeder is jarig ___ mei.', correctAnswer: 'in', hint: 'meses' },
        { id: 'm2l6e-48', type: 'write_answer', prompt: 'REPASO: Escribe "Veo a mi familia mañana"', correctAnswer: 'Ik zie mijn familie morgen', alsoAccept: ['Ik zie morgen mijn familie', 'Morgen zie ik mijn familie'], hint: 'Sujeto + verbo + resto + tiempo' },
      ],
    },
    { type: 'review' },
  ],
};

const m2_extra1: Lesson = {
  id: 'm2-extra-maanden',
  moduleId: 'familie-vrienden',
  title: 'Extra | Maanden van het jaar',
  subtitle: 'Los meses del año',
  order: 1,
  isExtra: true,
  learningObjective: 'Conocer y usar los meses del año en neerlandés',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de los meses.
      //
      // Los meses se parecen tanto al español que el alumno los da por sabidos
      // y luego falla en las dos cosas que no se parecen: que van en
      // minúscula y que juni y juli suenan casi igual. El resumen va a eso.
      type: 'summary',
      title: 'Maanden van het jaar',
      intro: 'Los doce meses se parecen mucho al español, así que esta lección se aprende rápido. Lo que cuesta son dos detalles pequeños que fallan justo cuando das una fecha por teléfono.',
      objectives: [
        'Decir en qué mes pasa algo',
        'Escribirlos como se escriben aquí',
        'No confundir juni con juli',
      ],
      sections: [
        {
          heading: '📅 Con IN, siempre',
          body: 'Para el mes se usa **in**, y no cambia nunca: *in maart*, *in september*. Para el día es *op* y para la hora es *om*, pero eso ya es otra lección.',
          items: [
            { nl: 'Mijn verjaardag is in maart.', es: 'Mi cumpleaños es en marzo.' },
            { nl: 'Ik ga in augustus op vakantie.', es: 'Me voy de vacaciones en agosto.' },
            { nl: 'In welke maand ben jij geboren?', es: '¿En qué mes naciste?' },
          ],
        },
        {
          heading: '✍️ Todos en minúscula',
          body: 'En neerlandés los meses **se escriben con minúscula**: *januari*, *maart*, *december*. Ojo si sabes inglés, porque ahí van con mayúscula y la mano se va sola. Lo mismo pasa con los días de la semana.',
        },
        {
          heading: '⚠️ Juni y juli',
          body: 'Suenan casi igual, y aquí eso no es una curiosidad: es una cita perdida. Por teléfono hay quien los separa a propósito diciendo *juno* y *julei*, para que no haya duda. Si te dan una fecha y no lo tienes claro, pregunta.',
          items: [
            { nl: 'juni', es: 'junio' },
            { nl: 'juli', es: 'julio' },
          ],
        },
        {
          heading: '🌞 Las estaciones, de propina',
          items: [
            { nl: 'de lente', es: 'la primavera' },
            { nl: 'de zomer', es: 'el verano (juni, juli, augustus)' },
            { nl: 'de herfst', es: 'el otoño' },
            { nl: 'de winter', es: 'el invierno' },
          ],
        },
      ],
      tip: 'El año escolar de aquí va **van september tot juni**, y casi todo el país coge vacaciones en julio o agosto. Si te sitúas en ese calendario, los meses dejan de ser una lista y pasan a ser fechas que significan algo.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'januari', dutch: 'januari', spanish: 'enero', article: null, emoji: '❄️', color: '#1D0084', exampleNl: 'In januari is het erg koud.', exampleEs: 'En enero hace mucho frío.', category: 'maanden', difficulty: 'A0' },
        { id: 'februari', dutch: 'februari', spanish: 'febrero', article: null, emoji: '💝', color: '#025dc7', exampleNl: 'Valentijnsdag is in februari.', exampleEs: 'San Valentín es en febrero.', category: 'maanden', difficulty: 'A0' },
        { id: 'maart', dutch: 'maart', spanish: 'marzo', article: null, emoji: '🌷', color: '#0b4db5', exampleNl: 'De lente begint in maart.', exampleEs: 'La primavera empieza en marzo.', category: 'maanden', difficulty: 'A0' },
        { id: 'april', dutch: 'april', spanish: 'abril', article: null, emoji: '🌸', color: '#0a3d9e', exampleNl: 'In april bloeien de tulpen.', exampleEs: 'En abril florecen los tulipanes.', category: 'maanden', difficulty: 'A0' },
        { id: 'mei', dutch: 'mei', spanish: 'mayo', article: null, emoji: '☀️', color: '#1440a0', exampleNl: 'Moederdag is in mei.', exampleEs: 'El Día de la Madre es en mayo.', category: 'maanden', difficulty: 'A0' },
        { id: 'juni', dutch: 'juni', spanish: 'junio', article: null, emoji: '🌻', color: '#0d5bbf', exampleNl: 'In juni begint de zomer.', exampleEs: 'En junio empieza el verano.', category: 'maanden', difficulty: 'A0' },
        { id: 'juli', dutch: 'juli', spanish: 'julio', article: null, emoji: '🏖️', color: '#1D0084', exampleNl: 'In juli ga ik op vakantie.', exampleEs: 'En julio me voy de vacaciones.', category: 'maanden', difficulty: 'A0' },
        { id: 'augustus', dutch: 'augustus', spanish: 'agosto', article: null, emoji: '🌞', color: '#025dc7', exampleNl: 'Augustus is de warmste maand.', exampleEs: 'Agosto es el mes más cálido.', category: 'maanden', difficulty: 'A0' },
        { id: 'september', dutch: 'september', spanish: 'septiembre', article: null, emoji: '🍂', color: '#0b4db5', exampleNl: 'Het nieuwe schooljaar begint in september.', exampleEs: 'El nuevo curso escolar empieza en septiembre.', category: 'maanden', difficulty: 'A0' },
        { id: 'oktober', dutch: 'oktober', spanish: 'octubre', article: null, emoji: '🎃', color: '#0a3d9e', exampleNl: 'In oktober valt het eerste blad.', exampleEs: 'En octubre caen las primeras hojas.', category: 'maanden', difficulty: 'A0' },
        { id: 'november', dutch: 'november', spanish: 'noviembre', article: null, emoji: '🍁', color: '#1440a0', exampleNl: 'November is een grijze maand.', exampleEs: 'Noviembre es un mes gris.', category: 'maanden', difficulty: 'A0' },
        { id: 'december', dutch: 'december', spanish: 'diciembre', article: null, emoji: '🎄', color: '#0d5bbf', exampleNl: 'In december vieren we Sinterklaas en Kerst.', exampleEs: 'En diciembre celebramos San Nicolás y Navidad.', category: 'maanden', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'pmnd-1', dutch: 'In welke maand ben jij geboren?', spanish: '¿En qué mes naciste?', context: 'Cumpleaños' },
        { id: 'pmnd-2', dutch: 'Mijn verjaardag is in maart.', spanish: 'Mi cumpleaños es en marzo.', context: 'Cumpleaños' },
        { id: 'pmnd-3', dutch: 'In de zomer (juni, juli, augustus) is het warm.', spanish: 'En verano (junio, julio, agosto) hace calor.', context: 'Estaciones' },
        { id: 'pmnd-4', dutch: 'Het schooljaar loopt van september tot juni.', spanish: 'El año escolar va de septiembre a junio.', context: 'Calendario escolar' },
        { id: 'pmnd-5', dutch: 'We zijn nu in de maand maart.', spanish: 'Estamos ahora en el mes de marzo.', context: 'Mes actual' },
      ],
    },
    {
      // Los ejercicios de antes no medían neerlandés: "¿Cuál es el cuarto mes
      // del año?" con maart/april/mei/juni se acierta sabiendo contar en
      // español, "Augustus en español es:" es un cognado del cien por cien, y
      // "¿en qué mes empiezan las vacaciones de verano?" era una pregunta de
      // cultura general (y encima mal: aquí empiezan en julio, escalonadas).
      //
      // Los meses neerlandeses son transparentes para un español, así que
      // ELEGIR entre meses nunca prueba nada. Lo que sí cuesta es justo lo que
      // explica el resumen de esta lección: la preposición (in), la minúscula,
      // y que juni y juli suenan igual. Los ejercicios van a eso ahora.
      type: 'practice',
      exercises: [
        // ── Lo que de verdad se confunde: de oído ──
        { id: 'emnd-1', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "juni"', options: ['juni', 'juli', 'januari', 'juno'], correctAnswer: 'juni', explanation: 'Juni y juli suenan casi igual. Por teléfono, si no lo tienes claro, pregunta: es una cita perdida.' },
        { id: 'emnd-2', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "juli"', options: ['juli', 'juni', 'juillet', 'julei'], correctAnswer: 'juli' },
        { id: 'emnd-3', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "februari"', options: ['februari', 'januari', 'februaria', 'februar'], correctAnswer: 'februari' },
        { id: 'emnd-4', type: 'listen_and_choose', prompt: 'Escucha y elige lo que oyes: "maart"', options: ['maart', 'maandag', 'markt', 'mart'], correctAnswer: 'maart', explanation: 'Maart (marzo) y maandag (lunes) empiezan igual. Uno es un mes y el otro un día.' },
        // ── La preposición, que es lo que enseña el resumen ──
        { id: 'emnd-5', type: 'fill_blank', prompt: 'Mijn verjaardag is ___ mei. (preposición de mes)', correctAnswer: 'in', hint: 'los meses van todos con la misma', explanation: 'Mes → in. Día → op. Hora → om.' },
        { id: 'emnd-6', type: 'multiple_choice', prompt: '¿Cuál de estas tres frases está bien?', options: ['Ik ga in augustus op vakantie', 'Ik ga op augustus op vakantie', 'Ik ga om augustus op vakantie', 'Ik ga augustus op vakantie'], correctAnswer: 'Ik ga in augustus op vakantie', explanation: 'Con meses siempre in. "Op" es para los días y "om" para las horas.' },
        // ── La minúscula ──
        { id: 'emnd-7', type: 'multiple_choice', prompt: '¿Cómo se escribe bien?', options: ['Ik ben in januari geboren', 'Ik ben in Januari geboren', 'Ik ben in JANUARI geboren', 'Ik ben In januari geboren'], correctAnswer: 'Ik ben in januari geboren', explanation: 'En neerlandés los meses van en minúscula. En inglés no, y de ahí viene el fallo.' },
        // ── Escribirlos: donde se ve si de verdad los sabes ──
        { id: 'emnd-8', type: 'letter_dash', prompt: 'Completa el mes: octubre', correctAnswer: 'oktober', hint: 'Ojo: aquí va con k' },
        { id: 'emnd-9', type: 'letter_dash', prompt: 'Completa el mes: febrero', correctAnswer: 'februari', hint: 'Acaba en -ari, como januari' },
        { id: 'emnd-10', type: 'fill_blank', prompt: 'De lente begint in ___. (marzo)', correctAnswer: 'maart', hint: 'dos aes' },
        { id: 'emnd-11', type: 'fill_blank', prompt: 'In ___ vieren we Kerst. (diciembre)', correctAnswer: 'december', hint: 'como en español pero sin la i' },
        { id: 'emnd-12', type: 'write_answer', prompt: 'Escribe en neerlandés: "Me voy de vacaciones en julio"', correctAnswer: 'Ik ga in juli op vakantie', alsoAccept: ['Ik ga op vakantie in juli', 'In juli ga ik op vakantie'], hint: 'irse de vacaciones = op vakantie gaan · ¿dónde va el verbo?' },
      ],
    },
    { type: 'review' },
  ],
};

const m2_extra2: Lesson = {
  id: 'm2-extra-dagen',
  moduleId: 'familie-vrienden',
  title: 'Extra | Dagen van de week',
  subtitle: 'Los días de la semana',
  order: 2,
  isExtra: true,
  learningObjective: 'Conocer los días de la semana y usarlos en contexto',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de los días.
      //
      // Dos cosas que no se ven en la lista: que "op maandag" es todos los
      // lunes y "maandag" a secas es el lunes que viene, y que los días que se
      // confunden se confunden POR EL SONIDO, no por el significado. Lo demás
      // son siete palabras acabadas en -dag.
      type: 'summary',
      title: 'Dagen van de week',
      intro: 'Los siete acaban en -dag, así que la lista es fácil. Lo que hay que saber es cuándo lleva op delante y cuándo no, porque eso cambia lo que estás diciendo.',
      objectives: [
        'Decir qué día es y qué día haces algo',
        'Distinguir de oído los que suenan parecido',
        'Saber cuándo va op y cuándo no',
      ],
      sections: [
        {
          heading: '📆 Los siete, y la semana',
          items: [
            { nl: 'maandag · dinsdag · woensdag', es: 'lunes · martes · miércoles' },
            { nl: 'donderdag · vrijdag', es: 'jueves · viernes' },
            { nl: 'zaterdag · zondag', es: 'sábado · domingo' },
            { nl: 'het weekend · de werkweek', es: 'el fin de semana · la semana laboral' },
          ],
        },
        {
          heading: '🔑 Op maandag no es lo mismo que maandag',
          body: 'Con **op** delante se suele entender como lo que haces **todos los lunes**, tu costumbre. Sin **op**, se entiende **el lunes que viene**, un día concreto. No es una ley de hierro —el contexto manda— pero es lo que va a entender quien te escuche.',
          items: [
            { nl: 'Op maandag werk ik thuis.', es: 'Los lunes trabajo en casa. (siempre)' },
            { nl: 'Maandag werk ik thuis.', es: 'El lunes trabajo en casa. (este lunes)' },
            { nl: 'Welke dag is het vandaag?', es: '¿Qué día es hoy?' },
          ],
        },
        {
          heading: '👂 Los que se confunden',
          body: 'No se confunden por el significado, se confunden porque **suenan parecido**. Estos son los tres pares que hay que oír con cuidado. Y ojo con **maart** (marzo), que empieza igual que maandag y es un mes.',
          items: [
            { nl: 'dinsdag / donderdag', es: 'martes / jueves: donderdag tiene una sílaba más' },
            { nl: 'zaterdag / zondag', es: 'sábado / domingo: zaterdag es el largo' },
            { nl: 'woensdag', es: 'miércoles: se dice más corto de lo que se escribe' },
          ],
        },
        {
          heading: '🇳🇱 Dos días con nombre propio',
          body: 'La **woensdagmiddag** es media tarde libre para muchos niños en el colegio, así que los miércoles por la tarde la ciudad está llena de críos. Y el **vrijmibo** (de *vrijdagmiddagborrel*) es la caña del viernes por la tarde con los compañeros de trabajo: si te invitan, es que ya eres del equipo.',
        },
      ],
      tip: 'Los días van en minúscula, igual que los meses: *op maandag*, nunca *op Maandag*.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'maandag', dutch: 'maandag', spanish: 'lunes', article: null, emoji: '😐', color: '#1D0084', exampleNl: 'Op maandag begin ik de werkweek.', exampleEs: 'El lunes empiezo la semana laboral.', category: 'dagen', difficulty: 'A0' },
        { id: 'dinsdag', dutch: 'dinsdag', spanish: 'martes', article: null, emoji: '📝', color: '#025dc7', exampleNl: 'Op dinsdag heb ik een vergadering.', exampleEs: 'El martes tengo una reunión.', category: 'dagen', difficulty: 'A0' },
        { id: 'woensdag', dutch: 'woensdag', spanish: 'miércoles', article: null, emoji: '📚', color: '#0b4db5', exampleNl: 'Op woensdag ga ik naar de les.', exampleEs: 'El miércoles voy a clase.', category: 'dagen', difficulty: 'A0' },
        { id: 'donderdag', dutch: 'donderdag', spanish: 'jueves', article: null, emoji: '☕', color: '#0a3d9e', exampleNl: 'Op donderdag werk ik vanuit huis.', exampleEs: 'El jueves trabajo desde casa.', category: 'dagen', difficulty: 'A0' },
        { id: 'vrijdag', dutch: 'vrijdag', spanish: 'viernes', article: null, emoji: '🎉', color: '#1440a0', exampleNl: 'Vrijdag is mijn favoriete dag!', exampleEs: 'El viernes es mi día favorito.', category: 'dagen', difficulty: 'A0' },
        { id: 'zaterdag', dutch: 'zaterdag', spanish: 'sábado', article: null, emoji: '🛒', color: '#0d5bbf', exampleNl: 'Op zaterdag ga ik naar de markt.', exampleEs: 'El sábado voy al mercado.', category: 'dagen', difficulty: 'A0' },
        { id: 'zondag', dutch: 'zondag', spanish: 'domingo', article: null, emoji: '😴', color: '#1D0084', exampleNl: 'Op zondag slaap ik uit.', exampleEs: 'El domingo duermo hasta tarde.', category: 'dagen', difficulty: 'A0' },
        { id: 'weekend', dutch: 'het weekend', spanish: 'el fin de semana', article: 'het', emoji: '🏖️', color: '#025dc7', exampleNl: 'In het weekend ontspan ik.', exampleEs: 'El fin de semana me relajo.', category: 'dagen', difficulty: 'A0' },
        { id: 'werkweek', dutch: 'de werkweek', spanish: 'la semana laboral', article: 'de', emoji: '💼', color: '#0b4db5', exampleNl: 'De werkweek loopt van maandag tot vrijdag.', exampleEs: 'La semana laboral va de lunes a viernes.', category: 'dagen', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'pdag-1', dutch: 'Welke dag is het vandaag?', spanish: '¿Qué día es hoy?', context: 'Preguntar el día' },
        { id: 'pdag-2', dutch: 'Vandaag is het dinsdag.', spanish: 'Hoy es martes.', context: 'Decir el día' },
        { id: 'pdag-3', dutch: 'Op vrijdag gaan we altijd uit eten.', spanish: 'Los viernes siempre salimos a cenar.', context: 'Rutina semanal' },
        { id: 'pdag-4', dutch: 'De werkweek loopt van maandag tot vrijdag.', spanish: 'La semana laboral va de lunes a viernes.', context: 'Horario' },
        { id: 'pdag-5', dutch: 'In het weekend slaap ik altijd uit.', spanish: 'El fin de semana siempre duermo hasta tarde.', context: 'Fin de semana' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'edag-1', type: 'multiple_choice', prompt: '¿Cómo se dice "miércoles" en neerlandés?', options: ['dinsdag', 'donderdag', 'woensdag', 'vrijdag'], correctAnswer: 'woensdag' },
        { id: 'edag-2', type: 'fill_blank', prompt: 'Op ___ gaan we altijd uit eten. (viernes)', correctAnswer: 'vrijdag' },
        { id: 'edag-3', type: 'multiple_choice', prompt: '"Zondag" significa:', options: ['sábado', 'domingo', 'viernes', 'lunes'], correctAnswer: 'domingo' },
        { id: 'edag-4', type: 'order_sentence', prompt: 'Ordena: "El fin de semana me relajo."', options: ['In', 'het', 'weekend', 'ontspan', 'ik'], correctAnswer: 'In het weekend ontspan ik' },
        { id: 'edag-5', type: 'multiple_choice', prompt: '¿Qué día viene después de "donderdag"?', options: ['maandag', 'woensdag', 'vrijdag', 'zaterdag'], correctAnswer: 'vrijdag' },
      ],
    },
    { type: 'review' },
  ],
};

const m2_extra3: Lesson = {
  id: 'm2-extra-routines',
  moduleId: 'familie-vrienden',
  title: 'Extra | Dagelijkse routines',
  subtitle: 'Rutinas diarias',
  order: 3,
  isExtra: true,
  learningObjective: 'Describir las actividades de tu día a día en neerlandés',
  estimatedMinutes: 10,
  blocks: [
    {
      // Resumen de la extra de rutinas.
      //
      // Es la primera vez que el alumno se topa de frente con los verbos
      // separables, porque medio vocabulario de esta lección lo es: opstaan,
      // thuiskomen, uitslapen. Si no se le avisa, escribe "ik opsta" y nadie
      // le entiende. Eso es lo que explica el resumen; la lista de actividades
      // se aprende sola.
      type: 'summary',
      title: 'Dagelijkse routines',
      intro: 'Contar tu día es de lo primero que te van a pedir, en clase y fuera. Y es la lección donde aparecen los verbos que se parten en dos, que es lo que hay que entender antes de empezar.',
      objectives: [
        'Contar tu día de principio a fin',
        'Partir bien los verbos separables',
        'Decir a qué hora haces cada cosa',
      ],
      sections: [
        {
          heading: '✂️ Los verbos que se parten',
          body: 'Varios verbos de esta lección llevan una piececita delante: **op**staan, **thuis**komen, **uit**slapen. Al usarlos en una frase, esa pieza **se va al final**. No es un capricho: es como funciona medio neerlandés.',
          items: [
            { nl: 'opstaan → Ik sta om zes uur op.', es: 'levantarse → Me levanto a las seis.' },
            { nl: 'thuiskomen → Ik kom om zes uur thuis.', es: 'llegar a casa → Llego a casa a las seis.' },
            { nl: 'uitslapen → In het weekend slaap ik uit.', es: 'dormir hasta tarde → El finde duermo hasta tarde.' },
            { nl: 'Hoe laat sta jij op?', es: '¿A qué hora te levantas? (op, al final)' },
          ],
        },
        {
          heading: '🔁 Y los que no se parten',
          body: 'La mayoría son normales y no tienen truco. Estos se usan tal cual.',
          items: [
            { nl: 'douchen · ontbijten · lunchen', es: 'ducharse · desayunar · comer' },
            { nl: 'koken · lezen · sporten · slapen', es: 'cocinar · leer · hacer deporte · dormir' },
            { nl: 'televisie kijken → Ik kijk televisie.', es: 'ver la tele → Veo la tele. (nunca "ik televisie kijk")' },
          ],
        },
        {
          heading: '🚂 Si empiezas por la hora, el verbo no se mueve',
          body: 'El verbo se queda **en segundo lugar** pase lo que pase, así que si pones el tiempo delante, el sujeto salta detrás del verbo. Es la frase-tren de siempre.',
          items: [
            { nl: 'Ik sport na het werk.', es: 'Hago deporte después del trabajo.' },
            { nl: 'Na het werk sport ik.', es: 'Después del trabajo hago deporte. (sport ik, no ik sport)' },
            { nl: "'s Ochtends douche ik.", es: 'Por la mañana me ducho.' },
          ],
        },
        {
          heading: '🗣️ Tu día en cinco frases',
          body: 'Con esto ya puedes contarlo entero. Cambia las horas y ya es tuyo.',
          items: [
            { nl: 'Ik sta om zeven uur op.', es: 'Me levanto a las siete.' },
            { nl: 'Ik ontbijt en dan ga ik naar het werk.', es: 'Desayuno y luego voy al trabajo.' },
            { nl: "Ik lunch om twaalf uur.", es: 'Como a las doce.' },
            { nl: 'Na het werk kook ik.', es: 'Después del trabajo cocino.' },
            { nl: 'Ik ga om elf uur naar bed.', es: 'Me voy a la cama a las once.' },
          ],
        },
      ],
      tip: 'Prueba a contar tu día de ayer en voz alta, entero, aunque te salga lento. Es el ejercicio que más rinde de toda la formación, porque es exactamente lo que te van a preguntar.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'opstaan', dutch: 'opstaan', spanish: 'levantarse', article: null, emoji: '🛏️', color: '#1D0084', exampleNl: 'Ik sta om zeven uur op.', exampleEs: 'Me levanto a las siete.', category: 'routine', difficulty: 'A0' },
        { id: 'douchen', dutch: 'douchen', spanish: 'ducharse', article: null, emoji: '🚿', color: '#025dc7', exampleNl: 'Ik douche elke ochtend.', exampleEs: 'Me ducho cada mañana.', category: 'routine', difficulty: 'A0' },
        { id: 'ontbijten', dutch: 'ontbijten', spanish: 'desayunar', article: null, emoji: '🍳', color: '#0b4db5', exampleNl: 'Ik ontbijt om half acht.', exampleEs: 'Desayuno a las siete y media.', category: 'routine', difficulty: 'A0' },
        { id: 'naar-werk', dutch: 'naar het werk gaan', spanish: 'ir al trabajo', article: null, emoji: '🚇', color: '#0a3d9e', exampleNl: 'Ik ga om acht uur naar het werk.', exampleEs: 'Voy al trabajo a las ocho.', category: 'routine', difficulty: 'A0' },
        { id: 'lunchen', dutch: 'lunchen', spanish: 'comer (al mediodía)', article: null, emoji: '🥗', color: '#1440a0', exampleNl: 'Ik lunch met collega\'s.', exampleEs: 'Como con compañeros de trabajo.', category: 'routine', difficulty: 'A0' },
        { id: 'thuiskomen', dutch: 'thuiskomen', spanish: 'llegar a casa', article: null, emoji: '🏠', color: '#0d5bbf', exampleNl: 'Ik kom om zes uur thuis.', exampleEs: 'Llego a casa a las seis.', category: 'routine', difficulty: 'A0' },
        { id: 'koken', dutch: 'koken', spanish: 'cocinar', article: null, emoji: '🍳', color: '#1D0084', exampleNl: 'Ik kook elke avond.', exampleEs: 'Cocino cada noche.', category: 'routine', difficulty: 'A0' },
        { id: 'avondeten', dutch: 'het avondeten', spanish: 'la cena', article: 'het', emoji: '🍽️', color: '#025dc7', exampleNl: "Wij eten om zeven uur 's avonds.", exampleEs: 'Cenamos a las siete.', category: 'routine', difficulty: 'A0' },
        { id: 'televisie', dutch: 'televisie kijken', spanish: 'ver la televisión', article: null, emoji: '📺', color: '#0b4db5', exampleNl: 'Na het eten kijk ik televisie.', exampleEs: 'Después de cenar veo la televisión.', category: 'routine', difficulty: 'A0' },
        { id: 'lezen2', dutch: 'lezen', spanish: 'leer', article: null, emoji: '📖', color: '#0a3d9e', exampleNl: 'Voor het slapen lees ik een boek.', exampleEs: 'Antes de dormir leo un libro.', category: 'routine', difficulty: 'A0' },
        { id: 'slapen', dutch: 'slapen', spanish: 'dormir', article: null, emoji: '😴', color: '#1440a0', exampleNl: 'Ik slaap acht uur per nacht.', exampleEs: 'Duermo ocho horas por noche.', category: 'routine', difficulty: 'A0' },
        { id: 'sporten', dutch: 'sporten', spanish: 'hacer deporte', article: null, emoji: '🏃', color: '#0d5bbf', exampleNl: 'Ik sport drie keer per week.', exampleEs: 'Hago deporte tres veces a la semana.', category: 'routine', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'prou-1', dutch: 'Hoe laat sta jij op?', spanish: '¿A qué hora te levantas?', context: 'Rutina matutina' },
        { id: 'prou-2', dutch: 'Ik sta altijd vroeg op, om zes uur.', spanish: 'Siempre me levanto temprano, a las seis.', context: 'Rutina matutina' },
        { id: 'prou-3', dutch: 'Na het werk sport ik een uur.', spanish: 'Después del trabajo hago deporte una hora.', context: 'Rutina vespertina' },
        { id: 'prou-4', dutch: 'Ik kook graag, dus ik maak elke avond zelf eten.', spanish: 'Me gusta cocinar, así que cada noche preparo la comida yo mismo.', context: 'Rutina' },
        { id: 'prou-5', dutch: 'Ik ga om tien uur naar bed.', spanish: 'Me voy a la cama a las diez.', context: 'Rutina nocturna' },
        { id: 'prou-6', dutch: 'In het weekend slaap ik graag een beetje langer.', spanish: 'El fin de semana me gusta dormir un poco más.', context: 'Fin de semana' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'erou-1', type: 'multiple_choice', prompt: '¿Cómo se dice "ducharse" en neerlandés?', options: ['koken', 'douchen', 'sporten', 'slapen'], correctAnswer: 'douchen' },
        { id: 'erou-2', type: 'fill_blank', prompt: 'Ik ___ om zeven uur op. (levantarse)', correctAnswer: 'sta', hint: 'opstaan (verbo separable)' },
        { id: 'erou-3', type: 'order_sentence', prompt: 'Ordena: "Después de cenar veo la televisión."', options: ['Na', 'het', 'avondeten', 'kijk', 'ik', 'televisie'], correctAnswer: 'Na het avondeten kijk ik televisie' },
        { id: 'erou-4', type: 'multiple_choice', prompt: '"Ontbijten" significa:', options: ['cocinar', 'cenar', 'desayunar', 'almorzar'], correctAnswer: 'desayunar' },
        { id: 'erou-5', type: 'fill_blank', prompt: 'Ik ___ drie keer per week. (hacer deporte)', correctAnswer: 'sport', hint: 'sporten' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN
───────────────────────────────────────────────────────────────────────────── */

const m3_les1: Lesson = {
  id: 'm3-les-1-eten-en-drinken',
  moduleId: 'boodschappen',
  title: 'Les 1 — Eten en drinken',
  subtitle: 'Comida y bebida',
  order: 1,
  learningObjective: 'Nombrar alimentos y bebidas básicos y pedir en un café o restaurante',
  estimatedMinutes: 20,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Eten en drinken — lo básico',
      intro: 'En esta lección aprendes el vocabulario más usado de comida y bebida, las tres comidas del día, las palabras del supermercado y cómo preguntar dónde está algo.',
      objectives: [
        'Usar las palabras más comunes de comida y bebida',
        'Nombrar las tres comidas principales (ontbijt, lunch, avondeten)',
        'Usar el vocabulario del supermercado y de los envases',
        'Preguntar "Waar vind ik…?" / "Waar is de kassa?"',
      ],
      sections: [
        {
          heading: '🍽️ Comida y bebida',
          items: [
            { nl: 'water', es: 'agua' }, { nl: 'brood', es: 'pan' }, { nl: 'kaas', es: 'queso' },
            { nl: 'melk', es: 'leche' }, { nl: 'fruit', es: 'fruta' }, { nl: 'groenten', es: 'verduras' },
            { nl: 'vlees', es: 'carne' }, { nl: 'vis', es: 'pescado' }, { nl: 'rijst', es: 'arroz' }, { nl: 'soep', es: 'sopa' },
          ],
        },
        {
          heading: '🕒 Las tres comidas',
          items: [
            { nl: 'het ontbijt', es: 'el desayuno' },
            { nl: 'de lunch', es: 'el almuerzo' },
            { nl: 'het avondeten', es: 'la cena' },
          ],
        },
        {
          heading: '🛒 En el supermercado',
          items: [
            { nl: 'de supermarkt', es: 'el supermercado' }, { nl: 'het mandje', es: 'la cesta' },
            { nl: 'het winkelwagentje', es: 'el carrito' }, { nl: 'het schap', es: 'el estante' },
            { nl: 'de aanbieding', es: 'la oferta' }, { nl: 'de kassa', es: 'la caja' }, { nl: 'de rij', es: 'la fila' },
          ],
        },
        {
          heading: '📦 Envases (verpakkingen)',
          body: 'Recuerda: **"een zak rijst"**, **"een pak melk"**, **"een fles water"**, **"een blik soep"**, **"een doos fruit"**.',
          items: [
            { nl: 'de zak', es: 'la bolsa' }, { nl: 'het pak', es: 'el cartón' }, { nl: 'de fles', es: 'la botella' },
            { nl: 'het blik', es: 'la lata' }, { nl: 'de doos', es: 'la caja' },
          ],
        },
        {
          heading: '❓ Preguntas clave',
          items: [
            { nl: 'Waar vind ik de melk?', es: '¿Dónde encuentro la leche?' },
            { nl: 'Waar is de kassa?', es: '¿Dónde está la caja?' },
            { nl: 'Mag ik pinnen, alstublieft?', es: '¿Puedo pagar con tarjeta, por favor?' },
          ],
        },
      ],
      tip: 'En la cena holandesa típica (AVG) hay Aardappelen, Vlees en Groente (patatas, carne y verdura).',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm3v-brood',     dutch: 'het brood',    spanish: 'el pan',          article: 'het', emoji: '🍞', color: '#0b7a4d', exampleNl: 'Ik koop brood in de bakkerij.', exampleEs: 'Compro pan en la panadería.',      category: 'eten', difficulty: 'A1' },
        { id: 'm3v-melk',      dutch: 'de melk',      spanish: 'la leche',         article: 'de',  emoji: '🥛', color: '#1a7a40', exampleNl: 'Ik drink elke ochtend melk.', exampleEs: 'Bebo leche cada mañana.',          category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-water',     dutch: 'het water',    spanish: 'el agua',          article: 'het', emoji: '💧', color: '#0d6e33', exampleNl: 'Mag ik een glas water?',      exampleEs: '¿Me pone un vaso de agua?',       category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-koffie',    dutch: 'de koffie',    spanish: 'el café',          article: 'de',  emoji: '☕', color: '#2e7d52', exampleNl: 'Ik drink elke dag koffie.',   exampleEs: 'Tomo café todos los días.',        category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-thee',      dutch: 'de thee',      spanish: 'el té',            article: 'de',  emoji: '🍵', color: '#0b7a4d', exampleNl: 'Wil je thee of koffie?',     exampleEs: '¿Quieres té o café?',             category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-bier',      dutch: 'het bier',     spanish: 'la cerveza',       article: 'het', emoji: '🍺', color: '#1a7a40', exampleNl: 'Een biertje, alsjeblieft.',  exampleEs: 'Una cerveza, por favor.',         category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-wijn',      dutch: 'de wijn',      spanish: 'el vino',          article: 'de',  emoji: '🍷', color: '#0d6e33', exampleNl: 'Welke wijn wil je?',         exampleEs: '¿Qué vino quieres?',              category: 'drinken', difficulty: 'A1' },
        { id: 'm3v-kaas',      dutch: 'de kaas',      spanish: 'el queso',         article: 'de',  emoji: '🧀', color: '#2e7d52', exampleNl: 'Gouda is een lekkere kaas.', exampleEs: 'El Gouda es un queso rico.',       category: 'eten', difficulty: 'A1' },
        { id: 'm3v-vlees',     dutch: 'het vlees',    spanish: 'la carne',         article: 'het', emoji: '🥩', color: '#0b7a4d', exampleNl: 'Ik eet niet veel vlees.',    exampleEs: 'No como mucha carne.',            category: 'eten', difficulty: 'A1' },
        { id: 'm3v-vis',       dutch: 'de vis',       spanish: 'el pescado',       article: 'de',  emoji: '🐟', color: '#1a7a40', exampleNl: 'Haring is een typische vis.', exampleEs: 'El arenque es un pescado típico.', category: 'eten', difficulty: 'A1' },
        { id: 'm3v-groente',   dutch: 'de groente',   spanish: 'la verdura',       article: 'de',  emoji: '🥦', color: '#0d6e33', exampleNl: 'Ik eet veel groente.',       exampleEs: 'Como muchas verduras.',           category: 'eten', difficulty: 'A1' },
        { id: 'm3v-fruit',     dutch: 'het fruit',    spanish: 'la fruta',         article: 'het', emoji: '🍎', color: '#2e7d52', exampleNl: 'Vers fruit is gezond.',      exampleEs: 'La fruta fresca es sana.',        category: 'eten', difficulty: 'A1' },
        { id: 'm3v-soep',      dutch: 'de soep',      spanish: 'la sopa',          article: 'de',  emoji: '🍲', color: '#0b7a4d', exampleNl: 'De soep is lekker warm.',    exampleEs: 'La sopa está bien caliente.',     category: 'eten', difficulty: 'A1' },
        { id: 'm3v-eten',      dutch: 'eten',         spanish: 'comer',            article: null,  emoji: '🍽️', color: '#1a7a40', exampleNl: 'Wat eet jij het liefst?',   exampleEs: '¿Qué es lo que más te gusta comer?', category: '', difficulty: 'A1' },
        { id: 'm3v-drinken',   dutch: 'drinken',      spanish: 'beber',            article: null,  emoji: '🥤', color: '#0d6e33', exampleNl: 'Wat wil je drinken?',        exampleEs: '¿Qué quieres beber?',             category: '', difficulty: 'A1' },
        { id: 'm3v-lekker',    dutch: 'lekker',       spanish: 'rico / delicioso', article: null,  emoji: '😋', color: '#2e7d52', exampleNl: 'Dit is erg lekker!',         exampleEs: '¡Esto está muy rico!',            category: '', difficulty: 'A1' },
        // Las tres comidas
        { id: 'm3v-ontbijt',   dutch: 'het ontbijt',  spanish: 'el desayuno',      article: 'het', emoji: '🥐', color: '#0b7a4d', exampleNl: 'Wat eet jij als ontbijt?',   exampleEs: '¿Qué desayunas?',                 category: 'maaltijden', difficulty: 'A1' },
        { id: 'm3v-lunch',     dutch: 'de lunch',     spanish: 'el almuerzo',      article: 'de',  emoji: '🥪', color: '#1a7a40', exampleNl: 'Als lunch eet ik soep.',     exampleEs: 'De almuerzo como sopa.',          category: 'maaltijden', difficulty: 'A1' },
        { id: 'm3v-avondeten', dutch: 'het avondeten',spanish: 'la cena',          article: 'het', emoji: '🍛', color: '#0d6e33', exampleNl: 'Het avondeten is om zes uur.', exampleEs: 'La cena es a las seis.',        category: 'maaltijden', difficulty: 'A1' },
        // Supermercado
        { id: 'm3v-supermarkt',dutch: 'de supermarkt',spanish: 'el supermercado',  article: 'de',  emoji: '🏪', color: '#2e7d52', exampleNl: 'Ik ga naar de supermarkt.',  exampleEs: 'Voy al supermercado.',            category: 'supermarkt', difficulty: 'A1' },
        { id: 'm3v-schap',     dutch: 'het schap',    spanish: 'el estante',       article: 'het', emoji: '🗄️', color: '#0b7a4d', exampleNl: 'De melk staat in het schap.', exampleEs: 'La leche está en el estante.',   category: 'supermarkt', difficulty: 'A1' },
        { id: 'm3v-aanbieding',dutch: 'de aanbieding',spanish: 'la oferta',        article: 'de',  emoji: '🏷️', color: '#1a7a40', exampleNl: 'De kaas is in de aanbieding.', exampleEs: 'El queso está en oferta.',      category: 'supermarkt', difficulty: 'A1' },
        { id: 'm3v-kassa',     dutch: 'de kassa',     spanish: 'la caja',          article: 'de',  emoji: '🧾', color: '#0d6e33', exampleNl: 'Waar is de kassa?',          exampleEs: '¿Dónde está la caja?',            category: 'supermarkt', difficulty: 'A1' },
        // Envases
        { id: 'm3v-zak',       dutch: 'de zak',       spanish: 'la bolsa',         article: 'de',  emoji: '🛍️', color: '#2e7d52', exampleNl: 'Een zak rijst, alstublieft.', exampleEs: 'Una bolsa de arroz, por favor.', category: 'verpakkingen', difficulty: 'A1' },
        { id: 'm3v-pak',       dutch: 'het pak',      spanish: 'el cartón / paquete', article: 'het', emoji: '📦', color: '#0b7a4d', exampleNl: 'Een pak melk kost €1.',    exampleEs: 'Un cartón de leche cuesta 1 €.',  category: 'verpakkingen', difficulty: 'A1' },
        { id: 'm3v-fles',      dutch: 'de fles',      spanish: 'la botella',       article: 'de',  emoji: '🍾', color: '#1a7a40', exampleNl: 'Een fles water, graag.',     exampleEs: 'Una botella de agua, por favor.', category: 'verpakkingen', difficulty: 'A1' },
        { id: 'm3v-blik',      dutch: 'het blik',     spanish: 'la lata',          article: 'het', emoji: '🥫', color: '#0d6e33', exampleNl: 'Soep zit in een blik.',      exampleEs: 'La sopa viene en lata.',          category: 'verpakkingen', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3p-1',  dutch: 'Ik heb honger.',                  spanish: 'Tengo hambre.',                    context: 'Expresar necesidad' },
        { id: 'm3p-2',  dutch: 'Ik heb dorst.',                   spanish: 'Tengo sed.',                       context: 'Expresar necesidad' },
        { id: 'm3p-3',  dutch: 'Wat wil je drinken?',             spanish: '¿Qué quieres beber?',              context: 'Pedir en un café' },
        { id: 'm3p-4',  dutch: 'Een koffie, alsjeblieft.',        spanish: 'Un café, por favor.',              context: 'Pedir en un café' },
        { id: 'm3p-5',  dutch: 'Mag ik de rekening?',             spanish: '¿Me trae la cuenta?',              context: 'En el restaurante' },
        { id: 'm3p-6',  dutch: 'Het is erg lekker!',              spanish: '¡Está muy rico!',                  context: 'Valorar la comida' },
        { id: 'm3p-7',  dutch: 'Smaakt het?',                     spanish: '¿Está rico? / ¿Te gusta?',         context: 'Valorar la comida' },
        { id: 'm3p-8',  dutch: 'Ik ben vegetariër.',              spanish: 'Soy vegetariano/a.',               context: 'Dieta' },
        { id: 'm3p-9',  dutch: 'Hoeveel kost dit?',               spanish: '¿Cuánto cuesta esto?',             context: 'En el supermercado' },
        { id: 'm3p-10', dutch: 'Heb je een tafel voor twee?',     spanish: '¿Tienes una mesa para dos?',       context: 'En el restaurante' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'Wat eten Nederlanders?',
      textNl: `Nederlanders eten meestal drie keer per dag: het ontbijt, de lunch en het avondeten.

Koud en warm
Het ontbijt en de lunch zijn bijna altijd koud: boterhammen met kaas, ham of hagelslag. Hagelslag is chocolade op brood, en niet alleen voor kinderen. Alleen het avondeten is warm.

De kaas
Nederland is een kaasland. Een Nederlander eet ongeveer veertien kilo kaas per jaar. In de supermarkt staan jonge kaas, oude kaas en Goudse kaas naast elkaar. In Alkmaar is er elke vrijdag in de zomer een kaasmarkt.

De koffie
Nederlanders drinken veel koffie: gemiddeld meer dan drie kopjes per dag. Bij de koffie krijg je bijna altijd een klein koekje.

Wat staat er op het bord?
Een klassiek bord heeft drie delen: aardappelen, groente en vlees of vis. Om zes uur zit het gezin aan tafel.`,
      textEs: `Los neerlandeses comen normalmente tres veces al día: el desayuno, la comida y la cena.

Frío y caliente
El desayuno y la comida son casi siempre fríos: rebanadas de pan con queso, jamón o hagelslag. El hagelslag es chocolate sobre el pan, y no solo para niños. Solo la cena es caliente.

El queso
Países Bajos es un país de queso. Un neerlandés come unos catorce kilos de queso al año. En el supermercado están el queso joven, el curado y el de Gouda unos al lado de otros. En Alkmaar hay mercado del queso todos los viernes en verano.

El café
Los neerlandeses beben mucho café: más de tres tazas al día de media. Con el café casi siempre te dan una galletita.

Qué hay en el plato
Un plato clásico tiene tres partes: patatas, verdura y carne o pescado. A las seis la familia está sentada a la mesa.`,
      exercises: [
        { id: 'm3lz-1', type: 'multiple_choice', prompt: '¿Cuántas veces al día se come?', options: ['Tres', 'Dos', 'Cuatro', 'Cinco'], correctAnswer: 'Tres', explanation: '"meestal drie keer per dag".' },
        { id: 'm3lz-2', type: 'multiple_choice', prompt: '¿Qué comida es caliente?', options: ['Solo la cena', 'Solo la comida', 'Las tres', 'Ninguna'], correctAnswer: 'Solo la cena', explanation: '"Alleen het avondeten is warm."' },
        { id: 'm3lz-3', type: 'multiple_choice', prompt: '¿Cuántos kilos de queso come una persona al año?', options: ['Unos catorce', 'Unos cuatro', 'Unos cuarenta', 'No lo dice'], correctAnswer: 'Unos catorce', explanation: '"ongeveer veertien kilo kaas per jaar".' },
        { id: 'm3lz-4', type: 'multiple_choice', prompt: '¿Qué día hay mercado del queso en Alkmaar?', options: ['El viernes', 'El sábado', 'El domingo', 'El lunes'], correctAnswer: 'El viernes', explanation: '"elke vrijdag in de zomer".' },
        { id: 'm3lz-5', type: 'multiple_choice', prompt: '¿Cuántas tazas de café al día de media?', options: ['Más de tres', 'Una', 'Más de diez', 'No lo dice'], correctAnswer: 'Más de tres', explanation: '"gemiddeld meer dan drie kopjes per dag".' },
        { id: 'm3lz-6', type: 'multiple_choice', prompt: '¿Qué te suelen dar con el café?', options: ['Una galletita', 'Un bocadillo', 'Un vaso de agua', 'Nada'], correctAnswer: 'Una galletita', explanation: '"een klein koekje".' },
        { id: 'm3lz-7', type: 'multiple_choice', prompt: '¿Qué tres cosas tiene el plato clásico de la cena?', options: ['Patatas, verdura y carne o pescado', 'Pan, queso y jamón', 'Arroz, sopa y fruta', 'Pasta, verdura y queso'], correctAnswer: 'Patatas, verdura y carne o pescado', explanation: '"aardappelen, groente en vlees of vis".' },
        { id: 'm3lz-8', type: 'true_false', prompt: 'El hagelslag es solo para niños.', correctAnswer: 'falso', explanation: '"niet alleen voor kinderen".' },
        { id: 'm3lz-9', type: 'multiple_choice', prompt: '¿A qué hora se sienta la familia a la mesa?', options: ['A las seis', 'A las ocho', 'A las cinco', 'A las siete'], correctAnswer: 'A las seis', explanation: '"Om zes uur zit het gezin aan tafel."' },
        { id: 'm3lz-10', type: 'fill_blank', prompt: 'Het ontbijt en de lunch zijn bijna altijd ___. (frío)', correctAnswer: 'koud', hint: 'lo contrario de warm' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d1',
        title: 'In het café',
        context: 'María gaat voor het eerst naar een Nederlands café en bestelt iets.',
        lines: [
          { id: 'm3d1-1', speaker: 'Ober',  dutch: 'Goedemiddag! Wat mag het zijn?',                        spanish: '¡Buenas tardes! ¿Qué va a ser?' },
          { id: 'm3d1-2', speaker: 'María', dutch: 'Goedemiddag! Een koffie, alsjeblieft.',                  spanish: '¡Buenas tardes! Un café, por favor.' },
          { id: 'm3d1-3', speaker: 'Ober',  dutch: 'Met melk of zwart?',                                    spanish: '¿Con leche o solo?' },
          { id: 'm3d1-4', speaker: 'María', dutch: 'Met melk, graag. En heeft u ook iets te eten?',          spanish: 'Con leche, por favor. ¿Y tienen también algo para comer?' },
          { id: 'm3d1-5', speaker: 'Ober',  dutch: 'Ja, we hebben broodjes, soep en een stuk taart.',        spanish: 'Sí, tenemos bocadillos, sopa y un trozo de tarta.' },
          { id: 'm3d1-6', speaker: 'María', dutch: 'Een broodje kaas, alsjeblieft. Is het lekker?',          spanish: 'Un bocadillo de queso, por favor. ¿Está rico?' },
          { id: 'm3d1-7', speaker: 'Ober',  dutch: 'Ja, heel lekker! De kaas is van een lokale boerderij.',  spanish: 'Sí, ¡muy rico! El queso es de una granja local.' },
          { id: 'm3d1-8', speaker: 'María', dutch: 'Geweldig! En mag ik ook een glas water?',                spanish: '¡Genial! ¿Y me pone también un vaso de agua?' },
          { id: 'm3d1-9', speaker: 'Ober',  dutch: 'Natuurlijk. Ik breng het zo.',                           spanish: 'Por supuesto. Ahora mismo lo traigo.' },
          { id: 'm3d1-10', speaker: 'María', dutch: 'Dank u wel!',                                           spanish: '¡Muchas gracias!' },
        ],
      },
      exercises: [
        { id: 'm3d1q-1', type: 'multiple_choice', prompt: '¿Qué pide María para beber?', options: ['Un café con leche', 'Un café solo', 'Un té', 'Una cerveza'], correctAnswer: 'Un café con leche', explanation: '"Met melk, graag".' },
        { id: 'm3d1q-2', type: 'multiple_choice', prompt: '¿Qué hay para comer?', options: ['Bocadillos, sopa y tarta', 'Solo bocadillos', 'Pizza y pasta', 'Nada'], correctAnswer: 'Bocadillos, sopa y tarta', explanation: '"we hebben broodjes, soep en een stuk taart".' },
        { id: 'm3d1q-3', type: 'multiple_choice', prompt: '¿Qué bocadillo pide?', options: ['De queso', 'De jamón', 'De pollo', 'Vegetal'], correctAnswer: 'De queso', explanation: '"Een broodje kaas, alsjeblieft".' },
        { id: 'm3d1q-4', type: 'multiple_choice', prompt: '¿De dónde es el queso?', options: ['De una granja local', 'De Francia', 'Del supermercado', 'No lo dice'], correctAnswer: 'De una granja local', explanation: '"De kaas is van een lokale boerderij".' },
        { id: 'm3d1q-5', type: 'multiple_choice', prompt: '¿Qué pide además de la comida?', options: ['Un vaso de agua', 'Otro café', 'La cuenta', 'Una servilleta'], correctAnswer: 'Un vaso de agua', explanation: '"mag ik ook een glas water?"' },
        { id: 'm3d1q-6', type: 'true_false', prompt: 'María pide el café solo.', correctAnswer: 'falso', explanation: 'Lo pide con leche. "Met melk of zwart?": "Met melk, graag".' },
        { id: 'm3d1q-7', type: 'fill_blank', prompt: 'Een broodje ___, alsjeblieft. (queso)', correctAnswer: 'kaas', hint: 'lo más neerlandés que hay', explanation: 'De kaas = el queso.' },
        { id: 'm3d1q-8', type: 'multiple_choice', prompt: '¿Qué significa "Wat mag het zijn?"', options: ['¿Qué va a ser?', '¿Cuánto es?', '¿Está bien así?', '¿Puedo ayudarle a sentarse?'], correctAnswer: '¿Qué va a ser?', explanation: 'Es la frase con la que te reciben en cualquier café o mercado.' },
      ],
    },
    {
      // Spreken de la lección de comida y bebida.
      //
      // Esta es la lección donde el formato de dibujos funciona al cien por
      // cien: todo lo que se aprende aquí se puede dibujar sin que quede
      // ninguna duda de qué es. El alumno oye la palabra y toca la imagen, sin
      // texto por ninguna parte hasta que contesta: va del sonido al
      // significado directamente, que es lo que necesita en la caja del
      // supermercado.
      //
      // Las opciones falsas nunca son al azar: son la palabra con la que de
      // verdad se confunde (thee con koffie, vlees con vis, fles con blik).
      type: 'spreken',
      title: 'Wat hoor je?',
      intro: 'Suena una palabra en neerlandés y tú tocas el dibujo. No hay texto hasta que contestas, así que hay que fiarse del oído. Puedes repetir el audio las veces que quieras.',
      exercises: [
        { id: 'm3l1sp-1', type: 'listen_choose_image', prompt: 'het brood (el pan)', promptNl: 'het brood', options: ['het brood', 'de kaas', 'de melk', 'het fruit'], optionImages: ['🍞', '🧀', '🥛', '🍎'], correctAnswer: 'het brood' },
        { id: 'm3l1sp-2', type: 'listen_choose_image', prompt: 'de melk (la leche)', promptNl: 'de melk', options: ['de melk', 'het water', 'de koffie', 'de wijn'], optionImages: ['🥛', '💧', '☕', '🍷'], correctAnswer: 'de melk' },
        { id: 'm3l1sp-3', type: 'listen_choose_image', prompt: 'de koffie (el café)', promptNl: 'de koffie', options: ['de koffie', 'de thee', 'het bier', 'de melk'], optionImages: ['☕', '🍵', '🍺', '🥛'], correctAnswer: 'de koffie' },
        { id: 'm3l1sp-4', type: 'listen_choose_image', prompt: 'de thee (el té)', promptNl: 'de thee', options: ['de thee', 'de koffie', 'de soep', 'het water'], optionImages: ['🍵', '☕', '🍲', '💧'], correctAnswer: 'de thee', explanation: 'Thee se pronuncia con una e larga, "tee". Nada de "zi" como en inglés.' },
        { id: 'm3l1sp-5', type: 'listen_choose_image', prompt: 'het bier (la cerveza)', promptNl: 'het bier', options: ['het bier', 'de wijn', 'het water', 'de melk'], optionImages: ['🍺', '🍷', '💧', '🥛'], correctAnswer: 'het bier' },
        { id: 'm3l1sp-6', type: 'listen_choose_image', prompt: 'de kaas (el queso)', promptNl: 'de kaas', options: ['de kaas', 'het brood', 'het vlees', 'de vis'], optionImages: ['🧀', '🍞', '🥩', '🐟'], correctAnswer: 'de kaas' },
        { id: 'm3l1sp-7', type: 'listen_choose_image', prompt: 'het vlees (la carne)', promptNl: 'het vlees', options: ['het vlees', 'de vis', 'de kaas', 'de groente'], optionImages: ['🥩', '🐟', '🧀', '🥦'], correctAnswer: 'het vlees', explanation: 'Vlees y vis empiezan igual y en la carnicería importa mucho no confundirlas.' },
        { id: 'm3l1sp-8', type: 'listen_choose_image', prompt: 'de vis (el pescado)', promptNl: 'de vis', options: ['de vis', 'het vlees', 'de groente', 'het fruit'], optionImages: ['🐟', '🥩', '🥦', '🍎'], correctAnswer: 'de vis' },
        { id: 'm3l1sp-9', type: 'listen_choose_image', prompt: 'de groente (la verdura)', promptNl: 'de groente', options: ['de groente', 'het fruit', 'de soep', 'de kaas'], optionImages: ['🥦', '🍎', '🍲', '🧀'], correctAnswer: 'de groente', explanation: 'Groente va en singular aunque en español digas "verduras".' },
        { id: 'm3l1sp-10', type: 'listen_choose_image', prompt: 'de soep (la sopa)', promptNl: 'de soep', options: ['de soep', 'het brood', 'de melk', 'de groente'], optionImages: ['🍲', '🍞', '🥛', '🥦'], correctAnswer: 'de soep' },
        { id: 'm3l1sp-11', type: 'listen_choose_image', prompt: 'de fles (la botella)', promptNl: 'de fles', options: ['de fles', 'het blik', 'het pak', 'de zak'], optionImages: ['🍾', '🥫', '📦', '🛍️'], correctAnswer: 'de fles', explanation: 'Estas cuatro son las que necesitas para pedir en el supermercado: een fles water, een blik soep, een pak melk, een zak rijst.' },
        { id: 'm3l1sp-12', type: 'listen_choose_image', prompt: 'het blik (la lata)', promptNl: 'het blik', options: ['het blik', 'de fles', 'het pak', 'de zak'], optionImages: ['🥫', '🍾', '📦', '🛍️'], correctAnswer: 'het blik' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm3e-1', type: 'multiple_choice', prompt: '¿Cómo se dice "la leche" en neerlandés?', options: ['het water', 'de melk', 'de thee', 'het bier'], correctAnswer: 'de melk', explanation: '"Melk" es leche. Lleva artículo "de".' },
        { id: 'm3e-2', type: 'multiple_choice', prompt: '¿Qué significa "Ik heb honger"?', options: ['Tengo sed', 'Tengo hambre', 'Quiero comer', 'Estoy cansado'], correctAnswer: 'Tengo hambre', explanation: '"Honger" = hambre. "Dorst" = sed.' },
        { id: 'm3e-3', type: 'fill_blank', prompt: 'Een koffie, ___! (por favor)', correctAnswer: 'alsjeblieft', alsoAccept: ['alstublieft'], hint: 'La forma informal de "por favor"' },
        { id: 'm3e-4', type: 'fill_blank', prompt: 'Ik ___ elke dag koffie. (beber)', correctAnswer: 'drink', hint: 'drinken' },
        { id: 'm3e-5', type: 'multiple_choice', prompt: '¿Cómo pides la cuenta en un restaurante?', options: ['Smaakt het?', 'Mag ik de rekening?', 'Heb je een tafel?', 'Wat wil je eten?'], correctAnswer: 'Mag ik de rekening?', explanation: '"Rekening" = cuenta. "Mag ik" = ¿puedo / me pone?' },
        { id: 'm3e-6', type: 'order_sentence', prompt: 'Ordena: "Quiero un vaso de agua, por favor."', options: ['Ik', 'wil', 'een', 'glas', 'water,', 'alsjeblieft.'], correctAnswer: 'Ik wil een glas water, alsjeblieft.' },
        { id: 'm3e-7', type: 'fill_blank', prompt: 'Dit broodje is erg ___! (delicioso)', correctAnswer: 'lekker', hint: 'rico / delicioso' },
        { id: 'm3e-8', type: 'multiple_choice', prompt: '¿Qué artículo lleva "brood"?', options: ['de', 'het', 'een', 'geen'], correctAnswer: 'het', explanation: '"Het brood": los sustantivos neutros llevan "het".' },
        { id: 'm3e-9',  type: 'match_pairs', prompt: 'Une cada producto con su envase (verpakking)', correctAnswer: '', pairs: [
          { left: 'rijst', right: 'de zak' },
          { left: 'melk', right: 'het pak' },
          { left: 'water', right: 'de fles' },
          { left: 'soep', right: 'het blik' },
        ] },
        { id: 'm3e-10', type: 'odd_one_out', prompt: '¿Cuál NO es un envase?', options: ['de zak', 'het pak', 'de kassa', 'de fles'], correctAnswer: 'de kassa', explanation: '"De kassa" es la caja del supermercado, no un envase.' },
        { id: 'm3e-11', type: 'letter_dash', prompt: 'Completa: "el supermercado"', correctAnswer: 'supermarkt', hint: 'de ___' },
        { id: 'm3e-12', type: 'true_false', prompt: '"Het ontbijt" significa "la cena".', correctAnswer: 'falso', explanation: '"Het ontbijt" es el desayuno. La cena es "het avondeten".' },
        { id: 'm3e-13', type: 'word_scramble', prompt: '¿Cómo se dice "el estante"?', correctAnswer: 'schap' },
        { id: 'm3e-14', type: 'order_sentence', prompt: 'Ordena: "¿Dónde encuentro la leche?"', options: ['Waar', 'vind', 'ik', 'de', 'melk?'], correctAnswer: 'Waar vind ik de melk?' },
        { id: 'm3e-15', type: 'emoji_choice', prompt: '¿Cuál es "de kaas"?', options: ['🧀', '🍞', '🥛', '🐟'], correctAnswer: '🧀', explanation: '"de kaas" = el queso 🧀.' },
        { id: 'm3e-16', type: 'emoji_choice', prompt: '¿Cuál es "de vis"?', options: ['🥩', '🐟', '🥦', '🍎'], correctAnswer: '🐟', explanation: '"de vis" = el pescado 🐟.' },
        { id: 'm3e-17', type: 'multiple_choice', prompt: '¿Qué significa "het schap"?', options: ['la caja', 'el estante', 'la oferta', 'el carrito'], correctAnswer: 'el estante', explanation: '"het schap" = el estante donde están los productos.' },
        { id: 'm3e-18', type: 'fill_blank', prompt: 'Ik ga naar de ___. (el supermercado)', correctAnswer: 'supermarkt', hint: 'de super...' },
        { id: 'm3e-19', type: 'match_pairs', prompt: 'Une cada alimento con su traducción', correctAnswer: '', pairs: [
          { left: 'de kaas', right: 'el queso' },
          { left: 'het vlees', right: 'la carne' },
          { left: 'de groente', right: 'la verdura' },
          { left: 'het fruit', right: 'la fruta' },
        ] },
        { id: 'm3e-20', type: 'true_false', prompt: '"Een pak melk" significa "una bolsa de leche".', correctAnswer: 'falso', explanation: '"pak" es cartón. "een pak melk" = un cartón de leche.' },
        { id: 'm3e-21', type: 'order_sentence', prompt: 'Ordena: "¿Dónde está la caja?"', options: ['Waar', 'is', 'de', 'kassa?'], correctAnswer: 'Waar is de kassa?' },
        { id: 'm3e-22', type: 'odd_one_out', prompt: '¿Cuál NO es una bebida?', options: ['water', 'melk', 'koffie', 'kaas'], correctAnswer: 'kaas', explanation: '"kaas" (queso) es comida; las demás son bebidas.' },
        { id: 'm3e-23', type: 'letter_dash', prompt: 'Completa: "la oferta"', correctAnswer: 'aanbieding', hint: 'de ___' },
        { id: 'm3e-24', type: 'multiple_choice', prompt: '¿Cuál es la cena en neerlandés?', options: ['het ontbijt', 'de lunch', 'het avondeten', 'de koffie'], correctAnswer: 'het avondeten', explanation: 'ontbijt = desayuno, lunch = almuerzo, avondeten = cena.' },
        { id: 'm3e-r1', type: 'match_pairs', prompt: 'Une cada comida del día con su traducción', correctAnswer: '', pairs: [ { left: 'het ontbijt', right: 'el desayuno' }, { left: 'de lunch', right: 'el almuerzo' }, { left: 'het avondeten', right: 'la cena' }, { left: 'de supermarkt', right: 'el supermercado' } ] },
        { id: 'm3e-r2', type: 'word_scramble', prompt: '¿Cómo se dice "el queso"?', correctAnswer: 'kaas', hint: 'de ___' },
        { id: 'm3e-r3', type: 'word_scramble', prompt: '¿Cómo se dice "el agua"?', correctAnswer: 'water', hint: 'het ___' },
        { id: 'm3e-r4', type: 'emoji_choice', prompt: '¿Cuál es "het brood"?', options: ['🍞', '🧀', '🥛', '🐟'], correctAnswer: '🍞', explanation: '"het brood" = el pan 🍞.' },
        { id: 'm3e-r5', type: 'odd_one_out', prompt: '¿Cuál NO es una comida del día?', options: ['het ontbijt', 'de lunch', 'het avondeten', 'de kassa'], correctAnswer: 'de kassa', explanation: '"de kassa" es la caja del supermercado; las otras tres son las comidas del día.' },
        { id: 'm3e-r6', type: 'letter_dash', prompt: 'Completa: "el pescado"', correctAnswer: 'vis', hint: 'de ___' },
        // ── Del pack de ejercicios del profe (Eten en drinken, deel 1 y 2) ──
        { id: 'm3e-25', type: 'multiple_choice', prompt: 'Ik drink ___', options: ['koffie', 'brood', 'rijst', 'vlees'], correctAnswer: 'koffie', explanation: 'Drinken → líquidos.' },
        { id: 'm3e-26', type: 'multiple_choice', prompt: 'Ik eet ___', options: ['rijst', 'melk', 'water', 'thee'], correctAnswer: 'rijst', explanation: 'Eten → sólidos.' },
        { id: 'm3e-27', type: 'multiple_choice', prompt: '¿En qué envase se pide la sopa?', options: ['een blik', 'een fles', 'een zak', 'een pak'], correctAnswer: 'een blik', explanation: 'Een blik soep. La lata es "het blik".' },
        { id: 'm3e-28', type: 'odd_one_out', prompt: '¿Cuál NO se bebe?', options: ['water', 'koffie', 'soep', 'melk'], correctAnswer: 'soep', explanation: 'La sopa se come: "ik eet soep".' },
        { id: 'm3e-29', type: 'odd_one_out', prompt: '¿Cuál NO se come?', options: ['brood', 'vlees', 'fruit', 'thee'], correctAnswer: 'thee', explanation: 'El té se bebe: "ik drink thee".' },
        { id: 'm3e-30', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'groenten', right: 'verduras' },
          { left: 'vlees', right: 'carne' },
          { left: 'vis', right: 'pescado' },
          { left: 'rijst', right: 'arroz' },
          { left: 'kaas', right: 'queso' },
          { left: 'soep', right: 'sopa' },
        ] },
        { id: 'm3e-31', type: 'true_false', prompt: 'Lee: "Ik koop brood, melk en fruit." → Compro dos cosas.', correctAnswer: 'falso', explanation: 'Tres: pan, leche y fruta.' },
        { id: 'm3e-32', type: 'true_false', prompt: 'Lee: "’s Morgens eet ik brood met kaas." → Desayuno pan con queso.', correctAnswer: 'verdadero', explanation: '’s Morgens = por la mañana.' },
        { id: 'm3e-33', type: 'true_false', prompt: 'Lee: "’s Avonds eet ik rijst en groenten." → Ceno arroz con verduras.', correctAnswer: 'verdadero', explanation: '’s Avonds = por la noche.' },
        { id: 'm3e-34', type: 'write_answer', prompt: 'Escribe con "Ik eet": "Como pan con queso"', correctAnswer: 'Ik eet brood met kaas', hint: '«con» = met' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN: Les 2
───────────────────────────────────────────────────────────────────────────── */

const m3_les2: Lesson = {
  id: 'm3-les-2-grammatica',
  moduleId: 'boodschappen',
  title: 'Les 2 — Grammatica | Ik wil… / Mag ik…?',
  subtitle: 'Pedir en un café o snackbar',
  order: 2,
  learningObjective: 'Pedir comida y bebida de forma natural y educada usando willen, nemen y mogen',
  estimatedMinutes: 25,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Bestellen — Ik wil… / Mag ik…?',
      intro: 'En esta lección aprendes a pedir comida y bebida en un café o snackbar de forma natural y educada, usando los verbos willen, nemen y mogen.',
      objectives: [
        'Hacer un mini-diálogo en un café o snackbar',
        'Pedir con "Ik wil (graag)…" y "Ik neem…"',
        'Preguntar con "Mag ik een koffie / de rekening, alstublieft?"',
        'Usar los verbos willen, nemen y mogen',
        'Usar expresiones básicas: alstublieft, dank u wel, nog iets?, nee dat is alles',
      ],
      sections: [
        {
          heading: '💚 Willen · querer (deseo)',
          body: 'Expresa un deseo. Para sonar educado y natural añadimos **"graag"** justo después del verbo: **"Ik wil graag koffie"**.',
          items: [
            { nl: 'ik wil', es: 'yo quiero' },
            { nl: 'jij wilt', es: 'tú quieres' },
            { nl: 'hij/zij wil ← sin -t', es: 'él/ella quiere' },
            { nl: 'wij/jullie/zij willen', es: 'nosotros/vosotros/ellos quieren' },
          ],
        },
        {
          heading: '⚠️ Willen: la -t que sí y la que no',
          body: 'Con **jij** sí lleva -t: **"jij wilt"**. Lo raro de este verbo es **hij/zij wil**, **sin -t**, justo al revés que los demás (hij eet, hij drinkt… pero hij wil). Y en pregunta con jij desaparece, como en todos: **"Wil jij…?"**.',
          items: [
            { nl: 'jij wilt koffie', es: 'tú quieres café' },
            { nl: 'hij wil koffie (no "hij wilt")', es: 'él quiere café' },
            { nl: 'Wil jij koffie? (en pregunta, sin -t)', es: '¿quieres café?' },
          ],
        },
        {
          heading: '🤲 Nemen · tomar (decisión tomada)',
          body: 'Lo usas cuando ya elegiste qué quieres. Con hij/zij añade **-t** (hij neemt). ¡Ojo! En preguntas con "jij" la **-t desaparece**: **"Neem jij…?"**.',
          items: [
            { nl: 'ik neem', es: 'yo tomo' },
            { nl: 'jij neemt → Neem jij…?', es: 'tú tomas → ¿tomas…?' },
            { nl: 'hij/zij neemt', es: 'él/ella toma' },
            { nl: 'wij/jullie/zij nemen', es: 'nosotros/vosotros/ellos toman' },
          ],
        },
        {
          heading: '✅ Mogen · poder / permiso',
          body: 'Para pedir permiso. **"Mag ik…?"** suena muy educado y es fundamental en Países Bajos.',
          items: [
            { nl: 'Mag ik een koffie?', es: '¿Me pone un café?' },
            { nl: 'Mag ik de rekening?', es: '¿Me trae la cuenta?' },
            { nl: 'Mag ik pinnen?', es: '¿Puedo pagar con tarjeta?' },
          ],
        },
        {
          heading: '🙏 Expresiones básicas',
          items: [
            { nl: 'Alstublieft', es: 'por favor / aquí tiene' },
            { nl: 'Dank u wel', es: 'gracias' },
            { nl: 'Nog iets?', es: '¿algo más?' },
            { nl: 'Nee, dat is alles', es: 'no, es todo' },
          ],
        },
        {
          heading: '⚠️ Errores comunes',
          body: 'Evita estos fallos típicos:',
          items: [
            { nl: 'Wil jij koffie? (no "Jij wil koffie?")', es: 'en preguntas el verbo va primero' },
            { nl: 'Neem jij soep? (no "Neemt jij…")', es: 'la -t desaparece con "jij"' },
            { nl: 'Ik wil graag koffie (no "…koffie graag")', es: '"graag" va tras el verbo' },
          ],
        },
      ],
      tip: 'Para sonar educado: "willen" + "graag", y "Mag ik…?" para pedir. ¡Son tu mejor carta en cualquier café holandés!',
    },
    {
      type: 'vocabulary',
      items: [
        // Bebidas
        { id: 'm3l2v-koffie',   dutch: 'de koffie',         spanish: 'el café',                 article: 'de',  emoji: '☕', color: '#0b7a4d', exampleNl: 'Ik wil graag een koffie.', exampleEs: 'Quiero un café.',               category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-thee',     dutch: 'de thee',            spanish: 'el té',                   article: 'de',  emoji: '🍵', color: '#1a7a40', exampleNl: 'Wil jij thee of koffie?',  exampleEs: '¿Quieres té o café?',           category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-cola',     dutch: 'de cola',            spanish: 'la cola',                 article: 'de',  emoji: '🥤', color: '#0d6e33', exampleNl: 'Ik neem een cola.',        exampleEs: 'Tomo una cola.',                category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-water',    dutch: 'het water',          spanish: 'el agua',                 article: 'het', emoji: '💧', color: '#2e7d52', exampleNl: 'Mag ik een glas water?',   exampleEs: '¿Me pone un vaso de agua?',     category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-sap',      dutch: 'het sap',            spanish: 'el zumo',                 article: 'het', emoji: '🧃', color: '#0b7a4d', exampleNl: 'Ik wil graag sap.',        exampleEs: 'Quiero zumo.',                  category: 'bestellen', difficulty: 'A0' },
        // Comida
        { id: 'm3l2v-broodje',  dutch: 'het broodje',        spanish: 'el bocadillo / panecillo',article: 'het', emoji: '🥖', color: '#1a7a40', exampleNl: 'Ik neem een broodje.',     exampleEs: 'Me pongo un bocadillo.',        category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-broodjekaas', dutch: 'het broodje kaas',spanish: 'el bocadillo de queso',   article: 'het', emoji: '🧀', color: '#0d6e33', exampleNl: 'Ik wil graag een broodje kaas.', exampleEs: 'Quiero un bocadillo de queso.', category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-soep',     dutch: 'de soep',            spanish: 'la sopa',                 article: 'de',  emoji: '🍲', color: '#2e7d52', exampleNl: 'Wij nemen soep.',          exampleEs: 'Pedimos sopa.',                 category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-friet',    dutch: 'de friet',           spanish: 'las patatas fritas',      article: 'de',  emoji: '🍟', color: '#0b7a4d', exampleNl: 'Hij neemt friet.',         exampleEs: 'Él pide patatas fritas.',       category: 'bestellen', difficulty: 'A0' },
        { id: 'm3l2v-salade',   dutch: 'de salade',          spanish: 'la ensalada',             article: 'de',  emoji: '🥗', color: '#1a7a40', exampleNl: 'Ik wil graag een salade.', exampleEs: 'Quiero una ensalada.',          category: 'bestellen', difficulty: 'A0' },
        // Verbos clave
        { id: 'm3l2v-willen',   dutch: 'willen',             spanish: 'querer',                  article: null,  emoji: '💚', color: '#0d6e33', exampleNl: 'Ik wil graag koffie.',     exampleEs: 'Quiero café.',                  category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l2v-nemen',    dutch: 'nemen',              spanish: 'tomar / coger / pedir',   article: null,  emoji: '🤲', color: '#2e7d52', exampleNl: 'Ik neem een broodje.',     exampleEs: 'Tomo un bocadillo.',            category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l2v-mogen',    dutch: 'mogen',              spanish: 'poder / tener permiso',   article: null,  emoji: '✅', color: '#0b7a4d', exampleNl: 'Mag ik pinnen?',           exampleEs: '¿Puedo pagar con tarjeta?',     category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l2v-betalen',  dutch: 'betalen',            spanish: 'pagar',                   article: null,  emoji: '💳', color: '#1a7a40', exampleNl: 'Ik wil betalen.',          exampleEs: 'Quiero pagar.',                 category: 'cafe', difficulty: 'A0' },
        { id: 'm3l2v-pinnen',   dutch: 'pinnen',             spanish: 'pagar con tarjeta',       article: null,  emoji: '💳', color: '#0d6e33', exampleNl: 'Mag ik pinnen?',           exampleEs: '¿Puedo pagar con tarjeta?',     category: 'cafe', difficulty: 'A0' },
        // Palabras del café
        { id: 'm3l2v-ober',     dutch: 'de ober',            spanish: 'el camarero',             article: 'de',  emoji: '🧑‍🍳', color: '#2e7d52', exampleNl: 'De ober komt eraan.',  exampleEs: 'El camarero viene en camino.',  category: 'cafe', difficulty: 'A0' },
        { id: 'm3l2v-klant',    dutch: 'de klant',           spanish: 'el cliente',              article: 'de',  emoji: '👤', color: '#0b7a4d', exampleNl: 'De klant wil betalen.',    exampleEs: 'El cliente quiere pagar.',      category: 'cafe', difficulty: 'A0' },
        { id: 'm3l2v-rekening', dutch: 'de rekening',        spanish: 'la cuenta',               article: 'de',  emoji: '🧾', color: '#1a7a40', exampleNl: 'Mag ik de rekening?',      exampleEs: '¿Me trae la cuenta?',           category: 'cafe', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3l2p-1',  dutch: 'Ik wil graag een koffie.',          spanish: 'Quiero un café.',                    context: 'Bestellen' },
        { id: 'm3l2p-2',  dutch: 'Ik neem een broodje kaas.',         spanish: 'Tomo un bocadillo de queso.',        context: 'Bestellen' },
        { id: 'm3l2p-3',  dutch: 'Mag ik de rekening, alstublieft?',  spanish: '¿Me trae la cuenta, por favor?',     context: 'Betalen' },
        { id: 'm3l2p-4',  dutch: 'Mag ik pinnen?',                    spanish: '¿Puedo pagar con tarjeta?',          context: 'Betalen' },
        { id: 'm3l2p-5',  dutch: 'Nog iets?',                         spanish: '¿Algo más?',                         context: 'In het café' },
        { id: 'm3l2p-6',  dutch: 'Nee, dat is alles.',                spanish: 'No, eso es todo.',                   context: 'In het café' },
        { id: 'm3l2p-7',  dutch: 'Wil jij thee of koffie?',           spanish: '¿Quieres té o café?',                context: 'Bestellen' },
        { id: 'm3l2p-8',  dutch: 'Mag ik hier zitten?',               spanish: '¿Puedo sentarme aquí?',              context: 'In het café' },
        { id: 'm3l2p-9',  dutch: 'Wij willen graag soep en salade.',  spanish: 'Queremos sopa y ensalada.',          context: 'Bestellen' },
        { id: 'm3l2p-10', dutch: 'Dank u wel.',                       spanish: 'Gracias.',                           context: 'Beleefdheid' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'Betalen in Nederland',
      textNl: `In Nederland betaalt bijna iedereen met de pinpas.

Pinnen
In een café of een winkel vraag je: mag ik pinnen? Contant geld gebruiken mensen weinig. Sommige zaken nemen helemaal geen munten of briefjes meer aan. Op de deur staat dan: alleen pinnen.

De tikkie
Eten drie vrienden samen? Dan betaalt er iemand alles, en daarna stuurt hij een tikkie. Een tikkie is een verzoek om geld via de telefoon. Meer dan zeven miljoen Nederlanders gebruiken het.

De fooi
Een fooi geven is niet verplicht. Veel mensen ronden het bedrag af. Was het lekker? Dan laat je een euro of twee achter.

De rekening
Aan het einde vraag je: mag ik de rekening, alstublieft? De ober brengt hem naar de tafel.`,
      textEs: `En Países Bajos casi todo el mundo paga con tarjeta de débito.

Pinnen
En un café o una tienda preguntas: mag ik pinnen? La gente usa poco el efectivo. Algunos sitios ya no aceptan ni monedas ni billetes. En la puerta pone entonces: alleen pinnen (solo tarjeta).

El tikkie
¿Comen tres amigos juntos? Entonces paga uno todo, y después manda un tikkie. Un tikkie es una petición de dinero por el móvil. Más de siete millones de neerlandeses lo usan.

La propina
Dar propina no es obligatorio. Mucha gente redondea la cuenta. ¿Estaba rico? Entonces dejas uno o dos euros.

La cuenta
Al final preguntas: mag ik de rekening, alstublieft? El camarero la trae a la mesa.`,
      exercises: [
        { id: 'm3l2lz-1', type: 'multiple_choice', prompt: '¿Cómo paga casi todo el mundo?', options: ['Con tarjeta de débito', 'Con efectivo', 'Con cheque', 'Con el móvil'], correctAnswer: 'Con tarjeta de débito', explanation: '"bijna iedereen met de pinpas".' },
        { id: 'm3l2lz-2', type: 'multiple_choice', prompt: '¿Qué se pregunta para pagar con tarjeta?', options: ['Mag ik pinnen?', 'Mag ik de rekening?', 'Wat kost het?', 'Hoeveel is het?'], correctAnswer: 'Mag ik pinnen?', explanation: 'Es LA frase que vas a usar cada día.' },
        { id: 'm3l2lz-3', type: 'multiple_choice', prompt: '¿Qué significa el cartel "alleen pinnen"?', options: ['Solo se paga con tarjeta', 'Solo efectivo', 'Cerrado', 'Solo con cita'], correctAnswer: 'Solo se paga con tarjeta', explanation: '"Sommige zaken nemen helemaal geen munten of briefjes meer aan."' },
        { id: 'm3l2lz-4', type: 'multiple_choice', prompt: '¿Qué es un tikkie?', options: ['Una petición de dinero por el móvil', 'Una propina', 'Un descuento', 'Un tipo de tarjeta'], correctAnswer: 'Una petición de dinero por el móvil', explanation: '"een verzoek om geld via de telefoon".' },
        { id: 'm3l2lz-5', type: 'multiple_choice', prompt: '¿Cuánta gente usa el tikkie?', options: ['Más de siete millones', 'Unos mil', 'Casi nadie', 'No lo dice'], correctAnswer: 'Más de siete millones', explanation: '"Meer dan zeven miljoen Nederlanders".' },
        { id: 'm3l2lz-6', type: 'true_false', prompt: 'Dar propina es obligatorio en Países Bajos.', correctAnswer: 'falso', explanation: '"Een fooi geven is niet verplicht."' },
        { id: 'm3l2lz-7', type: 'multiple_choice', prompt: 'Si estaba rico, ¿cuánto se suele dejar?', options: ['Uno o dos euros', 'Diez euros', 'El veinte por ciento', 'Nada nunca'], correctAnswer: 'Uno o dos euros', explanation: '"Dan laat je een euro of twee achter."' },
        { id: 'm3l2lz-8', type: 'multiple_choice', prompt: '¿Cómo se pide la cuenta?', options: ['Mag ik de rekening, alstublieft?', 'Mag ik pinnen?', 'Wat wilt u drinken?', 'Alleen pinnen'], correctAnswer: 'Mag ik de rekening, alstublieft?', explanation: 'Y el camarero la lleva a la mesa.' },
        { id: 'm3l2lz-9', type: 'fill_blank', prompt: '___ ik pinnen? (¿puedo pagar con tarjeta?)', correctAnswer: 'Mag', hint: 'del verbo mogen' },
        { id: 'm3l2lz-10', type: 'fill_blank', prompt: 'Mag ik de ___, alstublieft? (la cuenta)', correctAnswer: 'rekening', hint: 'Empieza por «r»' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d2',
        title: 'Dialoog – De rekening delen',
        context: 'Tom en Sara hebben samen gegeten en willen betalen. Ze delen de rekening met een tikkie: heel normaal in Nederland.',
        lines: [
          { id: 'm3d2-1',  speaker: 'Tom',  dutch: 'Dat was echt lekker! Zullen we afrekenen?',            spanish: '¡Estaba muy rico! ¿Pagamos?' },
          { id: 'm3d2-2',  speaker: 'Sara', dutch: 'Ja, goed. Wat is mijn deel?',                          spanish: 'Sí, vale. ¿Cuánto es lo mío?' },
          { id: 'm3d2-3',  speaker: 'Tom',  dutch: 'Jij had de soep en ik het broodje. Samen vijftien euro.', spanish: 'Tú tomaste la sopa y yo el bocadillo. En total 15 €.' },
          { id: 'm3d2-4',  speaker: 'Sara', dutch: 'Zullen we gewoon delen? Ieder de helft.',              spanish: '¿Lo dividimos sin más? Cada uno la mitad.' },
          { id: 'm3d2-5',  speaker: 'Tom',  dutch: 'Goed idee. Dat is zeven euro vijftig per persoon.',    spanish: 'Buena idea. Son 7,50 € por persona.' },
          { id: 'm3d2-6',  speaker: 'Sara', dutch: 'Ik heb geen cash bij me. Stuur je me een tikkie?', spanish: 'No llevo efectivo. ¿Me mandas un tikkie?' },
          { id: 'm3d2-7',  speaker: 'Tom',  dutch: 'Natuurlijk! Ik betaal nu met pin.',                    spanish: '¡Claro! Yo pago ahora con tarjeta.' },
          { id: 'm3d2-8',  speaker: 'Sara', dutch: 'Top, dank je wel!',                           spanish: '¡Genial, gracias!' },
          { id: 'm3d2-9',  speaker: 'Tom',  dutch: 'Geen dank. Ik stuur je zo een tikkie.',                spanish: 'De nada. Ahora te mando un tikkie.' },
          { id: 'm3d2-10', speaker: 'Sara', dutch: 'Prima. De volgende keer trakteer ik!',                spanish: 'Perfecto. ¡La próxima vez invito yo!' },
        ],
      },
      exercises: [
        { id: 'm3d2q-1', type: 'multiple_choice', prompt: '¿Cuánto es la cuenta en total?', options: ['15 euros', '7,50 euros', '20 euros', '12 euros'], correctAnswer: '15 euros', explanation: '"Samen vijftien euro".' },
        { id: 'm3d2q-2', type: 'multiple_choice', prompt: '¿Cuánto paga cada uno?', options: ['7,50 euros', '15 euros', '5 euros', '10 euros'], correctAnswer: '7,50 euros', explanation: '"zeven euro vijftig per persoon".' },
        { id: 'm3d2q-3', type: 'multiple_choice', prompt: '¿Qué tomó Sara?', options: ['La sopa', 'El bocadillo', 'Una ensalada', 'Solo café'], correctAnswer: 'La sopa', explanation: '"Jij had de soep en ik het broodje".' },
        { id: 'm3d2q-4', type: 'multiple_choice', prompt: '¿Por qué le pide Sara un tikkie a Tom?', options: ['No lleva efectivo', 'No tiene tarjeta', 'Se le olvidó la cartera', 'Quiere invitar'], correctAnswer: 'No lleva efectivo', explanation: '"Ik heb geen cash bij me".' },
        { id: 'm3d2q-5', type: 'multiple_choice', prompt: '¿Cómo paga Tom en el restaurante?', options: ['Con tarjeta', 'En efectivo', 'Con tikkie', 'No paga'], correctAnswer: 'Con tarjeta', explanation: '"Ik betaal nu met pin".' },
        { id: 'm3d2q-6', type: 'true_false', prompt: 'La próxima vez invita Sara.', correctAnswer: 'verdadero', explanation: '"De volgende keer trakteer ik!"' },
        { id: 'm3d2q-7', type: 'fill_blank', prompt: 'Zullen we ___? (pagar la cuenta)', correctAnswer: 'afrekenen', alsoAccept: ['betalen'], hint: 'el verbo de pedir y pagar la cuenta', explanation: 'Afrekenen = ajustar cuentas, pagar. Es separable: "ik reken af".' },
        { id: 'm3d2q-8', type: 'multiple_choice', prompt: '¿Qué propone Sara para repartir la cuenta?', options: ['Que cada uno pague la mitad', 'Que pague ella todo', 'Pedir dos cuentas', 'Pagar en efectivo'], correctAnswer: 'Que cada uno pague la mitad', explanation: '"Zullen we gewoon delen? Ieder de helft."' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm3l2e-1',  type: 'fill_blank',      prompt: 'Ik ___ graag een koffie. (willen, ik)',                correctAnswer: 'wil',      hint: 'willen → con ik va la raíz' },
        { id: 'm3l2e-2',  type: 'fill_blank',      prompt: 'Hij ___ een broodje kaas. (nemen, hij)',               correctAnswer: 'neemt',    hint: 'nemen → hij: raíz + t (¡dobla la vocal!)' },
        { id: 'm3l2e-3',  type: 'fill_blank',      prompt: '___ ik de rekening, alstublieft? (mogen, ik)',         correctAnswer: 'Mag',      hint: 'mogen es irregular: cambia la vocal de la raíz' },
        { id: 'm3l2e-4',  type: 'multiple_choice', prompt: '¿Qué frase suena más educada y natural?', options: ['Ik wil koffie.', 'Ik wil graag koffie.', 'Koffie!', 'Geef koffie.'], correctAnswer: 'Ik wil graag koffie.', explanation: '"Graag" suaviza la frase y la hace más natural.' },
        { id: 'm3l2e-5',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta en una pregunta?', options: ['Jij wil koffie?', 'Wil jij koffie?', 'Wil jij koffiet?', 'Wilt jij koffie?'], correctAnswer: 'Wil jij koffie?', explanation: 'En preguntas, el verbo va primero: Wil jij…?' },
        { id: 'm3l2e-6',  type: 'order_sentence',  prompt: 'Ordena: "Quiero un café, por favor."', options: ['Ik', 'wil', 'graag', 'een', 'koffie,', 'alstublieft.'], correctAnswer: 'Ik wil graag een koffie, alstublieft.' },
        { id: 'm3l2e-7',  type: 'order_sentence',  prompt: 'Ordena: "¿Puedo pagar con tarjeta?"', options: ['Mag', 'ik', 'pinnen?'], correctAnswer: 'Mag ik pinnen?' },
        { id: 'm3l2e-8',  type: 'fill_blank',      prompt: 'Neem ___ soep? → pregunta con jij (nemen)',             correctAnswer: 'jij',      hint: 'la -t desaparece en preguntas informales' },
        { id: 'm3l2e-9',  type: 'multiple_choice', prompt: '¿Qué significa "Nog iets?"?', options: ['¿Algo más?', '¿Quiere pagar?', '¿Está aquí?', 'Aquí tiene.'], correctAnswer: '¿Algo más?', explanation: '"Nog iets?" = ¿Algo más? Se usa para preguntar si el cliente quiere otra cosa.' },
        { id: 'm3l2e-10', type: 'fill_blank',      prompt: 'Wij ___ graag soep en salade. (willen, wij)',          correctAnswer: 'willen',   hint: 'plural → infinitivo' },
        // Encuentra el error (de la presentación, pág. 11/15/16)
        { id: 'm3l2e-11', type: 'multiple_choice', prompt: 'Encuentra la frase CORRECTA (willen):', options: ['Ik willen graag koffie.', 'Ik wil graag koffie.', 'Ik graag wil koffie.', 'Ik wil koffie graag.'], correctAnswer: 'Ik wil graag koffie.', explanation: 'Con "ik" el verbo es "wil" (no "willen"), y "graag" va justo después del verbo.' },
        { id: 'm3l2e-12', type: 'multiple_choice', prompt: 'Encuentra la frase CORRECTA (nemen):', options: ['Hij neem soep.', 'Hij nemen soep.', 'Hij neemt soep.', 'Hij neemt soept.'], correctAnswer: 'Hij neemt soep.', explanation: 'Con "hij/zij" añadimos -t: "hij neemt".' },
        { id: 'm3l2e-13', type: 'multiple_choice', prompt: 'Pregunta con "jij". ¿Cuál es CORRECTA?', options: ['Neemt jij soep?', 'Neem jij soep?', 'Jij neemt soep?', 'Neemt jij soept?'], correctAnswer: 'Neem jij soep?', explanation: 'En preguntas con "jij" la -t desaparece: "Neem jij…?".' },
        { id: 'm3l2e-14', type: 'multiple_choice', prompt: '¿Dónde va "graag"?', options: ['Ik wil koffie graag.', 'Ik graag wil koffie.', 'Ik wil graag koffie.', 'Graag ik wil koffie.'], correctAnswer: 'Ik wil graag koffie.', explanation: '"graag" va justo después del verbo conjugado: "Ik wil graag koffie".' },
        { id: 'm3l2e-15', type: 'order_sentence',  prompt: 'Ordena: "También tomo un café."', options: ['Ik', 'neem', 'ook', 'een', 'koffie.'], correctAnswer: 'Ik neem ook een koffie.' },
        { id: 'm3l2e-16', type: 'match_pairs', prompt: 'Une cada forma del verbo con su significado', correctAnswer: '', pairs: [
          { left: 'ik wil', right: 'yo quiero' },
          { left: 'hij neemt', right: 'él toma' },
          { left: 'wij willen', right: 'nosotros queremos' },
          { left: 'mag ik?', right: '¿puedo?' },
        ] },
        { id: 'm3l2e-17', type: 'fill_blank', prompt: 'Wij ___ soep. (nemen, wij)', correctAnswer: 'nemen', hint: 'plural → infinitivo' },
        { id: 'm3l2e-18', type: 'fill_blank', prompt: '___ ik hier zitten? (mogen, ik)', correctAnswer: 'Mag', hint: 'mogen es irregular: cambia la vocal de la raíz' },
        { id: 'm3l2e-19', type: 'multiple_choice', prompt: '"Ik neem koffie" expresa…', options: ['un deseo', 'una decisión ya tomada', 'una pregunta', 'una negación'], correctAnswer: 'una decisión ya tomada', explanation: '"nemen" = ya elegiste. "willen" = deseo.' },
        { id: 'm3l2e-20', type: 'true_false', prompt: '"Mag ik…?" suena educado para pedir.', correctAnswer: 'verdadero', explanation: 'Sí, es la forma más educada para pedir o pedir permiso.' },
        { id: 'm3l2e-21', type: 'order_sentence', prompt: 'Ordena: "¿Me trae la cuenta, por favor?"', options: ['Mag', 'ik', 'de', 'rekening,', 'alstublieft?'], correctAnswer: 'Mag ik de rekening, alstublieft?' },
        { id: 'm3l2e-22', type: 'word_scramble', prompt: '¿Cómo se dice "por favor" (formal)?', correctAnswer: 'alstublieft', hint: 'por favor / aquí tiene' },
        { id: 'm3l2e-23', type: 'letter_dash', prompt: 'Completa: "la cuenta"', correctAnswer: 'rekening', hint: 'de ___' },
        { id: 'm3l2e-24', type: 'multiple_choice', prompt: '¿Cómo pides un café de forma educada?', options: ['Koffie!', 'Ik wil koffie.', 'Ik wil graag een koffie.', 'Geef koffie.'], correctAnswer: 'Ik wil graag een koffie.', explanation: '"graag" hace la frase educada y natural.' },
        // ── Más emparejar (match_pairs) ──
        { id: 'm3l2e-25', type: 'match_pairs', prompt: 'Une cada expresión con su significado', correctAnswer: '', pairs: [
          { left: 'Alstublieft', right: 'por favor / aquí tiene' },
          { left: 'Dank u wel', right: 'gracias' },
          { left: 'Nog iets?', right: '¿algo más?' },
          { left: 'Mag ik pinnen?', right: '¿puedo pagar con tarjeta?' },
        ] },
        { id: 'm3l2e-26', type: 'match_pairs', prompt: 'Une cada bebida/comida con su traducción', correctAnswer: '', pairs: [
          { left: 'de koffie', right: 'el café' },
          { left: 'het broodje kaas', right: 'el bocadillo de queso' },
          { left: 'de friet', right: 'las patatas fritas' },
          { left: 'de rekening', right: 'la cuenta' },
        ] },
        // ── Más Verdadero/Falso ──
        { id: 'm3l2e-27', type: 'true_false', prompt: 'Con "ik" se dice "ik willen".', correctAnswer: 'falso', explanation: 'Con "ik" es "ik wil" (no "willen").' },
        { id: 'm3l2e-28', type: 'true_false', prompt: 'En "Neem jij soep?" la -t desaparece.', correctAnswer: 'verdadero', explanation: 'En preguntas con "jij" la -t desaparece: "Neem jij…?".' },
        { id: 'm3l2e-29', type: 'true_false', prompt: '"Ik neem een cola" expresa una decisión ya tomada.', correctAnswer: 'verdadero', explanation: '"nemen" = ya elegiste; "willen" = deseo.' },
        // ── Más word_scramble ──
        { id: 'm3l2e-30', type: 'word_scramble', prompt: '¿Cómo se dice "pagar con tarjeta"?', correctAnswer: 'pinnen' },
        { id: 'm3l2e-31', type: 'word_scramble', prompt: '¿Cómo se dice "el camarero"?', correctAnswer: 'ober', hint: 'de ___' },
        // ── Más letter_dash ──
        { id: 'm3l2e-32', type: 'letter_dash', prompt: 'Completa: "tomar / pedir"', correctAnswer: 'nemen', hint: 'verbo: tomar' },
        { id: 'm3l2e-33', type: 'letter_dash', prompt: 'Completa: "pagar"', correctAnswer: 'betalen', hint: 'verbo: pagar' },
        // ── Odd one out (nuevo) ──
        { id: 'm3l2e-34', type: 'odd_one_out', prompt: '¿Cuál NO es una bebida?', options: ['koffie', 'thee', 'cola', 'broodje'], correctAnswer: 'broodje', explanation: '"broodje" (bocadillo) es comida; las demás son bebidas.' },
        { id: 'm3l2e-35', type: 'odd_one_out', prompt: '¿Cuál NO es un verbo de esta lección?', options: ['willen', 'nemen', 'mogen', 'rekening'], correctAnswer: 'rekening', explanation: '"rekening" (cuenta) es un sustantivo, no un verbo.' },
        // ── Emoji choice (nuevo) ──
        { id: 'm3l2e-36', type: 'emoji_choice', prompt: '¿Cuál es "de koffie"?', options: ['☕', '🍵', '🥤', '🍟'], correctAnswer: '☕', explanation: '"de koffie" = el café ☕.' },
        { id: 'm3l2e-37', type: 'emoji_choice', prompt: '¿Cuál es "de friet"?', options: ['🍟', '🥗', '🥖', '🍲'], correctAnswer: '🍟', explanation: '"de friet" = las patatas fritas 🍟.' },
        // ── Escucha y elige (nuevo, TTS) ──
        { id: 'm3l2e-38', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Ik wil graag koffie."', options: ['Quiero un café', 'Tomo un té', '¿Me trae la cuenta?', '¿Algo más?'], correctAnswer: 'Quiero un café', explanation: '"Ik wil graag koffie" = quiero un café.' },
        { id: 'm3l2e-39', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Mag ik de rekening, alstublieft?"', options: ['¿Me trae la cuenta, por favor?', 'Quiero un bocadillo', '¿Puedo sentarme?', 'No, es todo'], correctAnswer: '¿Me trae la cuenta, por favor?', explanation: '"Mag ik de rekening?" = ¿me trae la cuenta?' },
        // ── Memory NL↔ES (nuevo) ──
        { id: 'm3l2e-40', type: 'pair_memory', prompt: 'Empareja neerlandés y español', correctAnswer: '', pairs: [
          { left: 'willen', right: 'querer' },
          { left: 'nemen', right: 'tomar' },
          { left: 'mogen', right: 'poder' },
          { left: 'betalen', right: 'pagar' },
        ] },
        { id: 'm3l2e-r1', type: 'emoji_choice', prompt: '¿Cuál es "de cola"?', options: ['🥤', '☕', '🍵', '🍟'], correctAnswer: '🥤', explanation: '"de cola" = la cola 🥤.' },
        { id: 'm3l2e-r2', type: 'odd_one_out', prompt: '¿Cuál NO es comida?', options: ['broodje', 'soep', 'friet', 'betalen'], correctAnswer: 'betalen', explanation: '"betalen" (pagar) es un verbo, no comida.' },
        // ── Del pack de ejercicios del profe (deel 3: willen, nemen, mogen) ──
        { id: 'm3l2e-41', type: 'fill_blank', prompt: 'Hij ___ koffie. (willen)', correctAnswer: 'wil', hint: 'ojo: con hij este verbo NO lleva -t', explanation: 'Lo normal sería "hij wilt", pero willen es la excepción: hij/zij wil. Con jij sí lleva: jij wilt.' },
        { id: 'm3l2e-42', type: 'fill_blank', prompt: 'Zij ___ melk. (willen, ellos)', correctAnswer: 'willen', hint: 'plural' },
        { id: 'm3l2e-43', type: 'fill_blank', prompt: 'Hij ___ thee. (nemen)', correctAnswer: 'neemt', hint: 'raíz neem + t' },
        { id: 'm3l2e-44', type: 'fill_blank', prompt: 'Wij ___ salade. (nemen)', correctAnswer: 'nemen', hint: 'plural → verbo entero' },
        { id: 'm3l2e-45', type: 'fill_blank', prompt: '___ ik zitten? (mogen)', correctAnswer: 'Mag', hint: 'con ik' },
        { id: 'm3l2e-46', type: 'fill_blank', prompt: '___ wij betalen? (mogen)', correctAnswer: 'Mogen', hint: 'con wij' },
        { id: 'm3l2e-47', type: 'fill_blank', prompt: '___ hij pinnen? (mogen)', correctAnswer: 'Mag', hint: 'con hij', explanation: 'Pinnen = pagar con tarjeta.' },
        { id: 'm3l2e-48', type: 'multiple_choice', prompt: 'Completa: "___ ik de rekening?"', options: ['Mag', 'Wil', 'Neem', 'Mogen'], correctAnswer: 'Mag', explanation: '"Mag ik de rekening?" = ¿me trae la cuenta?' },
        { id: 'm3l2e-49', type: 'multiple_choice', prompt: 'Completa: "Wij ___ soep."', options: ['nemen', 'neemt', 'neem', 'mogen'], correctAnswer: 'nemen', explanation: 'Wij → nemen.' },
        { id: 'm3l2e-50', type: 'order_sentence', prompt: 'Ordena: "¿Puedo sentarme aquí?"', options: ['Mag', 'ik', 'hier', 'zitten?'], correctAnswer: 'Mag ik hier zitten?' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN: Les 3
───────────────────────────────────────────────────────────────────────────── */

const m3_les3: Lesson = {
  id: 'm3-les-3-grammatica',
  moduleId: 'boodschappen',
  title: 'Les 3 — Grammatica | Vragende woorden',
  subtitle: 'Hacer preguntas en neerlandés',
  order: 3,
  learningObjective: 'Hacer preguntas de sí/no y con palabras interrogativas sobre comida y bebida',
  estimatedMinutes: 25,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Vragende woorden — hacer preguntas',
      intro: 'En esta lección aprendes a hacer preguntas de sí/no y con palabras interrogativas, y a negar con "geen".',
      objectives: [
        'Hacer preguntas de sí/no (verbo + sujeto)',
        'Hacer preguntas con W-vragen (wat, waar, wanneer, wie, hoeveel)',
        'Negar con "geen"',
        'Decir el orden de palabras correcto en una pregunta',
      ],
      sections: [
        {
          heading: '❓ Preguntas sí/no',
          body: 'Empiezan con el **verbo + sujeto**. ¡Con "jij" la -t desaparece!',
          items: [
            { nl: 'Drink je koffie?', es: '¿Bebes café?' },
            { nl: 'Eet hij vlees?', es: '¿Come él carne?' },
            { nl: 'Wil je nog iets?', es: '¿Quieres algo más?' },
          ],
        },
        {
          heading: '🔤 W-vragen',
          items: [
            { nl: 'wat', es: 'qué' }, { nl: 'waar', es: 'dónde' }, { nl: 'wanneer', es: 'cuándo' },
            { nl: 'wie', es: 'quién' }, { nl: 'hoeveel', es: 'cuánto/cuántos' },
          ],
        },
        {
          heading: '🚫 Negación con "geen"',
          body: '**"geen"** niega un sustantivo: **"Nee, ik drink geen koffie."**',
          items: [
            { nl: 'Nee, ik drink geen koffie.', es: 'No, no bebo café.' },
            { nl: 'Ik eet geen vlees.', es: 'No como carne.' },
          ],
        },
        {
          heading: '⚠️ Errores comunes',
          items: [
            { nl: 'Drink jij koffie? (no "Jij drinkt koffie?")', es: 'el verbo va primero y sin -t' },
            { nl: 'Wat drink jij? (no "Wat jij drinkt?")', es: 'palabra interrogativa + verbo + sujeto' },
          ],
        },
      ],
      tip: 'Entonación: en una pregunta de sí/no la voz sube al final ↗.',
    },
    {
      type: 'vocabulary',
      items: [
        // Palabras interrogativas
        { id: 'm3l3v-wat',      dutch: 'wat',      spanish: 'qué',                   article: null,  emoji: '❓', color: '#0b7a4d', exampleNl: 'Wat drink je?',            exampleEs: '¿Qué bebes?',               category: 'vraagwoorden', difficulty: 'A0' },
        { id: 'm3l3v-waar',     dutch: 'waar',     spanish: 'dónde',                 article: null,  emoji: '📍', color: '#1a7a40', exampleNl: 'Waar eet je?',             exampleEs: '¿Dónde comes?',             category: 'vraagwoorden', difficulty: 'A0' },
        { id: 'm3l3v-wanneer',  dutch: 'wanneer',  spanish: 'cuándo',                article: null,  emoji: '⏰', color: '#0d6e33', exampleNl: 'Wanneer eten we?',          exampleEs: '¿Cuándo comemos?',          category: 'vraagwoorden', difficulty: 'A0' },
        { id: 'm3l3v-wie',      dutch: 'wie',      spanish: 'quién',                 article: null,  emoji: '👤', color: '#2e7d52', exampleNl: 'Wie komt er?',             exampleEs: '¿Quién viene?',             category: 'vraagwoorden', difficulty: 'A0' },
        { id: 'm3l3v-hoeveel',  dutch: 'hoeveel',  spanish: 'cuánto / cuánta / cuántos', article: null, emoji: '🔢', color: '#0b7a4d', exampleNl: 'Hoeveel suiker wil je?', exampleEs: '¿Cuánta azúcar quieres?',  category: 'vraagwoorden', difficulty: 'A0' },
        // Comida y bebida
        { id: 'm3l3v-koffie',   dutch: 'de koffie',  spanish: 'el café',     article: 'de',  emoji: '☕', color: '#1a7a40', exampleNl: 'Drink je koffie?',         exampleEs: '¿Bebes café?',              category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-thee',     dutch: 'de thee',    spanish: 'el té',       article: 'de',  emoji: '🍵', color: '#0d6e33', exampleNl: 'Wil je thee?',             exampleEs: '¿Quieres té?',              category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-water',    dutch: 'het water',  spanish: 'el agua',     article: 'het', emoji: '💧', color: '#2e7d52', exampleNl: 'Mag ik een glas water?',   exampleEs: '¿Me pone un vaso de agua?', category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-broodje',  dutch: 'het broodje',spanish: 'el bocadillo',article: 'het', emoji: '🥖', color: '#0b7a4d', exampleNl: 'Ik neem een broodje.',     exampleEs: 'Tomo un bocadillo.',        category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-suiker',   dutch: 'de suiker',  spanish: 'el azúcar',   article: 'de',  emoji: '🍬', color: '#1a7a40', exampleNl: 'Hoeveel suiker wil je?',   exampleEs: '¿Cuánta azúcar quieres?',  category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-vlees',    dutch: 'het vlees',  spanish: 'la carne',    article: 'het', emoji: '🥩', color: '#0d6e33', exampleNl: 'Ik eet geen vlees.',       exampleEs: 'No como carne.',            category: 'eten-drinken', difficulty: 'A0' },
        { id: 'm3l3v-vis',      dutch: 'de vis',     spanish: 'el pescado',  article: 'de',  emoji: '🐟', color: '#2e7d52', exampleNl: 'Eet jij vis?',             exampleEs: '¿Comes pescado?',           category: 'eten-drinken', difficulty: 'A0' },
        // Verbos útiles
        { id: 'm3l3v-drinken',  dutch: 'drinken',  spanish: 'beber',   article: null,  emoji: '🥤', color: '#0b7a4d', exampleNl: 'Wat drink je?',            exampleEs: '¿Qué bebes?',               category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l3v-eten',     dutch: 'eten',     spanish: 'comer',   article: null,  emoji: '🍽️', color: '#1a7a40', exampleNl: 'Wanneer eten we?',          exampleEs: '¿Cuándo comemos?',          category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l3v-willen',   dutch: 'willen',   spanish: 'querer',  article: null,  emoji: '💚', color: '#0d6e33', exampleNl: 'Wil je thee?',             exampleEs: '¿Quieres té?',              category: 'werkwoorden', difficulty: 'A0' },
        { id: 'm3l3v-komen',    dutch: 'komen',    spanish: 'venir',   article: null,  emoji: '🚶', color: '#2e7d52', exampleNl: 'Wie komt er?',             exampleEs: '¿Quién viene?',             category: 'werkwoorden', difficulty: 'A0' },
        // Negación
        { id: 'm3l3v-geen',     dutch: 'geen',     spanish: 'no / ningún / ninguna', article: null, emoji: '🚫', color: '#0b7a4d', exampleNl: 'Ik drink geen koffie.', exampleEs: 'No bebo café.',           category: 'grammatica', difficulty: 'A0' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3l3p-1',  dutch: 'Drink je koffie?',           spanish: '¿Bebes café?',                context: 'Ja/nee-vraag' },
        { id: 'm3l3p-2',  dutch: 'Wil je thee?',               spanish: '¿Quieres té?',                context: 'Ja/nee-vraag' },
        { id: 'm3l3p-3',  dutch: 'Wat drink je?',              spanish: '¿Qué bebes?',                 context: 'W-vraag' },
        { id: 'm3l3p-4',  dutch: 'Waar eet je?',               spanish: '¿Dónde comes?',               context: 'W-vraag' },
        { id: 'm3l3p-5',  dutch: 'Wanneer eten we?',            spanish: '¿Cuándo comemos?',            context: 'W-vraag' },
        { id: 'm3l3p-6',  dutch: 'Wie komt er?',               spanish: '¿Quién viene?',               context: 'W-vraag' },
        { id: 'm3l3p-7',  dutch: 'Hoeveel suiker wil je?',     spanish: '¿Cuánta azúcar quieres?',     context: 'W-vraag' },
        { id: 'm3l3p-8',  dutch: 'Nee, ik drink geen koffie.', spanish: 'No, no bebo café.',           context: 'Negatie met geen' },
        { id: 'm3l3p-9',  dutch: 'Ja, ik wil thee.',           spanish: 'Sí, quiero té.',              context: 'Bevestigend antwoord' },
        { id: 'm3l3p-10', dutch: 'Ik eet geen vlees.',         spanish: 'No como carne.',              context: 'Negatie met geen' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'De Nederlandse supermarkt',
      textNl: `In Nederland zijn er meer dan vierduizend supermarkten.

De grote namen
Albert Heijn is de grootste. Daarna komen Jumbo, Lidl en Aldi. Albert Heijn heeft meer dan duizend winkels in het land.

Hoe laat is het open?
De meeste supermarkten gaan om acht uur open en om tien uur dicht. Ook op zondag zijn ze open, meestal vanaf twaalf uur. In kleine dorpen sluiten de winkels eerder.

Wat vraag je in de winkel?
Wie iets niet vindt, vraagt het gewoon: waar is de melk? Of: hebben jullie verse vis? De mensen in de winkel helpen graag.

De bonuskaart
Bijna elke supermarkt heeft een kaart met korting. Zonder die kaart betaal je meer. Veel mensen hebben de app op hun telefoon.`,
      textEs: `En Países Bajos hay más de cuatro mil supermercados.

Los nombres grandes
Albert Heijn es el más grande. Después vienen Jumbo, Lidl y Aldi. Albert Heijn tiene más de mil tiendas en el país.

¿A qué hora abre?
La mayoría de los supermercados abre a las ocho y cierra a las diez. También abren el domingo, normalmente a partir de las doce. En los pueblos pequeños las tiendas cierran antes.

¿Qué preguntas en la tienda?
Quien no encuentra algo, lo pregunta sin más: ¿dónde está la leche? O: ¿tenéis pescado fresco? La gente de la tienda ayuda encantada.

La tarjeta de descuento
Casi todos los supermercados tienen una tarjeta con descuento. Sin esa tarjeta pagas más. Mucha gente lleva la app en el móvil.`,
      exercises: [
        { id: 'm3l3lz-1', type: 'multiple_choice', prompt: '¿Cuántos supermercados hay?', options: ['Más de cuatro mil', 'Más de mil', 'Unos cien', 'No lo dice'], correctAnswer: 'Más de cuatro mil', explanation: '"meer dan vierduizend supermarkten".' },
        { id: 'm3l3lz-2', type: 'multiple_choice', prompt: '¿Cuál es el supermercado más grande?', options: ['Albert Heijn', 'Jumbo', 'Lidl', 'Aldi'], correctAnswer: 'Albert Heijn', explanation: '"Albert Heijn is de grootste."' },
        { id: 'm3l3lz-3', type: 'multiple_choice', prompt: '¿Cuántas tiendas tiene?', options: ['Más de mil', 'Más de cien', 'Más de diez mil', 'No lo dice'], correctAnswer: 'Más de mil', explanation: '"meer dan duizend winkels".' },
        { id: 'm3l3lz-4', type: 'multiple_choice', prompt: '¿A qué hora abre la mayoría?', options: ['A las ocho', 'A las diez', 'A las doce', 'A las nueve'], correctAnswer: 'A las ocho', explanation: '"gaan om acht uur open".' },
        { id: 'm3l3lz-5', type: 'multiple_choice', prompt: '¿Y a qué hora cierran?', options: ['A las diez', 'A las ocho', 'A las seis', 'A las doce'], correctAnswer: 'A las diez', explanation: '"om tien uur dicht".' },
        { id: 'm3l3lz-6', type: 'multiple_choice', prompt: '¿Desde qué hora abren el domingo?', options: ['Desde las doce', 'Desde las ocho', 'No abren', 'Desde las diez'], correctAnswer: 'Desde las doce', explanation: '"op zondag… meestal vanaf twaalf uur".' },
        { id: 'm3l3lz-7', type: 'true_false', prompt: 'En los pueblos pequeños las tiendas cierran más tarde.', correctAnswer: 'falso', explanation: '"In kleine dorpen sluiten de winkels eerder": cierran antes.' },
        { id: 'm3l3lz-8', type: 'multiple_choice', prompt: '¿Qué pasa si no llevas la tarjeta de descuento?', options: ['Pagas más', 'No te dejan comprar', 'Pagas igual', 'Te dan un regalo'], correctAnswer: 'Pagas más', explanation: '"Zonder die kaart betaal je meer."' },
        { id: 'm3l3lz-9', type: 'fill_blank', prompt: '___ is de melk? (¿dónde?)', correctAnswer: 'Waar', hint: 'palabra interrogativa de lugar' },
        { id: 'm3l3lz-10', type: 'fill_blank', prompt: '___ laat gaat de winkel open? (¿a qué hora?)', correctAnswer: 'Hoe', hint: 'Es la misma palabra de «… gaat het?»' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d3',
        title: 'Dialoog – Wat eten we vanavond?',
        context: 'Tom en Sara plannen samen het avondeten thuis. Ze stellen elkaar veel vragen.',
        lines: [
          { id: 'm3d3-1',  speaker: 'Tom',  dutch: 'Hé Sara, heb jij honger?',                       spanish: 'Oye Sara, ¿tienes hambre?' },
          { id: 'm3d3-2',  speaker: 'Sara', dutch: 'Ja, een beetje. Wat eten we vanavond?',          spanish: 'Sí, un poco. ¿Qué comemos esta noche?' },
          { id: 'm3d3-3',  speaker: 'Tom',  dutch: 'Goede vraag. Wie kookt vandaag?',                spanish: 'Buena pregunta. ¿Quién cocina hoy?' },
          { id: 'm3d3-4',  speaker: 'Sara', dutch: 'Jij kookt! Ik kook morgen. Wat kun je maken?',   spanish: '¡Cocinas tú! Yo cocino mañana. ¿Qué sabes hacer?' },
          { id: 'm3d3-5',  speaker: 'Tom',  dutch: 'Ik kan soep of pasta maken. Wat wil jij?',       spanish: 'Puedo hacer sopa o pasta. ¿Qué quieres tú?' },
          { id: 'm3d3-6',  speaker: 'Sara', dutch: 'Pasta klinkt lekker. Eet jij ook groente?',      spanish: 'La pasta suena rica. ¿Tú también comes verdura?' },
          { id: 'm3d3-7',  speaker: 'Tom',  dutch: 'Ja, natuurlijk. Hoeveel mensen komen er?',       spanish: 'Sí, claro. ¿Cuánta gente viene?' },
          { id: 'm3d3-8',  speaker: 'Sara', dutch: 'Alleen wij twee. Misschien komt Lisa ook.',      spanish: 'Solo nosotros dos. Quizá venga Lisa también.' },
          { id: 'm3d3-9',  speaker: 'Tom',  dutch: 'Oké. Waar is de supermarkt? Ik heb geen pasta meer.', spanish: 'Vale. ¿Dónde está el supermercado? Ya no tengo pasta.' },
          { id: 'm3d3-10', speaker: 'Sara', dutch: 'Om de hoek. Wanneer gaan we?',                   spanish: 'A la vuelta de la esquina. ¿Cuándo vamos?' },
          { id: 'm3d3-11', speaker: 'Tom',  dutch: 'Nu! Kom, we gaan samen.',                        spanish: '¡Ahora! Venga, vamos juntos.' },
          { id: 'm3d3-12', speaker: 'Sara', dutch: 'Leuk! Ik heb geen geld bij me. Mag ik later betalen?', spanish: '¡Genial! No llevo dinero. ¿Puedo pagar luego?' },
          { id: 'm3d3-13', speaker: 'Tom',  dutch: 'Geen probleem!',                                 spanish: '¡Sin problema!' },
        ],
      },
      exercises: [
        { id: 'm3d3q-1', type: 'multiple_choice', prompt: '¿Quién cocina hoy?', options: ['Tom', 'Sara', 'Lisa', 'Nadie'], correctAnswer: 'Tom', explanation: '"Jij kookt! Ik kook morgen".' },
        { id: 'm3d3q-2', type: 'multiple_choice', prompt: '¿Qué van a comer?', options: ['Pasta', 'Sopa', 'Pizza', 'Ensalada'], correctAnswer: 'Pasta', explanation: '"Pasta klinkt lekker".' },
        { id: 'm3d3q-3', type: 'multiple_choice', prompt: '¿Cuánta gente viene?', options: ['Ellos dos, y quizá Lisa', 'Cinco personas', 'Solo Tom', 'Toda la familia'], correctAnswer: 'Ellos dos, y quizá Lisa', explanation: '"Alleen wij twee. Misschien komt Lisa ook".' },
        { id: 'm3d3q-4', type: 'multiple_choice', prompt: '¿Dónde está el supermercado?', options: ['A la vuelta de la esquina', 'Al lado del puente', 'En el centro', 'Muy lejos'], correctAnswer: 'A la vuelta de la esquina', explanation: '"Om de hoek".' },
        { id: 'm3d3q-5', type: 'multiple_choice', prompt: '¿Por qué tienen que ir a comprar?', options: ['No queda pasta', 'No queda pan', 'No hay verdura', 'Viene Lisa'], correctAnswer: 'No queda pasta', explanation: '"Ik heb geen pasta meer".' },
        { id: 'm3d3q-6', type: 'true_false', prompt: 'Sara lleva dinero encima.', correctAnswer: 'falso', explanation: '"Ik heb geen geld bij me. Mag ik later betalen?"' },
        { id: 'm3d3q-7', type: 'fill_blank', prompt: '___ kookt vandaag? (quién)', correctAnswer: 'Wie', hint: 'la pregunta por la persona', explanation: 'Wie = quién. No confundir con wat (qué).' },
        { id: 'm3d3q-8', type: 'multiple_choice', prompt: '¿Qué palabra se usa para preguntar por una cantidad?', options: ['Hoeveel', 'Hoe', 'Waar', 'Wanneer'], correctAnswer: 'Hoeveel', explanation: '"Hoeveel mensen komen er?" = ¿cuánta gente viene?' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm3l3e-1', type: 'fill_blank',      prompt: '______ drink je? (qué)',                                       correctAnswer: 'Wat',            hint: 'Pista: qué' },
        { id: 'm3l3e-2', type: 'fill_blank',      prompt: '______ eet je? (dónde)',                                       correctAnswer: 'Waar',           hint: 'Pista: dónde' },
        { id: 'm3l3e-3', type: 'fill_blank',      prompt: '______ eten we? (cuándo)',                                     correctAnswer: 'Wanneer',        hint: 'Pista: cuándo' },
        { id: 'm3l3e-4', type: 'fill_blank',      prompt: 'Nee, ik drink ______ koffie.',                                 correctAnswer: 'geen',           hint: 'Pista: negación con sustantivos' },
        { id: 'm3l3e-5', type: 'multiple_choice', prompt: '¿Cuál es la pregunta correcta para preguntar "¿qué bebes?"?', options: ['Wat drink jij?', 'Wat jij drinkt?', 'Drink wat jij?'], correctAnswer: 'Wat drink jij?', explanation: 'W-vraag: palabra interrogativa + verbo + sujeto.' },
        { id: 'm3l3e-6', type: 'multiple_choice', prompt: '¿Cuál es la forma correcta de hacer una pregunta sí/no?',     options: ['Jij drinkt koffie?', 'Drink jij koffie?', 'Koffie drink jij?'], correctAnswer: 'Drink jij koffie?', explanation: 'Ja/nee-vraag: verbo + sujeto + complemento.' },
        { id: 'm3l3e-7', type: 'order_sentence',  prompt: 'Ordena: "¿Cuánta azúcar quieres?"', options: ['Hoeveel', 'suiker', 'wil', 'je?'], correctAnswer: 'Hoeveel suiker wil je?' },
        { id: 'm3l3e-8', type: 'fill_blank',      prompt: 'Wil je thee? → Nee, ik wil ______ thee.',                     correctAnswer: 'geen',           hint: 'Pista: negación con sustantivos' },
        { id: 'm3l3e-9',  type: 'match_pairs',     prompt: 'Une cada palabra interrogativa con su significado', correctAnswer: '', pairs: [
          { left: 'wat', right: 'qué' },
          { left: 'waar', right: 'dónde' },
          { left: 'wanneer', right: 'cuándo' },
          { left: 'wie', right: 'quién' },
        ] },
        { id: 'm3l3e-10', type: 'true_false',      prompt: 'En una pregunta sí/no el verbo va PRIMERO: "Drink jij koffie?".', correctAnswer: 'verdadero', explanation: 'Correcto: verbo + sujeto. "Jij drinkt koffie?" es incorrecto.' },
        { id: 'm3l3e-11', type: 'odd_one_out',     prompt: '¿Cuál NO es una palabra interrogativa?', options: ['wat', 'waar', 'geen', 'wie'], correctAnswer: 'geen', explanation: '"geen" es una negación, no una pregunta.' },
        { id: 'm3l3e-12', type: 'order_sentence',  prompt: 'Ordena la pregunta: "¿Qué bebes?"', options: ['Wat', 'drink', 'jij?'], correctAnswer: 'Wat drink jij?' },
        { id: 'm3l3e-13', type: 'multiple_choice', prompt: 'Corrige: "Jij drinkt koffie?"', options: ['Drink jij koffie?', 'Drinkt jij koffie?', 'Koffie jij drinkt?'], correctAnswer: 'Drink jij koffie?', explanation: 'Verbo primero y sin -t con "jij".' },
        { id: 'm3l3e-14', type: 'fill_blank', prompt: '______ komt er? (quién)', correctAnswer: 'Wie' },
        { id: 'm3l3e-15', type: 'fill_blank', prompt: 'Eet je vis? → Nee, ik eet ______ vis.', correctAnswer: 'geen', hint: 'negación de un sustantivo' },
        { id: 'm3l3e-16', type: 'order_sentence', prompt: 'Ordena: "¿Cuándo comemos?"', options: ['Wanneer', 'eten', 'we?'], correctAnswer: 'Wanneer eten we?' },
        { id: 'm3l3e-17', type: 'true_false', prompt: '"geen" se usa para negar un sustantivo.', correctAnswer: 'verdadero', explanation: 'Sí: "Ik drink geen koffie" = no bebo café.' },
        { id: 'm3l3e-18', type: 'multiple_choice', prompt: '¿Qué significa "Hoeveel suiker wil je?"?', options: ['¿Quieres azúcar?', '¿Cuánta azúcar quieres?', '¿Dónde está el azúcar?', '¿Tienes azúcar?'], correctAnswer: '¿Cuánta azúcar quieres?', explanation: '"hoeveel" = cuánto/cuánta.' },
        { id: 'm3l3e-19', type: 'word_scramble', prompt: '¿Cómo se dice "cuándo"?', correctAnswer: 'wanneer' },
        { id: 'm3l3e-20', type: 'letter_dash', prompt: 'Completa: "cuánto / cuántos"', correctAnswer: 'hoeveel', hint: 'palabra interrogativa' },
        { id: 'm3l3e-21', type: 'order_sentence', prompt: 'Responde negando: "No, no como pescado."', options: ['Nee,', 'ik', 'eet', 'geen', 'vis.'], correctAnswer: 'Nee, ik eet geen vis.' },
        // Emoji
        { id: 'm3l3e-22', type: 'emoji_choice', prompt: '¿Cuál es "het water"?', options: ['💧', '☕', '🍵', '🥩'], correctAnswer: '💧', explanation: '"het water" = el agua 💧.' },
        { id: 'm3l3e-23', type: 'emoji_choice', prompt: '¿Cuál es "de vis"?', options: ['🐟', '🥩', '🥖', '🍬'], correctAnswer: '🐟', explanation: '"de vis" = el pescado 🐟.' },
        // Escucha y elige (TTS)
        { id: 'm3l3e-24', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Wie kookt vandaag?"', options: ['¿Quién cocina hoy?', '¿Qué comemos?', '¿Dónde comes?', '¿Cuándo comemos?'], correctAnswer: '¿Quién cocina hoy?', explanation: '"wie" = quién.' },
        { id: 'm3l3e-25', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Heb jij honger?"', options: ['¿Tienes hambre?', '¿Bebes café?', '¿Quieres té?', '¿Vienes hoy?'], correctAnswer: '¿Tienes hambre?', explanation: '"honger" = hambre.' },
        // Memory NL↔ES de palabras interrogativas
        { id: 'm3l3e-26', type: 'pair_memory', prompt: 'Empareja la palabra interrogativa con su significado', correctAnswer: '', pairs: [
          { left: 'wat', right: 'qué' },
          { left: 'waar', right: 'dónde' },
          { left: 'wanneer', right: 'cuándo' },
          { left: 'hoeveel', right: 'cuánto' },
        ] },
        { id: 'm3l3e-r1', type: 'match_pairs', prompt: 'Une la palabra interrogativa con su significado', correctAnswer: '', pairs: [ { left: 'wat', right: 'qué' }, { left: 'waar', right: 'dónde' }, { left: 'wanneer', right: 'cuándo' }, { left: 'wie', right: 'quién' } ] },
        { id: 'm3l3e-r2', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [ { left: 'hoeveel', right: 'cuánto' }, { left: 'koffie', right: 'café' }, { left: 'water', right: 'agua' }, { left: 'vlees', right: 'carne' } ] },
        { id: 'm3l3e-r3', type: 'word_scramble', prompt: '¿Cómo se dice "dónde"?', correctAnswer: 'waar', hint: 'palabra interrogativa' },
        { id: 'm3l3e-r4', type: 'word_scramble', prompt: '¿Cómo se dice "quién"?', correctAnswer: 'wie', hint: 'palabra interrogativa' },
        { id: 'm3l3e-r5', type: 'emoji_choice', prompt: '¿Cuál es "de koffie"?', options: ['☕', '🍵', '💧', '🥩'], correctAnswer: '☕', explanation: '"de koffie" = el café ☕.' },
        { id: 'm3l3e-r6', type: 'multiple_choice', prompt: 'Completa: "___ kookt vandaag?" (quién)', options: ['Wie', 'Wat', 'Waar', 'Wanneer'], correctAnswer: 'Wie', explanation: '"wie" = quién. Va delante del verbo: Wie kookt vandaag?' },
        { id: 'm3l3e-r7', type: 'odd_one_out', prompt: '¿Cuál NO es una bebida?', options: ['koffie', 'thee', 'water', 'vlees'], correctAnswer: 'vlees', explanation: '"vlees" (carne) es comida.' },
        { id: 'm3l3e-r8', type: 'letter_dash', prompt: 'Completa: "qué"', correctAnswer: 'wat', hint: 'palabra interrogativa' },
        { id: 'm3l3e-r9', type: 'letter_dash', prompt: 'Completa: "dónde"', correctAnswer: 'waar', hint: 'palabra interrogativa' },
        // ── Del pack de ejercicios del profe (deel 4: hacer preguntas) ──
        { id: 'm3l3e-27', type: 'order_sentence', prompt: 'Forma la pregunta: "jij / koffie drinken"', options: ['Drink', 'jij', 'koffie?'], correctAnswer: 'Drink jij koffie?', explanation: 'Pregunta de sí/no: el verbo va primero. Y con jij detrás, sin -t.' },
        { id: 'm3l3e-28', type: 'order_sentence', prompt: 'Forma la pregunta: "hij / vlees eten"', options: ['Eet', 'hij', 'vlees?'], correctAnswer: 'Eet hij vlees?' },
        { id: 'm3l3e-29', type: 'order_sentence', prompt: 'Forma la pregunta: "jullie / thee nemen"', options: ['Nemen', 'jullie', 'thee?'], correctAnswer: 'Nemen jullie thee?' },
        { id: 'm3l3e-30', type: 'order_sentence', prompt: 'Forma la pregunta: "wij / soep eten"', options: ['Eten', 'wij', 'soep?'], correctAnswer: 'Eten wij soep?' },
        { id: 'm3l3e-31', type: 'fill_blank', prompt: '___ eet jij graag? (qué)', correctAnswer: 'Wat' },
        { id: 'm3l3e-32', type: 'fill_blank', prompt: '___ koop je brood? (dónde)', correctAnswer: 'Waar' },
        { id: 'm3l3e-33', type: 'fill_blank', prompt: '___ eet je? (cuándo)', correctAnswer: 'Wanneer' },
        { id: 'm3l3e-34', type: 'fill_blank', prompt: '___ koffie wil je? (cuánto)', correctAnswer: 'Hoeveel' },
        { id: 'm3l3e-35', type: 'multiple_choice', prompt: '"Wat eet jij graag?" ¿Cuál es una respuesta correcta?', options: ['Ik eet graag pizza', 'Ik graag eet pizza', 'Graag ik eet pizza', 'Eet ik graag pizza'], correctAnswer: 'Ik eet graag pizza', explanation: 'Graag va justo después del verbo.' },
        { id: 'm3l3e-36', type: 'write_answer', prompt: 'Responde: "Waar koop je brood?" (en el supermercado)', correctAnswer: 'Ik koop brood in de supermarkt', hint: 'Repite el verbo de la pregunta · «en» = in' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN: Les 4 (Voegwoorden)
───────────────────────────────────────────────────────────────────────────── */

const m3_les4: Lesson = {
  id: 'm3-les-4-voegwoorden',
  moduleId: 'boodschappen',
  title: 'Les 4 — Grammatica | Voegwoorden',
  subtitle: 'Conectar frases: en, maar, of, want',
  order: 4,
  learningObjective: 'Unir dos frases cortas con en, maar, of y want manteniendo el orden de palabras',
  estimatedMinutes: 25,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Voegwoorden — conectar frases',
      intro: 'Las conjunciones unen dos frases o palabras. Con en, maar, of y want el orden de palabras se mantiene igual.',
      objectives: [
        'Reconocer las conjunciones en, maar, of, want',
        'Unir dos frases cortas en una sola',
        'Entender que el orden de palabras no cambia',
      ],
      sections: [
        {
          heading: '🔗 Las cuatro conjunciones',
          items: [
            { nl: 'en', es: 'y (añadir información)' },
            { nl: 'maar', es: 'pero (contraste)' },
            { nl: 'of', es: 'o (elección)' },
            { nl: 'want', es: 'porque (dar una razón)' },
          ],
        },
        {
          heading: '🧩 Ejemplos',
          items: [
            { nl: 'Ik drink koffie en ik eet een koekje.', es: 'Bebo café y como una galleta.' },
            { nl: 'Ik hou van pizza, maar ik eet niet elke dag pizza.', es: 'Me gusta la pizza, pero no como pizza cada día.' },
            { nl: 'Wil je thee of koffie?', es: '¿Quieres té o café?' },
            { nl: 'Ik ga naar de supermarkt, want ik heb geen brood.', es: 'Voy al super porque no tengo pan.' },
          ],
        },
        {
          heading: '📐 Orden de palabras',
          body: 'sujeto + verbo + resto **+ voegwoord +** sujeto + verbo + resto. El orden **no cambia**.',
        },
      ],
      tip: 'Usa "want" para dar una razón y "maar" solo cuando hay un contraste de verdad.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm3l4v-en',     dutch: 'en',     spanish: 'y',                article: null, emoji: '➕', color: '#0b7a4d', exampleNl: 'brood en kaas',                       exampleEs: 'pan y queso',                      category: 'voegwoorden', difficulty: 'A1' },
        { id: 'm3l4v-maar',   dutch: 'maar',   spanish: 'pero',             article: null, emoji: '↔️', color: '#1a7a40', exampleNl: 'lekker, maar koud',                   exampleEs: 'rico, pero frío',                  category: 'voegwoorden', difficulty: 'A1' },
        { id: 'm3l4v-of',     dutch: 'of',     spanish: 'o',                article: null, emoji: '🔀', color: '#0d6e33', exampleNl: 'soep of salade',                      exampleEs: 'sopa o ensalada',                  category: 'voegwoorden', difficulty: 'A1' },
        { id: 'm3l4v-want',   dutch: 'want',   spanish: 'porque',           article: null, emoji: '💡', color: '#2e7d52', exampleNl: 'Ik drink water, want ik heb dorst.',  exampleEs: 'Bebo agua porque tengo sed.',      category: 'voegwoorden', difficulty: 'A1' },
        { id: 'm3l4v-koekje', dutch: 'het koekje', spanish: 'la galleta',   article: 'het', emoji: '🍪', color: '#0b7a4d', exampleNl: 'Ik eet een koekje bij de koffie.',  exampleEs: 'Como una galleta con el café.',    category: 'eten', difficulty: 'A1' },
        { id: 'm3l4v-honger', dutch: 'de honger', spanish: 'el hambre',     article: 'de',  emoji: '😋', color: '#1a7a40', exampleNl: 'Ik heb honger.',                     exampleEs: 'Tengo hambre.',                    category: 'gevoel', difficulty: 'A1' },
        { id: 'm3l4v-dorst',  dutch: 'de dorst',  spanish: 'la sed',        article: 'de',  emoji: '💦', color: '#0d6e33', exampleNl: 'Ik heb dorst.',                      exampleEs: 'Tengo sed.',                       category: 'gevoel', difficulty: 'A1' },
        { id: 'm3l4v-moe',    dutch: 'moe',    spanish: 'cansado/a',        article: null, emoji: '😴', color: '#2e7d52', exampleNl: 'Ik ga naar huis, want ik ben moe.',  exampleEs: 'Voy a casa porque estoy cansado.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm3l4v-dicht',  dutch: 'dicht',  spanish: 'cerrado',          article: null, emoji: '🔒', color: '#0b7a4d', exampleNl: 'Het restaurant is dicht.',           exampleEs: 'El restaurante está cerrado.',     category: 'plek', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3l4p-1',  dutch: 'Ik drink koffie en ik eet een koekje.',          spanish: 'Bebo café y como una galleta.',           context: 'en' },
        { id: 'm3l4p-2',  dutch: 'Ik wil koffie, maar ik neem thee.',              spanish: 'Quiero café, pero tomo té.',              context: 'maar' },
        { id: 'm3l4p-3',  dutch: 'Wil je thee of koffie?',                          spanish: '¿Quieres té o café?',                     context: 'of' },
        { id: 'm3l4p-4',  dutch: 'Ik ga naar de supermarkt, want ik heb geen brood.', spanish: 'Voy al super porque no tengo pan.',     context: 'want' },
        { id: 'm3l4p-5',  dutch: 'Ik drink water, want ik heb dorst.',             spanish: 'Bebo agua porque tengo sed.',             context: 'want' },
        { id: 'm3l4p-6',  dutch: 'Hij eet vlees, maar zij eet vis.',               spanish: 'Él come carne, pero ella come pescado.',  context: 'maar' },
        { id: 'm3l4p-7',  dutch: 'Eet je brood of rijst?',                          spanish: '¿Comes pan o arroz?',                     context: 'of' },
        { id: 'm3l4p-8',  dutch: 'Ik eet thuis, want het restaurant is dicht.',    spanish: 'Como en casa porque el restaurante está cerrado.', context: 'want' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'Buiten de deur eten',
      textNl: `Nederlanders koken meestal zelf, maar soms eten ze buiten de deur.

De snackbar
De snackbar is overal. Daar koop je friet met mayonaise, een kroket of een frikandel. Een portie friet kost ongeveer drie euro. Veel mensen halen het eten mee naar huis.

De haring
Haring is rauwe vis met ui. Je koopt hem bij een kraam op straat en je eet hem meteen op. Een haring kost ongeveer vier euro.

Eten bestellen
Steeds meer mensen bestellen eten met een app. Bijna vier van de tien Nederlanders doen dat elke week. Pizza staat op nummer één, en daarna komen sushi en friet.

Uit eten
Een avond in een restaurant is duurder. Een hoofdgerecht kost twintig tot dertig euro. Daarom gaan veel mensen alleen op een verjaardag of met een feest uit eten.`,
      textEs: `Los neerlandeses suelen cocinar en casa, pero a veces comen fuera.

El snackbar
El snackbar está en todas partes. Ahí compras patatas fritas con mayonesa, una croqueta o un frikandel. Una ración de patatas cuesta unos tres euros. Mucha gente se lo lleva a casa.

El arenque
El arenque es pescado crudo con cebolla. Lo compras en un puesto en la calle y te lo comes ahí mismo. Un arenque cuesta unos cuatro euros.

Pedir comida
Cada vez más gente pide comida con una app. Casi cuatro de cada diez neerlandeses lo hacen cada semana. La pizza está en el número uno, y después vienen el sushi y las patatas fritas.

Salir a cenar
Una noche en un restaurante es más cara. Un plato principal cuesta entre veinte y treinta euros. Por eso mucha gente sale a cenar solo en un cumpleaños o en una fiesta.`,
      exercises: [
        { id: 'm3l4lz-1', type: 'multiple_choice', prompt: '¿Cuánto cuesta una ración de patatas fritas?', options: ['Unos tres euros', 'Unos cuatro euros', 'Unos diez euros', 'No lo dice'], correctAnswer: 'Unos tres euros', explanation: '"Een portie friet kost ongeveer drie euro."' },
        { id: 'm3l4lz-2', type: 'multiple_choice', prompt: '¿Qué lleva el arenque?', options: ['Cebolla', 'Mayonesa', 'Queso', 'Salsa de tomate'], correctAnswer: 'Cebolla', explanation: '"rauwe vis met ui".' },
        { id: 'm3l4lz-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta un arenque?', options: ['Unos cuatro euros', 'Unos tres euros', 'Unos veinte euros', 'Es gratis'], correctAnswer: 'Unos cuatro euros', explanation: '"ongeveer vier euro".' },
        { id: 'm3l4lz-4', type: 'multiple_choice', prompt: '¿Cuánta gente pide comida por app cada semana?', options: ['Casi cuatro de cada diez', 'Uno de cada diez', 'Casi todos', 'Muy pocos'], correctAnswer: 'Casi cuatro de cada diez', explanation: '"Bijna vier van de tien Nederlanders".' },
        { id: 'm3l4lz-5', type: 'multiple_choice', prompt: '¿Qué es lo que más se pide?', options: ['La pizza', 'El sushi', 'Las patatas fritas', 'El arenque'], correctAnswer: 'La pizza', explanation: '"Pizza staat op nummer één."' },
        { id: 'm3l4lz-6', type: 'multiple_choice', prompt: '¿Cuánto cuesta un plato principal en un restaurante?', options: ['Entre veinte y treinta euros', 'Entre tres y cuatro euros', 'Unos diez euros', 'No lo dice'], correctAnswer: 'Entre veinte y treinta euros', explanation: '"twintig tot dertig euro".' },
        { id: 'm3l4lz-7', type: 'multiple_choice', prompt: '¿Cuándo sale mucha gente a cenar fuera?', options: ['En un cumpleaños o una fiesta', 'Cada semana', 'Cada día', 'Nunca'], correctAnswer: 'En un cumpleaños o una fiesta', explanation: 'Porque es caro: "Daarom gaan veel mensen alleen op een verjaardag… uit eten."' },
        { id: 'm3l4lz-8', type: 'true_false', prompt: 'El arenque se come en casa, no en la calle.', correctAnswer: 'falso', explanation: '"je eet hem meteen op", en el puesto de la calle.' },
        { id: 'm3l4lz-9', type: 'fill_blank', prompt: 'Nederlanders koken meestal zelf, ___ soms eten ze buiten de deur. (pero)', correctAnswer: 'maar', hint: 'conjunción de contraste' },
        { id: 'm3l4lz-10', type: 'fill_blank', prompt: 'Een avond in een restaurant is duurder. ___ gaan veel mensen alleen op een verjaardag uit eten. (por eso)', correctAnswer: 'Daarom', hint: 'consecuencia' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d4',
        title: 'Radio Nawar – Eten bestellen in Nederland',
        context: 'Een nieuwsbericht op de radio over eten bestellen in Nederland. Eén presentatrice met cijfers en statistieken. Vol voegwoorden (en, maar, of, want).',
        lines: [
          { id: 'm3d4-1',  speaker: 'Presentatrice', dutch: 'Goedemiddag en welkom bij Radio Nawar. Vandaag praten we over eten in Nederland.', spanish: 'Buenas tardes y bienvenidos a Radio Nawar. Hoy hablamos sobre la comida en los Países Bajos.' },
          { id: 'm3d4-2',  speaker: 'Presentatrice', dutch: 'Steeds minder mensen koken zelf, want sinds twintig twintig bestellen we veel meer eten thuis.', spanish: 'Cada vez menos gente cocina, porque desde 2020 pedimos mucha más comida a casa.' },
          { id: 'm3d4-3',  speaker: 'Presentatrice', dutch: 'Een nieuw onderzoek zegt: bijna veertig procent van de Nederlanders bestelt elke week eten.', spanish: 'Un nuevo estudio dice: casi el 40% de los neerlandeses pide comida cada semana.' },
          { id: 'm3d4-4',  speaker: 'Presentatrice', dutch: 'In twintig negentien was dat maar vijfentwintig procent, dus de groei is heel groot.', spanish: 'En 2019 eso era solo el 25%, así que el crecimiento es muy grande.' },
          { id: 'm3d4-5',  speaker: 'Presentatrice', dutch: 'Vooral jonge mensen bestellen veel: zeven van de tien mensen onder de dertig jaar gebruiken een app.', spanish: 'Sobre todo la gente joven pide mucho: siete de cada diez personas menores de 30 años usan una app.' },
          { id: 'm3d4-6',  speaker: 'Presentatrice', dutch: 'En in welke steden bestellen mensen het meest? Amsterdam staat op nummer één.', spanish: '¿Y en qué ciudades pide la gente más? Ámsterdam está en el número uno.' },
          { id: 'm3d4-7',  speaker: 'Presentatrice', dutch: 'Daarna komen Rotterdam en Den Haag, maar ook in Utrecht en Eindhoven groeit het snel.', spanish: 'Después vienen Róterdam y La Haya, pero también en Utrecht y Eindhoven crece rápido.' },
          { id: 'm3d4-8',  speaker: 'Presentatrice', dutch: 'Wat eten Nederlanders het liefst? Pizza is favoriet, en daarna komen sushi en friet.', spanish: '¿Qué comen los neerlandeses con más gusto? La pizza es la favorita, y después vienen el sushi y las patatas fritas.' },
          { id: 'm3d4-9',  speaker: 'Presentatrice', dutch: 'Een gemiddelde bestelling kost ongeveer twintig euro, en mensen bestellen meestal in het weekend.', spanish: 'Un pedido medio cuesta unos 20 euros, y la gente suele pedir el fin de semana.' },
          { id: 'm3d4-10', speaker: 'Presentatrice', dutch: 'Waarom bestellen we zo veel? Mensen hebben weinig tijd, en bestellen is snel en makkelijk.', spanish: '¿Por qué pedimos tanto? La gente tiene poco tiempo, y pedir es rápido y fácil.' },
          { id: 'm3d4-11', speaker: 'Presentatrice', dutch: 'Maar er is ook kritiek, want eten bestellen is duurder en vaak minder gezond dan zelf koken.', spanish: 'Pero también hay críticas, porque pedir comida es más caro y a menudo menos sano que cocinar uno mismo.' },
          { id: 'm3d4-12', speaker: 'Presentatrice', dutch: 'Veel mensen willen weer vaker koken, of ze koken samen met vrienden, want dat is gezellig.', spanish: 'Mucha gente quiere volver a cocinar más a menudo, o cocinan con amigos, porque es agradable.' },
          { id: 'm3d4-13', speaker: 'Presentatrice', dutch: 'Onze tip voor vandaag: kook twee keer per week zelf, en bestel alleen in het weekend.', spanish: 'Nuestro consejo de hoy: cocina dos veces por semana, y pide solo el fin de semana.' },
          { id: 'm3d4-14', speaker: 'Presentatrice', dutch: 'Dat was het nieuws over eten. Bedankt voor het luisteren, en tot morgen bij Radio Nawar. Eet smakelijk!', spanish: 'Esas fueron las noticias sobre la comida. Gracias por escuchar, y hasta mañana en Radio Nawar. ¡Buen provecho!' },
        ],
      },
      exercises: [
        { id: 'm3d4q-1', type: 'multiple_choice', prompt: '¿Qué porcentaje de neerlandeses pide comida cada semana?', options: ['Casi el 40%', 'El 25%', 'El 70%', 'El 15%'], correctAnswer: 'Casi el 40%', explanation: '"bijna veertig procent van de Nederlanders bestelt elke week eten".' },
        { id: 'm3d4q-2', type: 'multiple_choice', prompt: '¿Cuánto era en 2019?', options: ['El 25%', 'El 40%', 'El 10%', 'El 50%'], correctAnswer: 'El 25%', explanation: '"In twintig negentien was dat maar vijfentwintig procent".' },
        { id: 'm3d4q-3', type: 'multiple_choice', prompt: '¿Qué ciudad está en el número uno?', options: ['Ámsterdam', 'Róterdam', 'La Haya', 'Utrecht'], correctAnswer: 'Ámsterdam', explanation: '"Amsterdam staat op nummer één".' },
        { id: 'm3d4q-4', type: 'multiple_choice', prompt: '¿Cuál es la comida favorita?', options: ['La pizza', 'El sushi', 'Las patatas fritas', 'La sopa'], correctAnswer: 'La pizza', explanation: '"Pizza is favoriet, en daarna komen sushi en friet".' },
        { id: 'm3d4q-5', type: 'multiple_choice', prompt: '¿Cuánto cuesta un pedido medio?', options: ['Unos 20 euros', 'Unos 15 euros', 'Unos 30 euros', 'Unos 10 euros'], correctAnswer: 'Unos 20 euros', explanation: '"Een gemiddelde bestelling kost ongeveer twintig euro".' },
        { id: 'm3d4q-6', type: 'true_false', prompt: 'Pedir comida sale más barato que cocinar.', correctAnswer: 'falso', explanation: '"eten bestellen is duurder en vaak minder gezond dan zelf koken".' },
        { id: 'm3d4q-7', type: 'multiple_choice', prompt: '¿Cuál es el consejo del programa?', options: ['Cocinar dos veces por semana y pedir solo el fin de semana', 'Dejar de pedir del todo', 'Pedir siempre entre semana', 'Comer fuera'], correctAnswer: 'Cocinar dos veces por semana y pedir solo el fin de semana', explanation: '"kook twee keer per week zelf, en bestel alleen in het weekend".' },
        { id: 'm3d4q-8', type: 'fill_blank', prompt: 'Bestellen is duurder, ___ het is snel. (pero)', correctAnswer: 'maar', hint: 'la conjunción del contraste', explanation: 'En = y, maar = pero, of = o, want = porque. Son las cuatro de esta lección.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm3l4e-1',  type: 'multiple_choice', prompt: 'Wil je thee ___ koffie?', options: ['en', 'maar', 'of', 'want'], correctAnswer: 'of', explanation: '"of" = elección entre dos opciones.' },
        { id: 'm3l4e-2',  type: 'multiple_choice', prompt: 'Ik ga naar de supermarkt, ___ ik heb geen melk.', options: ['en', 'maar', 'of', 'want'], correctAnswer: 'want', explanation: '"want" da una razón.' },
        { id: 'm3l4e-3',  type: 'multiple_choice', prompt: 'Ik wil pizza, ___ ik neem soep.', options: ['en', 'maar', 'of', 'want'], correctAnswer: 'maar', explanation: '"maar" = contraste.' },
        { id: 'm3l4e-4',  type: 'multiple_choice', prompt: 'Ik drink koffie ___ ik eet een koekje.', options: ['en', 'maar', 'of', 'want'], correctAnswer: 'en', explanation: '"en" añade información.' },
        { id: 'm3l4e-5',  type: 'match_pairs', prompt: 'Une cada conjunción con su función', correctAnswer: '', pairs: [
          { left: 'en', right: 'añadir (y)' },
          { left: 'maar', right: 'contraste (pero)' },
          { left: 'of', right: 'elección (o)' },
          { left: 'want', right: 'razón (porque)' },
        ] },
        { id: 'm3l4e-6',  type: 'order_sentence', prompt: 'Ordena: "Bebo café y como pan."', options: ['Ik', 'drink', 'koffie', 'en', 'ik', 'eet', 'brood.'], correctAnswer: 'Ik drink koffie en ik eet brood.' },
        { id: 'm3l4e-7',  type: 'order_sentence', prompt: 'Ordena: "Voy a casa porque estoy cansado."', options: ['Ik', 'ga', 'naar', 'huis,', 'want', 'ik', 'ben', 'moe.'], correctAnswer: 'Ik ga naar huis, want ik ben moe.' },
        { id: 'm3l4e-8',  type: 'fill_blank', prompt: 'Ik hou van pizza, ___ ik eet niet elke dag pizza. (pero)', correctAnswer: 'maar', hint: 'contraste' },
        { id: 'm3l4e-9',  type: 'true_false', prompt: '"want" significa "pero".', correctAnswer: 'falso', explanation: '"want" = porque. "maar" = pero.' },
        { id: 'm3l4e-10', type: 'odd_one_out', prompt: '¿Cuál NO es una conjunción?', options: ['en', 'maar', 'want', 'koffie'], correctAnswer: 'koffie', explanation: '"koffie" es café; las demás son conjunciones.' },
        { id: 'm3l4e-11', type: 'multiple_choice', prompt: 'Corrige: "Ik wil thee want ik neem koffie."', options: ['Ik wil thee, maar ik neem koffie.', 'Ik wil thee of ik neem koffie.', 'Ik wil thee en ik neem koffie.'], correctAnswer: 'Ik wil thee, maar ik neem koffie.', explanation: 'Hay contraste (querer una cosa, tomar otra) → "maar".' },
        { id: 'm3l4e-12', type: 'fill_blank', prompt: 'Wij eten soep, ___ het is koud. (porque)', correctAnswer: 'want', hint: 'razón' },
        { id: 'm3l4e-13', type: 'word_scramble', prompt: '¿Cómo se dice "galleta"?', correctAnswer: 'koekje' },
        { id: 'm3l4e-14', type: 'fill_blank', prompt: 'Hij eet vlees, ___ zij eet vis. (contraste)', correctAnswer: 'maar', hint: 'pero' },
        { id: 'm3l4e-15', type: 'fill_blank', prompt: 'Eet je brood ___ rijst? (elección)', correctAnswer: 'of', hint: 'o' },
        { id: 'm3l4e-16', type: 'true_false', prompt: '"of" se usa para una elección entre dos opciones.', correctAnswer: 'verdadero', explanation: '"Wil je thee of koffie?" = elección.' },
        { id: 'm3l4e-17', type: 'order_sentence', prompt: 'Ordena: "Bebo agua porque tengo sed."', options: ['Ik', 'drink', 'water,', 'want', 'ik', 'heb', 'dorst.'], correctAnswer: 'Ik drink water, want ik heb dorst.' },
        { id: 'm3l4e-18', type: 'multiple_choice', prompt: 'Corrige: "Wil je thee en koffie?" (es una elección)', options: ['Wil je thee of koffie?', 'Wil je thee want koffie?', 'Wil je thee maar koffie?'], correctAnswer: 'Wil je thee of koffie?', explanation: 'Elección entre dos → "of".' },
        { id: 'm3l4e-19', type: 'word_scramble', prompt: '¿Cómo se dice "porque"?', correctAnswer: 'want', hint: 'porque (dar una razón)' },
        { id: 'm3l4e-20', type: 'letter_dash', prompt: 'Completa: "tengo hambre" → Ik heb ___', correctAnswer: 'honger' },
        { id: 'm3l4e-21', type: 'order_sentence', prompt: 'Ordena: "Como en casa porque el restaurante está cerrado."', options: ['Ik', 'eet', 'thuis,', 'want', 'het', 'restaurant', 'is', 'dicht.'], correctAnswer: 'Ik eet thuis, want het restaurant is dicht.' },
        // Emoji
        { id: 'm3l4e-22', type: 'emoji_choice', prompt: '¿Cuál es "het koekje"?', options: ['🍪', '🍞', '🧀', '🥤'], correctAnswer: '🍪', explanation: '"het koekje" = la galleta 🍪.' },
        // Escucha y elige (TTS)
        { id: 'm3l4e-23', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Ik drink water, want ik heb dorst."', options: ['Bebo agua porque tengo sed', 'Quiero té o café', 'Como pan y queso', 'No bebo café'], correctAnswer: 'Bebo agua porque tengo sed', explanation: '"want" = porque; "dorst" = sed.' },
        { id: 'm3l4e-24', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Wil je thee of koffie?"', options: ['¿Quieres té o café?', '¿Bebes café y té?', '¿Tienes hambre?', '¿Comes pan?'], correctAnswer: '¿Quieres té o café?', explanation: '"of" = o (elección).' },
        // Memory NL↔ES de conjunciones
        { id: 'm3l4e-25', type: 'pair_memory', prompt: 'Empareja la conjunción con su significado', correctAnswer: '', pairs: [
          { left: 'en', right: 'y' },
          { left: 'maar', right: 'pero' },
          { left: 'of', right: 'o' },
          { left: 'want', right: 'porque' },
        ] },
        { id: 'm3l4e-r1', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [ { left: 'het koekje', right: 'la galleta' }, { left: 'de honger', right: 'el hambre' }, { left: 'de dorst', right: 'la sed' }, { left: 'moe', right: 'cansado' } ] },
        { id: 'm3l4e-r2', type: 'match_pairs', prompt: 'Une cada conjunción con la frase que le pega', correctAnswer: '', pairs: [ { left: 'en', right: 'Ik heb honger ___ dorst' }, { left: 'maar', right: 'Het is lekker ___ duur' }, { left: 'want', right: 'Ik eet ___ ik heb honger' }, { left: 'of', right: 'Wil je thee ___ koffie?' } ] },
        { id: 'm3l4e-r3', type: 'word_scramble', prompt: '¿Cómo se dice "pero"?', correctAnswer: 'maar', hint: 'contraste' },
        { id: 'm3l4e-r4', type: 'emoji_choice', prompt: '¿Cuál es "de honger" (hambre)?', options: ['😋', '💦', '😴', '🔒'], correctAnswer: '😋', explanation: '"honger" = hambre 😋.' },
        { id: 'm3l4e-r5', type: 'emoji_choice', prompt: '¿Cuál es "de dorst" (sed)?', options: ['💦', '😋', '🍪', '🧈'], correctAnswer: '💦', explanation: '"dorst" = sed 💦.' },
        { id: 'm3l4e-r6', type: 'multiple_choice', prompt: 'Completa: "Ik eet een broodje ___ ik heb honger."', options: ['want', 'maar', 'of', 'en'], correctAnswer: 'want', explanation: '"want" da la razón: como porque tengo hambre.' },
        { id: 'm3l4e-r7', type: 'multiple_choice', prompt: 'Completa: "Ik wil koffie ___ er is alleen thee."', options: ['maar', 'want', 'en', 'of'], correctAnswer: 'maar', explanation: '"maar" marca el contraste: quiero café pero solo hay té.' },
        { id: 'm3l4e-r8', type: 'letter_dash', prompt: 'Completa: "pero"', correctAnswer: 'maar', hint: 'contraste' },
        { id: 'm3l4e-r9', type: 'letter_dash', prompt: 'Completa: "porque"', correctAnswer: 'want', hint: 'dar una razón' },
        // Comprensión del informativo de Radio Nawar (Luisteren): preguntas sobre lo que entendieron
        { id: 'm3l4e-c1', type: 'multiple_choice', prompt: 'Radio Nawar: ¿qué porcentaje de neerlandeses pide comida cada semana?', options: ['Casi el 40%', 'El 25%', 'El 70%', 'El 10%'], correctAnswer: 'Casi el 40%', explanation: '"bijna veertig procent" = casi el 40%.' },
        { id: 'm3l4e-c2', type: 'multiple_choice', prompt: 'Radio Nawar: ¿qué ciudad está en el número uno pidiendo comida?', options: ['Amsterdam', 'Rotterdam', 'Den Haag', 'Utrecht'], correctAnswer: 'Amsterdam', explanation: '"Amsterdam staat op nummer één."' },
        { id: 'm3l4e-c3', type: 'multiple_choice', prompt: 'Radio Nawar: ¿cuál es la comida favorita?', options: ['Pizza', 'Sushi', 'Friet', 'Pasta'], correctAnswer: 'Pizza', explanation: '"Pizza is favoriet, en daarna komen sushi en friet."' },
        { id: 'm3l4e-c4', type: 'true_false', prompt: 'Radio Nawar dice que pedir comida es más barato que cocinar uno mismo.', correctAnswer: 'falso', explanation: 'Dice lo contrario: "eten bestellen is duurder" (es más caro).' },
        { id: 'm3l4e-c5', type: 'multiple_choice', prompt: 'Radio Nawar: ¿cuánto cuesta de media un pedido?', options: ['Unos 20 euros', 'Unos 5 euros', 'Unos 50 euros', 'Unos 100 euros'], correctAnswer: 'Unos 20 euros', explanation: '"ongeveer twintig euro" = unos 20 euros.' },
        { id: 'm3l4e-c6', type: 'true_false', prompt: 'Según Radio Nawar, sobre todo la gente joven pide comida con apps.', correctAnswer: 'verdadero', explanation: '"Vooral jonge mensen bestellen veel... gebruiken een app."' },
        // ── Del pack de ejercicios del profe (deel 5: en, maar, of, want) ──
        { id: 'm3l4e-26', type: 'fill_blank', prompt: 'Ik drink koffie ___ ik eet brood. (y)', correctAnswer: 'en' },
        { id: 'm3l4e-27', type: 'fill_blank', prompt: 'Ik wil thee ___ ik neem koffie. (pero)', correctAnswer: 'maar' },
        { id: 'm3l4e-28', type: 'fill_blank', prompt: 'Wil je thee ___ koffie? (o)', correctAnswer: 'of' },
        { id: 'm3l4e-29', type: 'fill_blank', prompt: 'Ik koop brood ___ ik heb honger. (porque)', correctAnswer: 'want' },
        { id: 'm3l4e-30', type: 'multiple_choice', prompt: 'Completa: "Ik koop fruit ___ het is gezond."', options: ['want', 'maar', 'of', 'en'], correctAnswer: 'want', explanation: 'Want = porque, y NO cambia el orden de la frase.' },
        { id: 'm3l4e-31', type: 'multiple_choice', prompt: 'Completa: "Ik wil thee, ___ er is geen thee."', options: ['maar', 'want', 'of', 'en'], correctAnswer: 'maar', explanation: 'Maar = pero.' },
        { id: 'm3l4e-32', type: 'multiple_choice', prompt: '¿Cuál sirve para preguntar entre dos opciones?', options: ['of', 'en', 'maar', 'want'], correctAnswer: 'of', explanation: '"Wil je thee of koffie?"' },
        { id: 'm3l4e-33', type: 'write_answer', prompt: 'Completa con al menos tres palabras: "Ik drink koffie en ___" (como pan)', correctAnswer: 'Ik drink koffie en ik eet brood', hint: 'Después de en, otra vez sujeto y verbo · escribe la frase entera' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN: Les 5 (Aantallen, graag & houden van)
───────────────────────────────────────────────────────────────────────────── */

const m3_les5: Lesson = {
  id: 'm3-les-5-aantallen',
  moduleId: 'boodschappen',
  title: 'Les 5 — Grammatica | Aantallen & graag',
  subtitle: 'Cantidades, pedir más y decir qué te gusta',
  order: 5,
  learningObjective: 'Pedir cantidades (números, kilos, veel/een beetje), ser educado con graag y decir qué te gusta con houden van',
  estimatedMinutes: 25,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Aantallen, graag & houden van',
      intro: 'En esta lección pides cantidades (números, kilos y gramos, veel / een beetje), pides "uno más" (nog een), eres más educado con graag y dices lo que te gusta con houden van.',
      objectives: [
        'Usar números y cantidades (veel, een beetje, weinig)',
        'Pedir en kilos y gramos y pedir "nog een"',
        'Preguntar con "hoeveel"',
        'Usar "graag" para ser educado',
        'Decir lo que te gusta con "houden van"',
      ],
      sections: [
        {
          heading: '🔢 Contable vs. no contable',
          body: 'Con cosas **contables** usa números (twee koffie). Con **no contables** usa veel / een beetje (veel water).',
          items: [
            { nl: 'veel', es: 'mucho' }, { nl: 'een beetje', es: 'un poco' }, { nl: 'weinig', es: 'poco' },
            { nl: 'nog een koffie', es: 'otro café' },
          ],
        },
        {
          heading: '⚖️ Kilos y gramos',
          items: [
            { nl: 'Ik wil graag een kilo kip.', es: 'Quiero un kilo de pollo.' },
            { nl: 'Ik wil graag 500 gram druiven.', es: 'Quiero 500 gramos de uvas.' },
          ],
        },
        {
          heading: '🙏 La palabra "graag"',
          body: 'Va **después del verbo**: "Ik wil **graag** koffie" (no "Ik wil koffie graag"). Hace la frase más educada y natural.',
        },
        {
          heading: '❤️ Houden van · gustar',
          body: 'Para decir lo que te gusta: **"Ik hou van friet."** La negación lleva **niet** entre houden y van: "Ik hou **niet** van vis."',
          items: [
            { nl: 'Ik hou van koffie.', es: 'Me gusta el café.' },
            { nl: 'Hou je van pizza?', es: '¿Te gusta la pizza?' },
            { nl: 'Ik hou niet van vis.', es: 'No me gusta el pescado.' },
          ],
        },
      ],
      tip: '"nog een" va siempre junto (otro/una más). "hoeveel" + producto + verbo + sujeto: "Hoeveel koffie wil je?".',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm3l5v-veel',     dutch: 'veel',          spanish: 'mucho',           article: null,  emoji: '🔝', color: '#0b7a4d', exampleNl: 'Ik wil veel water.',           exampleEs: 'Quiero mucha agua.',            category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-beetje',   dutch: 'een beetje',    spanish: 'un poco',         article: null,  emoji: '🤏', color: '#1a7a40', exampleNl: 'Een beetje melk, graag.',      exampleEs: 'Un poco de leche, por favor.',  category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-weinig',   dutch: 'weinig',        spanish: 'poco',            article: null,  emoji: '📉', color: '#0d6e33', exampleNl: 'Ik eet weinig vlees.',         exampleEs: 'Como poca carne.',              category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-nogeen',   dutch: 'nog een',       spanish: 'otro / uno más',  article: null,  emoji: '➕', color: '#2e7d52', exampleNl: 'Nog een broodje, alstublieft.', exampleEs: 'Otro bocadillo, por favor.',   category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-kilo',     dutch: 'de kilo',       spanish: 'el kilo',         article: 'de',  emoji: '⚖️', color: '#0b7a4d', exampleNl: 'Een kilo aardappels.',         exampleEs: 'Un kilo de patatas.',           category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-gram',     dutch: 'het gram',      spanish: 'el gramo',        article: 'het', emoji: '🧮', color: '#1a7a40', exampleNl: '500 gram druiven.',            exampleEs: '500 gramos de uvas.',           category: 'hoeveelheid', difficulty: 'A1' },
        { id: 'm3l5v-houvan',   dutch: 'houden van',    spanish: 'gustar / amar',   article: null,  emoji: '❤️', color: '#0d6e33', exampleNl: 'Ik hou van friet.',            exampleEs: 'Me gustan las patatas fritas.',     category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm3l5v-lieveling',dutch: 'het lievelingseten', spanish: 'la comida favorita', article: 'het', emoji: '😍', color: '#2e7d52', exampleNl: 'Wat is jouw lievelingseten?', exampleEs: '¿Cuál es tu comida favorita?', category: 'eten', difficulty: 'A1' },
        { id: 'm3l5v-kip',      dutch: 'de kip',        spanish: 'el pollo',        article: 'de',  emoji: '🍗', color: '#0b7a4d', exampleNl: 'Ik wil graag een kilo kip.',   exampleEs: 'Quiero un kilo de pollo.',      category: 'eten', difficulty: 'A1' },
        { id: 'm3l5v-appel',    dutch: 'de appel',      spanish: 'la manzana',      article: 'de',  emoji: '🍏', color: '#1a7a40', exampleNl: 'Ik koop twee appels.',         exampleEs: 'Compro dos manzanas.',          category: 'eten', difficulty: 'A1' },
        { id: 'm3l5v-aardappel',dutch: 'de aardappel',  spanish: 'la patata',       article: 'de',  emoji: '🥔', color: '#0d6e33', exampleNl: 'Twee kilo aardappels, graag.', exampleEs: 'Dos kilos de patatas, por favor.', category: 'eten', difficulty: 'A1' },
        { id: 'm3l5v-druiven',  dutch: 'de druiven',    spanish: 'las uvas',        article: 'de',  emoji: '🍇', color: '#2e7d52', exampleNl: '250 gram druiven.',            exampleEs: '250 gramos de uvas.',           category: 'eten', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3l5p-1',  dutch: 'Ik wil graag twee koffie.',            spanish: 'Quiero dos cafés, por favor.',     context: 'Aantallen' },
        { id: 'm3l5p-2',  dutch: 'Nog een broodje, alstublieft.',        spanish: 'Otro bocadillo, por favor.',       context: 'Nog een' },
        { id: 'm3l5p-3',  dutch: 'Ik wil graag een kilo appels.',        spanish: 'Quiero un kilo de manzanas.',      context: 'Kilo/gram' },
        { id: 'm3l5p-4',  dutch: 'Vijfhonderd gram druiven, graag.',     spanish: 'Quinientos gramos de uvas, por favor.', context: 'Kilo/gram' },
        { id: 'm3l5p-5',  dutch: 'Een beetje melk, alstublieft.',        spanish: 'Un poco de leche, por favor.',     context: 'Veel / een beetje' },
        { id: 'm3l5p-6',  dutch: 'Hoeveel suiker wil je?',               spanish: '¿Cuánto azúcar quieres?',          context: 'Hoeveel' },
        { id: 'm3l5p-7',  dutch: 'Ik hou van friet.',                    spanish: 'Me gustan las patatas fritas.',        context: 'Houden van' },
        { id: 'm3l5p-8',  dutch: 'Wat is jouw lievelingseten?',          spanish: '¿Cuál es tu comida favorita?',     context: 'Houden van' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'Op de markt',
      textNl: `Bijna elke stad in Nederland heeft een markt.

Wanneer?
De markt is één of twee dagen per week, meestal van negen tot vijf uur. In Amsterdam is de Albert Cuypmarkt zes dagen per week open. Dat is de grootste dagmarkt van het land.

Wat koop je er?
Groente, fruit, kaas, vis en bloemen. Op de markt is het vaak goedkoper dan in de supermarkt.

Hoeveel?
Je koopt per kilo of per gram. Een kilo appels kost ongeveer twee euro. Vijfhonderd gram druiven kost ongeveer drie euro. Een bos bloemen kost vanaf vijf euro.

Wat zeg je?
Je zegt wat je wilt en hoeveel: een kilo aardappels, alstublieft. Met het woord graag klinkt het vriendelijk: ik wil graag twee kilo appels.`,
      textEs: `Casi todas las ciudades de Países Bajos tienen mercado.

¿Cuándo?
El mercado es uno o dos días por semana, normalmente de nueve a cinco. En Ámsterdam el Albert Cuypmarkt abre seis días por semana. Es el mercado diario más grande del país.

¿Qué se compra?
Verdura, fruta, queso, pescado y flores. En el mercado suele ser más barato que en el supermercado.

¿Cuánto?
Se compra por kilo o por gramo. Un kilo de manzanas cuesta unos dos euros. Quinientos gramos de uvas cuestan unos tres euros. Un ramo de flores cuesta desde cinco euros.

¿Qué se dice?
Dices qué quieres y cuánto: un kilo de patatas, por favor. Con la palabra graag suena amable: quiero dos kilos de manzanas, por favor.`,
      exercises: [
        { id: 'm3l5lz-1', type: 'multiple_choice', prompt: '¿Cuántos días por semana suele haber mercado?', options: ['Uno o dos', 'Todos', 'Seis', 'Tres'], correctAnswer: 'Uno o dos', explanation: '"één of twee dagen per week".' },
        { id: 'm3l5lz-2', type: 'multiple_choice', prompt: '¿A qué hora abre y cierra normalmente?', options: ['De nueve a cinco', 'De ocho a diez', 'De doce a seis', 'No lo dice'], correctAnswer: 'De nueve a cinco', explanation: '"van negen tot vijf uur".' },
        { id: 'm3l5lz-3', type: 'multiple_choice', prompt: '¿Cuál es el mercado diario más grande del país?', options: ['El Albert Cuypmarkt', 'El de Alkmaar', 'El de Utrecht', 'El de Róterdam'], correctAnswer: 'El Albert Cuypmarkt', explanation: 'En Ámsterdam, seis días por semana.' },
        { id: 'm3l5lz-4', type: 'multiple_choice', prompt: '¿Cuánto cuesta un kilo de manzanas?', options: ['Unos dos euros', 'Unos tres euros', 'Unos cinco euros', 'Un euro'], correctAnswer: 'Unos dos euros', explanation: '"Een kilo appels kost ongeveer twee euro."' },
        { id: 'm3l5lz-5', type: 'multiple_choice', prompt: '¿Y quinientos gramos de uvas?', options: ['Unos tres euros', 'Unos dos euros', 'Unos cinco euros', 'Diez euros'], correctAnswer: 'Unos tres euros', explanation: '"Vijfhonderd gram druiven kost ongeveer drie euro."' },
        { id: 'm3l5lz-6', type: 'multiple_choice', prompt: '¿Desde cuánto cuesta un ramo de flores?', options: ['Desde cinco euros', 'Desde dos euros', 'Desde diez euros', 'Es gratis'], correctAnswer: 'Desde cinco euros', explanation: '"vanaf vijf euro".' },
        { id: 'm3l5lz-7', type: 'true_false', prompt: 'En el mercado suele ser más caro que en el supermercado.', correctAnswer: 'falso', explanation: '"Op de markt is het vaak goedkoper dan in de supermarkt."' },
        { id: 'm3l5lz-8', type: 'multiple_choice', prompt: '¿Para qué sirve la palabra "graag"?', options: ['Para sonar amable', 'Para pedir más', 'Para pedir la cuenta', 'Para regatear'], correctAnswer: 'Para sonar amable', explanation: '"Met het woord graag klinkt het vriendelijk."' },
        { id: 'm3l5lz-9', type: 'fill_blank', prompt: 'Ik wil ___ twee kilo appels. (por favor, amable)', correctAnswer: 'graag', hint: 'va justo detrás del verbo' },
        { id: 'm3l5lz-10', type: 'fill_blank', prompt: 'Vijfhonderd ___ druiven, alstublieft. (gramos)', correctAnswer: 'gram', hint: 'para cantidades pequeñas' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d5',
        title: 'Dialoog – Op de markt',
        context: 'Sara koopt groente en fruit op de markt. Ze gebruikt aantallen, kilo/gram, veel/een beetje en graag.',
        lines: [
          { id: 'm3d5-1',  speaker: 'Verkoper', dutch: 'Goedemorgen! Wat mag het zijn?',                 spanish: '¡Buenos días! ¿Qué va a ser?' },
          { id: 'm3d5-2',  speaker: 'Sara',     dutch: 'Goedemorgen. Ik wil graag een kilo appels.',     spanish: 'Buenos días. Quiero un kilo de manzanas.' },
          { id: 'm3d5-3',  speaker: 'Verkoper', dutch: 'Alstublieft. Wilt u nog iets?',                  spanish: 'Aquí tiene. ¿Quiere algo más?' },
          { id: 'm3d5-4',  speaker: 'Sara',     dutch: 'Ja, twee kilo aardappels, alstublieft.',         spanish: 'Sí, dos kilos de patatas, por favor.' },
          { id: 'm3d5-5',  speaker: 'Verkoper', dutch: 'Prima. Houdt u van druiven? Ze zijn vandaag heel zoet.', spanish: 'Perfecto. ¿Le gustan las uvas? Hoy están muy dulces.' },
          { id: 'm3d5-6',  speaker: 'Sara',     dutch: 'Lekker! Doe maar vijfhonderd gram.',             spanish: '¡Qué ricas! Ponme quinientos gramos.' },
          { id: 'm3d5-7',  speaker: 'Verkoper', dutch: 'En verder nog iets?',                            spanish: '¿Y algo más?' },
          { id: 'm3d5-8',  speaker: 'Sara',     dutch: 'Een beetje spinazie, niet te veel. Ik kook voor twee personen.', spanish: 'Un poco de espinacas, no demasiado. Cocino para dos personas.' },
          { id: 'm3d5-9',  speaker: 'Verkoper', dutch: 'Geen probleem. Wilt u ook tomaten?',             spanish: 'Sin problema. ¿Quiere también tomates?' },
          { id: 'm3d5-10', speaker: 'Sara',     dutch: 'Nee, dank u. Maar nog een bos wortels, graag.',  spanish: 'No, gracias. Pero ponme también un manojo de zanahorias, por favor.' },
          { id: 'm3d5-11', speaker: 'Verkoper', dutch: 'Top. Is dat alles?',                             spanish: 'Genial. ¿Es todo?' },
          { id: 'm3d5-12', speaker: 'Sara',     dutch: 'Ja, dat is alles. Dank u wel!',                  spanish: 'Sí, eso es todo. ¡Muchas gracias!' },
        ],
      },
      exercises: [
        { id: 'm3d5q-1', type: 'multiple_choice', prompt: '¿Cuántos kilos de manzanas quiere Sara?', options: ['Uno', 'Dos', 'Medio', 'Tres'], correctAnswer: 'Uno', explanation: '"Ik wil graag een kilo appels".' },
        { id: 'm3d5q-2', type: 'multiple_choice', prompt: '¿Cuántos kilos de patatas?', options: ['Dos', 'Uno', 'Tres', 'Medio'], correctAnswer: 'Dos', explanation: '"twee kilo aardappels, alstublieft".' },
        { id: 'm3d5q-3', type: 'multiple_choice', prompt: '¿Cuántos gramos de uvas?', options: ['500', '250', '750', '1000'], correctAnswer: '500', explanation: '"Doe maar vijfhonderd gram".' },
        { id: 'm3d5q-4', type: 'multiple_choice', prompt: '¿Para cuántas personas cocina?', options: ['Dos', 'Una', 'Tres', 'Cuatro'], correctAnswer: 'Dos', explanation: '"Ik kook voor twee personen".' },
        { id: 'm3d5q-5', type: 'true_false', prompt: 'Sara compra tomates.', correctAnswer: 'falso', explanation: '"Wilt u ook tomaten?": "Nee, dank u".' },
        { id: 'm3d5q-6', type: 'multiple_choice', prompt: '¿Qué pide al final?', options: ['Un manojo de zanahorias', 'Más manzanas', 'Tomates', 'Pan'], correctAnswer: 'Un manojo de zanahorias', explanation: '"nog een bos wortels, graag".' },
        { id: 'm3d5q-7', type: 'fill_blank', prompt: 'Ik wil ___ een kilo appels. (por favor, con gusto)', correctAnswer: 'graag', hint: 'la palabra que hace educada cualquier petición', explanation: '"Ik wil graag..." es la forma normal de pedir. Sin graag suena a orden.' },
        { id: 'm3d5q-8', type: 'multiple_choice', prompt: '¿Qué significa "een beetje"?', options: ['Un poco', 'Mucho', 'Nada', 'La mitad'], correctAnswer: 'Un poco', explanation: '"Een beetje spinazie, niet te veel".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm3l5e-1',  type: 'multiple_choice', prompt: 'Con algo NO contable usamos…', options: ['twee water', 'veel water', 'water twee', 'een water'], correctAnswer: 'veel water', explanation: '"water" no es contable → veel water (no "twee water").' },
        { id: 'm3l5e-2',  type: 'fill_blank', prompt: 'Ik wil ___ koffie. (educado: usa "graag")', correctAnswer: 'graag', hint: 'va después del verbo' },
        { id: 'm3l5e-3',  type: 'match_pairs', prompt: 'Une cada palabra de cantidad con su significado', correctAnswer: '', pairs: [
          { left: 'veel', right: 'mucho' },
          { left: 'een beetje', right: 'un poco' },
          { left: 'weinig', right: 'poco' },
          { left: 'nog een', right: 'otro' },
        ] },
        { id: 'm3l5e-4',  type: 'order_sentence', prompt: 'Ordena: "Quiero dos cafés." (educado)', options: ['Ik', 'wil', 'graag', 'twee', 'koffie.'], correctAnswer: 'Ik wil graag twee koffie.' },
        { id: 'm3l5e-5',  type: 'true_false', prompt: '"een beetje appels" es correcto.', correctAnswer: 'falso', explanation: 'Las manzanas son contables → "twee appels" o "een paar appels", no "een beetje".' },
        { id: 'm3l5e-6',  type: 'multiple_choice', prompt: '¿Dónde va "graag"?', options: ['Ik wil koffie graag.', 'Ik wil graag koffie.', 'Graag ik wil koffie.'], correctAnswer: 'Ik wil graag koffie.', explanation: 'Después del verbo conjugado.' },
        { id: 'm3l5e-7',  type: 'fill_blank', prompt: 'Ik ___ van pizza. (gustar: houden van, ik)', correctAnswer: 'hou', alsoAccept: ['houd'], hint: 'houden van → con ik la raíz se acorta' },
        { id: 'm3l5e-8',  type: 'multiple_choice', prompt: '¿Cómo se dice "No me gusta el pescado"?', options: ['Ik hou geen van vis.', 'Ik hou niet van vis.', 'Ik niet hou van vis.'], correctAnswer: 'Ik hou niet van vis.', explanation: '"niet" va entre houden y van.' },
        { id: 'm3l5e-9',  type: 'order_sentence', prompt: 'Ordena la pregunta: "¿Cuánto café quieres?"', options: ['Hoeveel', 'koffie', 'wil', 'je?'], correctAnswer: 'Hoeveel koffie wil je?' },
        { id: 'm3l5e-10', type: 'odd_one_out', prompt: '¿Cuál NO es una palabra de cantidad?', options: ['veel', 'weinig', 'een beetje', 'lekker'], correctAnswer: 'lekker', explanation: '"lekker" significa rico; las demás son cantidades.' },
        { id: 'm3l5e-11', type: 'letter_dash', prompt: 'Completa: "la patata"', correctAnswer: 'aardappel', hint: 'de ___' },
        { id: 'm3l5e-12', type: 'word_scramble', prompt: '¿Cómo se dice "poco"?', correctAnswer: 'weinig' },
        { id: 'm3l5e-13', type: 'fill_blank', prompt: '___ een koffie, alstublieft. (otro / uno más)', correctAnswer: 'Nog', hint: 'la palabrita de \'todavía / uno más\'' },
        { id: 'm3l5e-14', type: 'emoji_choice', prompt: '¿Cuál es "de appel"?', options: ['🍏', '🍇', '🥔', '🍗'], correctAnswer: '🍏', explanation: '"de appel" = la manzana 🍏.' },
        { id: 'm3l5e-15', type: 'emoji_choice', prompt: '¿Cuál es "de kip"?', options: ['🥔', '🍗', '🍇', '🧈'], correctAnswer: '🍗', explanation: '"de kip" = el pollo 🍗.' },
        { id: 'm3l5e-16', type: 'fill_blank', prompt: 'Ik ___ niet van vis. (gustar: houden van, ik, negación)', correctAnswer: 'hou', alsoAccept: ['houd'], hint: 'houden van → con ik la raíz se acorta' },
        { id: 'm3l5e-17', type: 'true_false', prompt: '"veel" significa "poco".', correctAnswer: 'falso', explanation: '"veel" = mucho. "weinig" = poco.' },
        { id: 'm3l5e-18', type: 'order_sentence', prompt: 'Ordena: "Quiero medio kilo de uvas." (graag)', options: ['Ik', 'wil', 'graag', '500', 'gram', 'druiven.'], correctAnswer: 'Ik wil graag 500 gram druiven.' },
        { id: 'm3l5e-19', type: 'multiple_choice', prompt: '¿Cuál es correcta con un producto NO contable?', options: ['twee water', 'een beetje water', 'water twee', 'drie water'], correctAnswer: 'een beetje water', explanation: '"water" no es contable → een beetje water.' },
        { id: 'm3l5e-20', type: 'match_pairs', prompt: 'Une cada alimento con su traducción', correctAnswer: '', pairs: [
          { left: 'de kip', right: 'el pollo' },
          { left: 'de appel', right: 'la manzana' },
          { left: 'de aardappel', right: 'la patata' },
          { left: 'de druiven', right: 'las uvas' },
        ] },
        { id: 'm3l5e-21', type: 'word_scramble', prompt: '¿Cómo se dice "mucho"?', correctAnswer: 'veel' },
        { id: 'm3l5e-22', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Ik wil graag een kilo appels."', options: ['Quiero un kilo de manzanas', 'Quiero dos cafés', 'Me gustan las patatas fritas', 'Otro bocadillo'], correctAnswer: 'Quiero un kilo de manzanas', explanation: '"kilo appels" = kilo de manzanas; "graag" = por favor.' },
        { id: 'm3l5e-23', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Hoeveel suiker wil je?"', options: ['¿Cuánto azúcar quieres?', '¿Quieres otro café?', '¿Te gusta el pescado?', '¿Cuántas manzanas?'], correctAnswer: '¿Cuánto azúcar quieres?', explanation: '"hoeveel" = cuánto.' },
        { id: 'm3l5e-24', type: 'pair_memory', prompt: 'Empareja la palabra de cantidad con su significado', correctAnswer: '', pairs: [
          { left: 'veel', right: 'mucho' },
          { left: 'weinig', right: 'poco' },
          { left: 'een beetje', right: 'un poco' },
          { left: 'nog een', right: 'otro más' },
        ] },
        { id: 'm3l5e-r1', type: 'match_pairs', prompt: 'Une cada cantidad con lo que se pide así', correctAnswer: '', pairs: [ { left: 'een kilo', right: 'aardappels' }, { left: 'een pak', right: 'melk' }, { left: 'een bos', right: 'bloemen' }, { left: 'een fles', right: 'water' } ] },
        { id: 'm3l5e-r2', type: 'word_scramble', prompt: '¿Cómo se dice "el kilo"?', correctAnswer: 'kilo', hint: 'cantidad' },
        { id: 'm3l5e-r3', type: 'emoji_choice', prompt: '¿Cuál es "de druiven"?', options: ['🍇', '🍏', '🥔', '🍗'], correctAnswer: '🍇', explanation: '"de druiven" = las uvas 🍇.' },
        { id: 'm3l5e-r4', type: 'fill_blank', prompt: 'Ik wil graag ___ gram kaas. (500)', correctAnswer: 'vijfhonderd', hint: 'quinientos' },
        { id: 'm3l5e-r5', type: 'multiple_choice', prompt: 'En la frutería quieres 2 kg de manzanas. ¿Cómo lo pides?', options: ['Twee kilo appels, alstublieft.', 'Twee appels kilo, alstublieft.', 'Kilo twee appels, alstublieft.', 'Appels twee kilo, alstublieft.'], correctAnswer: 'Twee kilo appels, alstublieft.', explanation: 'Primero la cantidad, después el producto: twee kilo appels.' },
        { id: 'm3l5e-r6', type: 'letter_dash', prompt: 'Completa: "el pollo"', correctAnswer: 'kip', hint: 'de ___' },
        { id: 'm3l5e-r7', type: 'letter_dash', prompt: 'Completa: "la manzana"', correctAnswer: 'appel', hint: 'de ___' },
        // ── Del pack de ejercicios del profe (deel 6, 7 y 8: cantidades, houden van, graag) ──
        { id: 'm3l5e-25', type: 'fill_blank', prompt: 'Ik wil ___ kopjes koffie. (twee / een)', correctAnswer: 'twee', hint: 'kopjes es plural' },
        { id: 'm3l5e-26', type: 'fill_blank', prompt: 'Ik eet ___ rijst. (een / veel)', correctAnswer: 'veel', explanation: 'El arroz no se cuenta: veel rijst.' },
        { id: 'm3l5e-27', type: 'fill_blank', prompt: 'Ik wil ___ suiker. (een beetje / twee)', correctAnswer: 'een beetje', explanation: 'El azúcar tampoco se cuenta: een beetje suiker.' },
        { id: 'm3l5e-28', type: 'fill_blank', prompt: 'Ik koop ___ appels. (een / veel)', correctAnswer: 'veel', hint: 'appels es plural' },
        { id: 'm3l5e-29', type: 'fill_blank', prompt: 'Jij ___ van thee. (houden van)', correctAnswer: 'houdt', hint: 'raíz + t' },
        { id: 'm3l5e-30', type: 'fill_blank', prompt: 'Ik ___ van koffie. (houden van)', correctAnswer: 'hou', alsoAccept: ['houd'], hint: 'con ik se pierde la d', explanation: '"Ik hou van…" es como se dice. (Escribir "houd" también es correcto, pero nadie lo pronuncia.)' },
        { id: 'm3l5e-31', type: 'fill_blank', prompt: 'Wij ___ van fruit. (houden van)', correctAnswer: 'houden', hint: 'plural' },
        { id: 'm3l5e-32', type: 'fill_blank', prompt: 'Hij ___ van vis. (houden van)', correctAnswer: 'houdt', hint: 'raíz + t' },
        { id: 'm3l5e-33', type: 'multiple_choice', prompt: '¿Para qué sirve "graag"?', options: ['Para ser más educado', 'Para nada especial', 'Para ser más claro', 'Para hablar más rápido'], correctAnswer: 'Para ser más educado', explanation: '"Ik wil koffie" suena a orden; "Ik wil graag koffie" es una petición.' },
        { id: 'm3l5e-34', type: 'order_sentence', prompt: 'Ordena: "Quiero medio kilo de queso, por favor."', options: ['Ik', 'wil', 'graag', 'een', 'halve', 'kilo', 'kaas,', 'alstublieft.'], correctAnswer: 'Ik wil graag een halve kilo kaas, alstublieft.' },
        { id: 'm3l5e-35', type: 'write_answer', prompt: 'Responde en frase entera: "Hoeveel broodjes neem je?" (tres)', correctAnswer: 'Ik neem drie broodjes', hint: 'Contesta con el verbo de la pregunta, en la forma de ik' },
        { id: 'm3l5e-36', type: 'write_answer', prompt: 'Escribe: "A mi mejor amigo le gusta la pizza"', correctAnswer: 'Mijn beste vriend houdt van pizza', hint: 'houdt van' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 3: BOODSCHAPPEN: Les 6 (Boodschappen doen + gran repaso)
───────────────────────────────────────────────────────────────────────────── */

const m3_les6: Lesson = {
  id: 'm3-les-6-repaso',
  moduleId: 'boodschappen',
  title: 'Les 6 — Boodschappen doen | El gran repaso',
  subtitle: 'Pronunciación OO/OE y repaso de todo el módulo',
  order: 6,
  learningObjective: 'Distinguir los sonidos OO y OE y repasar todo lo aprendido en el módulo (verbos, preguntas, conjunciones y cantidades)',
  estimatedMinutes: 25,
  isExtra: false,
  blocks: [
    {
      type: 'summary',
      title: 'Boodschappen doen & el gran repaso',
      intro: 'En esta última lección practicas la diferencia entre los sonidos OO y OE, y repasas todo lo aprendido en el módulo: pedir (willen/nemen/mogen), preguntar, unir frases y cantidades.',
      objectives: [
        'Oír y pronunciar la diferencia entre OO y OE',
        'Reconocer palabras con estos sonidos',
        'Repasar la lengua clave de las lecciones 1–5',
      ],
      sections: [
        {
          heading: '🅾️ El sonido OO (vocal larga)',
          body: 'Boca abierta, sonido largo: **brood, koken, boter, boodschappen**. ¡No es "brod"!',
          items: [
            { nl: 'brood', es: 'pan' }, { nl: 'koken', es: 'cocinar' }, { nl: 'de boter', es: 'la mantequilla' },
          ],
        },
        {
          heading: '🆗 El sonido OE (labios redondos)',
          body: 'Como la "u" española pero más larga: **soep, koek, bloemen, schoenen**.',
          items: [
            { nl: 'soep', es: 'sopa' }, { nl: 'de koek', es: 'el bizcocho' }, { nl: 'boodschappen doen', es: 'hacer la compra' },
          ],
        },
        {
          heading: '🔁 Repaso del módulo',
          items: [
            { nl: 'Ik wil graag… / Ik neem… / Mag ik…?', es: 'pedir (les 2)' },
            { nl: 'Drink je koffie? / Wat drink je?', es: 'preguntar (les 3)' },
            { nl: 'en · maar · of · want', es: 'unir frases (les 4)' },
            { nl: 'twee koffie · veel water · graag · houden van', es: 'cantidades (les 5)' },
          ],
        },
      ],
      tip: 'Repite en voz alta: "Wij doen boodschappen in de supermarkt. Ik koop brood en soep. Ik kook met boter."',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm3l6v-koken',    dutch: 'koken',            spanish: 'cocinar',          article: null,  emoji: '🍳', color: '#0b7a4d', exampleNl: 'Ik kook met boter.',           exampleEs: 'Cocino con mantequilla.',        category: 'koken', difficulty: 'A1' },
        { id: 'm3l6v-boter',    dutch: 'de boter',         spanish: 'la mantequilla',   article: 'de',  emoji: '🧈', color: '#1a7a40', exampleNl: 'Brood met boter.',             exampleEs: 'Pan con mantequilla.',           category: 'eten', difficulty: 'A1' },
        { id: 'm3l6v-koek',     dutch: 'de koek',          spanish: 'el bizcocho',      article: 'de',  emoji: '🍰', color: '#0d6e33', exampleNl: 'Een stuk koek, graag.',        exampleEs: 'Un trozo de bizcocho, por favor.', category: 'eten', difficulty: 'A1' },
        { id: 'm3l6v-boodsch',  dutch: 'boodschappen doen',spanish: 'hacer la compra',  article: null,  emoji: '🛒', color: '#2e7d52', exampleNl: 'Wij doen boodschappen.',       exampleEs: 'Hacemos la compra.',             category: 'supermarkt', difficulty: 'A1' },
        { id: 'm3l6v-winkel',   dutch: 'de winkel',        spanish: 'la tienda',        article: 'de',  emoji: '🏬', color: '#0b7a4d', exampleNl: 'De winkel is open.',           exampleEs: 'La tienda está abierta.',        category: 'supermarkt', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm3l6p-1', dutch: 'Wij doen boodschappen.',                 spanish: 'Hacemos la compra.',                context: 'Boodschappen' },
        { id: 'm3l6p-2', dutch: 'Ik kook met boter.',                     spanish: 'Cocino con mantequilla.',           context: 'Koken (OO)' },
        { id: 'm3l6p-3', dutch: 'Een kom soep, alstublieft.',             spanish: 'Un bol de sopa, por favor.',        context: 'OE-klank' },
        { id: 'm3l6p-4', dutch: 'Brood en boter, graag.',                 spanish: 'Pan y mantequilla, por favor.',     context: 'OO-klank' },
        { id: 'm3l6p-5', dutch: 'De winkel is open.',                     spanish: 'La tienda está abierta.',           context: 'Supermarkt' },
        { id: 'm3l6p-6', dutch: 'Mag ik pinnen?',                         spanish: '¿Puedo pagar con tarjeta?',         context: 'Betalen (repaso)' },
      ],
    },
    {
      // Texto informativo con datos que localizar (mismo modelo que los
      // módulos 1 y 2). El anterior acababa hablándole al alumno: "En jij?
      // Wat eet jij het liefst?" — los seis del módulo terminaban así.
      type: 'lezen',
      title: 'Wat kost een week boodschappen?',
      textNl: `Een Nederlands gezin geeft ongeveer honderd euro per week uit aan boodschappen.

Het lijstje
De meeste mensen maken eerst een lijstje: brood, melk, kaas, groente, fruit en koffie. Met een lijstje koop je minder en betaal je minder.

Waar koop je wat?
Bijna alles komt uit de supermarkt. Voor verse groente, fruit en bloemen gaan mensen naar de markt. Brood kopen sommigen bij de bakker.

Eén keer of elke dag?
De meeste mensen doen één of twee keer per week boodschappen. Ze gaan met de fiets of met de auto, en ze nemen hun eigen tas mee. Een plastic tas kost geld in de winkel.

Bij de kassa
Bij de kassa betaal je met de pinpas. De kassière vraagt of je een bon wilt. Veel mensen zeggen nee: dat scheelt papier.`,
      textEs: `Una familia neerlandesa gasta unos cien euros por semana en la compra.

La lista
La mayoría hace primero una lista: pan, leche, queso, verdura, fruta y café. Con una lista compras menos y pagas menos.

¿Dónde se compra cada cosa?
Casi todo sale del supermercado. Para verdura fresca, fruta y flores la gente va al mercado. El pan algunos lo compran en la panadería.

¿Una vez o cada día?
La mayoría hace la compra una o dos veces por semana. Van en bici o en coche, y llevan su propia bolsa. Una bolsa de plástico cuesta dinero en la tienda.

En la caja
En la caja se paga con tarjeta. La cajera pregunta si quieres el tique. Mucha gente dice que no: así se ahorra papel.`,
      exercises: [
        { id: 'm3l6lz-1', type: 'multiple_choice', prompt: '¿Cuánto gasta una familia por semana en la compra?', options: ['Unos cien euros', 'Unos cincuenta euros', 'Unos trescientos euros', 'No lo dice'], correctAnswer: 'Unos cien euros', explanation: '"ongeveer honderd euro per week".' },
        { id: 'm3l6lz-2', type: 'multiple_choice', prompt: '¿Para qué sirve hacer una lista?', options: ['Para comprar menos y pagar menos', 'Para comprar más', 'Para ir más rápido', 'Para no olvidar el pan'], correctAnswer: 'Para comprar menos y pagar menos', explanation: '"Met een lijstje koop je minder en betaal je minder."' },
        { id: 'm3l6lz-3', type: 'multiple_choice', prompt: '¿Adónde va la gente a por verdura fresca y flores?', options: ['Al mercado', 'Al supermercado', 'A la panadería', 'A la gasolinera'], correctAnswer: 'Al mercado', explanation: '"Voor verse groente, fruit en bloemen gaan mensen naar de markt."' },
        { id: 'm3l6lz-4', type: 'multiple_choice', prompt: '¿Cuántas veces por semana se hace la compra?', options: ['Una o dos', 'Todos los días', 'Una vez al mes', 'Tres o cuatro'], correctAnswer: 'Una o dos', explanation: '"één of twee keer per week".' },
        { id: 'm3l6lz-5', type: 'multiple_choice', prompt: '¿Por qué lleva la gente su propia bolsa?', options: ['Porque la de plástico cuesta dinero', 'Porque no hay bolsas', 'Porque es más grande', 'Porque lo pide la tienda'], correctAnswer: 'Porque la de plástico cuesta dinero', explanation: '"Een plastic tas kost geld in de winkel."' },
        { id: 'm3l6lz-6', type: 'multiple_choice', prompt: '¿Qué pregunta la cajera?', options: ['Si quieres el tique', 'Si quieres una bolsa', 'Si tienes tarjeta', 'Si vas en bici'], correctAnswer: 'Si quieres el tique', explanation: '"De kassière vraagt of je een bon wilt."' },
        { id: 'm3l6lz-7', type: 'true_false', prompt: 'En la caja se paga casi siempre en efectivo.', correctAnswer: 'falso', explanation: '"Bij de kassa betaal je met de pinpas."' },
        { id: 'm3l6lz-8', type: 'multiple_choice', prompt: '¿Dónde compran el pan algunas personas?', options: ['En la panadería', 'Solo en el supermercado', 'En el mercado', 'En la caja'], correctAnswer: 'En la panadería', explanation: '"Brood kopen sommigen bij de bakker."' },
        { id: 'm3l6lz-9', type: 'fill_blank', prompt: 'Wij doen ___ of twee keer per week boodschappen. (una)', correctAnswer: 'één', alsoAccept: ['een'], hint: 'con acentos: la cifra, no el artículo' },
        { id: 'm3l6lz-10', type: 'fill_blank', prompt: 'Bij de kassa betaal je met de ___. (tarjeta de débito)', correctAnswer: 'pinpas', hint: 'la palabra clave del módulo' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm3d6',
        title: 'Dialoog – Het boodschappenlijstje',
        context: 'Tom en Sara maken samen een boodschappenlijstje. Ze herhalen alles uit het hele module.',
        lines: [
          { id: 'm3d6-1',  speaker: 'Tom',  dutch: 'Sara, we hebben bijna niks meer. Zullen we boodschappen doen?', spanish: 'Sara, ya casi no tenemos nada. ¿Hacemos la compra?' },
          { id: 'm3d6-2',  speaker: 'Sara', dutch: 'Ja! Wat hebben we nodig?',                       spanish: '¡Sí! ¿Qué necesitamos?' },
          { id: 'm3d6-3',  speaker: 'Tom',  dutch: 'Brood en boter, want het ontbijt is op. En melk.', spanish: 'Pan y mantequilla, porque se acabó el desayuno. Y leche.' },
          { id: 'm3d6-4',  speaker: 'Sara', dutch: 'Oké. Wil je soep of maak je liever pasta?',       spanish: 'Vale. ¿Quieres sopa o prefieres hacer pasta?' },
          { id: 'm3d6-5',  speaker: 'Tom',  dutch: 'Pasta! Dan kopen we tomaten en een beetje kaas.', spanish: '¡Pasta! Entonces compramos tomates y un poco de queso.' },
          { id: 'm3d6-6',  speaker: 'Sara', dutch: 'Hou jij van groente? Dan neem ik ook spinazie.',  spanish: '¿Te gusta la verdura? Entonces cojo también espinacas.' },
          { id: 'm3d6-7',  speaker: 'Tom',  dutch: 'Lekker. Hoeveel brood kopen we?',                 spanish: 'Rico. ¿Cuánto pan compramos?' },
          { id: 'm3d6-8',  speaker: 'Sara', dutch: 'Twee broden, want we eten veel boterhammen.',     spanish: 'Dos panes, porque comemos muchas rebanadas.' },
          { id: 'm3d6-9',  speaker: 'Tom',  dutch: 'Goed. Gaan we naar de supermarkt of naar de markt?', spanish: 'Bien. ¿Vamos al supermercado o al mercado?' },
          { id: 'm3d6-10', speaker: 'Sara', dutch: 'Naar de markt voor het fruit, en daarna de supermarkt.', spanish: 'Al mercado por la fruta, y después al supermercado.' },
          { id: 'm3d6-11', speaker: 'Tom',  dutch: 'Top. Betalen we met pin?',                        spanish: 'Genial. ¿Pagamos con tarjeta?' },
          { id: 'm3d6-12', speaker: 'Sara', dutch: 'Ja, met pin. Kom, we gaan!',                      spanish: 'Sí, con tarjeta. ¡Venga, vamos!' },
        ],
      },
      exercises: [
        { id: 'm3d6q-1', type: 'multiple_choice', prompt: '¿Qué necesitan para el desayuno?', options: ['Pan y mantequilla', 'Huevos', 'Fruta', 'Queso'], correctAnswer: 'Pan y mantequilla', explanation: '"Brood en boter, want het ontbijt is op".' },
        { id: 'm3d6q-2', type: 'multiple_choice', prompt: '¿Qué van a cocinar?', options: ['Pasta', 'Sopa', 'Pizza', 'Pescado'], correctAnswer: 'Pasta', explanation: '"Pasta! Dan kopen we tomaten en een beetje kaas".' },
        { id: 'm3d6q-3', type: 'multiple_choice', prompt: '¿Cuántos panes compran?', options: ['Dos', 'Uno', 'Tres', 'Ninguno'], correctAnswer: 'Dos', explanation: '"Twee broden".' },
        { id: 'm3d6q-4', type: 'multiple_choice', prompt: '¿Por qué compran dos panes?', options: ['Porque comen muchas rebanadas', 'Porque viene gente', 'Porque están de oferta', 'Para congelar uno'], correctAnswer: 'Porque comen muchas rebanadas', explanation: '"want we eten veel boterhammen".' },
        { id: 'm3d6q-5', type: 'multiple_choice', prompt: '¿Adónde van primero?', options: ['Al mercado', 'Al supermercado', 'A la panadería', 'A casa de Lisa'], correctAnswer: 'Al mercado', explanation: '"Naar de markt voor het fruit, en daarna de supermarkt".' },
        { id: 'm3d6q-6', type: 'multiple_choice', prompt: '¿Cómo pagan?', options: ['Con tarjeta', 'En efectivo', 'Con tikkie', 'A medias'], correctAnswer: 'Con tarjeta', explanation: '"Ja, met pin".' },
        { id: 'm3d6q-7', type: 'fill_blank', prompt: 'Twee broden, ___ we eten veel boterhammen. (porque)', correctAnswer: 'want', hint: 'la conjunción de la causa', explanation: 'Want = porque, y detrás va el orden normal de la frase.' },
        { id: 'm3d6q-8', type: 'true_false', prompt: 'Van solo al supermercado.', correctAnswer: 'falso', explanation: 'Van a los dos sitios: al mercado por la fruta y después al supermercado.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        // OO / OE pronunciación
        { id: 'm3l6e-1',  type: 'odd_one_out', prompt: '¿Cuál tiene el sonido OE (como "u")?', options: ['brood', 'soep', 'koken', 'boter'], correctAnswer: 'soep', explanation: '"soep" suena OE; las otras tienen OO.' },
        { id: 'm3l6e-2',  type: 'odd_one_out', prompt: '¿Cuál tiene el sonido OO (vocal larga)?', options: ['soep', 'koek', 'brood', 'bloemen'], correctAnswer: 'brood', explanation: '"brood" suena OO; las otras OE.' },
        { id: 'm3l6e-3',  type: 'letter_dash', prompt: 'Completa: "cocinar"', correctAnswer: 'koken', hint: 'sonido OO' },
        { id: 'm3l6e-4',  type: 'word_scramble', prompt: '¿Cómo se dice "hacer la compra"? (2 palabras)', correctAnswer: 'boodschappen doen', hint: 'OO + OE' },
        // Repaso les 2 (verbos)
        { id: 'm3l6e-5',  type: 'fill_blank', prompt: 'Repaso: Ik ___ graag koffie. (willen, ik)', correctAnswer: 'wil', hint: 'willen → con ik va la raíz' },
        { id: 'm3l6e-6',  type: 'multiple_choice', prompt: 'Repaso: ¿forma educada para pedir permiso?', options: ['Ik wil de rekening!', 'Mag ik de rekening?', 'De rekening!'], correctAnswer: 'Mag ik de rekening?', explanation: '"Mag ik…?" es lo más educado.' },
        // Repaso les 3 (preguntas)
        { id: 'm3l6e-7',  type: 'multiple_choice', prompt: 'Repaso: corrige "Jij drinkt koffie?"', options: ['Drink jij koffie?', 'Drinkt jij koffie?', 'Koffie jij drinkt?'], correctAnswer: 'Drink jij koffie?', explanation: 'Verbo primero y sin -t con "jij".' },
        // Repaso les 4 (conjunciones)
        { id: 'm3l6e-8',  type: 'fill_blank', prompt: 'Repaso: Ik koop brood ___ ik heb honger. (porque)', correctAnswer: 'want', hint: 'razón' },
        { id: 'm3l6e-9',  type: 'multiple_choice', prompt: 'Repaso: "¿Quieres té ___ café?"', options: ['en', 'maar', 'of', 'want'], correctAnswer: 'of', explanation: 'elección → of.' },
        // Repaso les 5 (cantidades + houden van)
        { id: 'm3l6e-10', type: 'true_false', prompt: 'Repaso: "twee koffie’s" es la forma correcta del plural.', correctAnswer: 'falso', explanation: '"koffie" no es contable como plural → "twee koffie".' },
        { id: 'm3l6e-11', type: 'multiple_choice', prompt: 'Repaso: "No me gusta el pescado"', options: ['Ik hou niet van vis.', 'Ik hou geen vis.', 'Ik niet van vis hou.'], correctAnswer: 'Ik hou niet van vis.' },
        // Frase grande con todo
        { id: 'm3l6e-12', type: 'order_sentence', prompt: 'Ordena: "Quiero un café y dos bocadillos porque tengo hambre."', options: ['Ik', 'wil', 'graag', 'een', 'koffie', 'en', 'twee', 'broodjes', 'want', 'ik', 'heb', 'honger.'], correctAnswer: 'Ik wil graag een koffie en twee broodjes want ik heb honger.' },
        { id: 'm3l6e-13', type: 'match_pairs', prompt: 'Repaso: une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'koken', right: 'cocinar' },
          { left: 'de boter', right: 'la mantequilla' },
          { left: 'boodschappen doen', right: 'hacer la compra' },
          { left: 'de winkel', right: 'la tienda' },
        ] },
        { id: 'm3l6e-14', type: 'emoji_choice', prompt: '¿Cuál representa "boodschappen doen"?', options: ['🛒', '🍳', '🧈', '🏬'], correctAnswer: '🛒', explanation: '"boodschappen doen" = hacer la compra 🛒.' },
        { id: 'm3l6e-15', type: 'letter_dash', prompt: 'Completa: "la mantequilla"', correctAnswer: 'boter', hint: 'de ___ (sonido OO)' },
        { id: 'm3l6e-16', type: 'word_scramble', prompt: '¿Cómo se dice "cocinar"?', correctAnswer: 'koken', hint: 'sonido OO' },
        { id: 'm3l6e-17', type: 'odd_one_out', prompt: '¿Cuál tiene el sonido OE?', options: ['boter', 'koken', 'koek', 'brood'], correctAnswer: 'koek', explanation: '"koek" suena OE; las demás OO.' },
        { id: 'm3l6e-18', type: 'fill_blank', prompt: 'Repaso: Hoeveel koffie ___ je? (querer, jij)', correctAnswer: 'wil', hint: 'willen: en pregunta con jij, sin -t' },
        { id: 'm3l6e-19', type: 'true_false', prompt: 'Repaso: "boodschappen doen" significa "cocinar".', correctAnswer: 'falso', explanation: '"boodschappen doen" = hacer la compra. "koken" = cocinar.' },
        { id: 'm3l6e-20', type: 'order_sentence', prompt: 'Repaso: "Hacemos la compra en el supermercado."', options: ['Wij', 'doen', 'boodschappen', 'in', 'de', 'supermarkt.'], correctAnswer: 'Wij doen boodschappen in de supermarkt.' },
        { id: 'm3l6e-21', type: 'listen_and_choose', prompt: 'Escucha y elige la palabra con sonido OE: ', options: ['soep', 'brood', 'koken', 'boter'], correctAnswer: 'soep', explanation: '"soep" suena OE (como la u española).' },
        { id: 'm3l6e-22', type: 'listen_and_choose', prompt: 'Escucha y elige la traducción: "Wij doen boodschappen."', options: ['Hacemos la compra', 'Cocinamos sopa', 'Pago con tarjeta', 'Quiero pan'], correctAnswer: 'Hacemos la compra', explanation: '"boodschappen doen" = hacer la compra.' },
        { id: 'm3l6e-23', type: 'pair_memory', prompt: 'Empareja la palabra con su sonido (OO / OE)', correctAnswer: '', pairs: [
          { left: 'brood', right: 'OO' },
          { left: 'soep', right: 'OE' },
          { left: 'koken', right: 'OO' },
          { left: 'koek', right: 'OE' },
        ] },
        { id: 'm3l6e-r1', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [ { left: 'brood', right: 'pan' }, { left: 'soep', right: 'sopa' }, { left: 'de boter', right: 'la mantequilla' }, { left: 'de winkel', right: 'la tienda' } ] },
        { id: 'm3l6e-r2', type: 'match_pairs', prompt: 'Une cada palabra con su sonido (OO / OE)', correctAnswer: '', pairs: [ { left: 'brood', right: 'OO' }, { left: 'koken', right: 'OO' }, { left: 'soep', right: 'OE' }, { left: 'bloemen', right: 'OE' } ] },
        { id: 'm3l6e-r3', type: 'word_scramble', prompt: '¿Cómo se dice "la tienda"?', correctAnswer: 'winkel', hint: 'de ___' },
        { id: 'm3l6e-r4', type: 'emoji_choice', prompt: '¿Cuál es "de boter"?', options: ['🧈', '🍞', '🍰', '🛒'], correctAnswer: '🧈', explanation: '"de boter" = la mantequilla 🧈.' },
        { id: 'm3l6e-r5', type: 'emoji_choice', prompt: '¿Cuál representa "koken"?', options: ['🍳', '🛒', '🧈', '🏬'], correctAnswer: '🍳', explanation: '"koken" = cocinar 🍳.' },
        { id: 'm3l6e-r6', type: 'letter_dash', prompt: 'Completa: "la sopa"', correctAnswer: 'soep', hint: 'de ___ (sonido OE)' },
        // ── Del pack de ejercicios del profe (deel 9: los diálogos del restaurante y del súper) ──
        { id: 'm3l6e-24', type: 'multiple_choice', prompt: 'En el restaurante: "Goedemiddag. Wat wil je drinken?" Contesta con educación:', options: ['Ik wil graag koffie', 'Koffie', 'Ik koffie wil', 'Geef koffie'], correctAnswer: 'Ik wil graag koffie', explanation: 'Con "graag" y frase entera.' },
        { id: 'm3l6e-25', type: 'multiple_choice', prompt: '"Nog iets?" ¿Qué te están preguntando?', options: ['¿Algo más?', '¿Cuánto?', '¿Dónde?', '¿Nada?'], correctAnswer: '¿Algo más?', explanation: 'Nog iets = algo más. Respuesta: "Ja, ik neem soep" o "Nee, dank je".' },
        { id: 'm3l6e-26', type: 'multiple_choice', prompt: '"Hoeveel wil je?" Contesta:', options: ['Ik wil twee broodjes', 'Ik wil broodjes twee', 'Twee wil ik broodjes', 'Broodjes'], correctAnswer: 'Ik wil twee broodjes', explanation: 'Número delante de la cosa, como en español.' },
        { id: 'm3l6e-27', type: 'order_sentence', prompt: 'En el súper: "¿Dónde encuentro la leche?"', options: ['Waar', 'vind', 'ik', 'de melk?'], correctAnswer: 'Waar vind ik de melk?' },
        { id: 'm3l6e-28', type: 'order_sentence', prompt: '"¿Puedo pagar con tarjeta?"', options: ['Mag', 'ik', 'pinnen?'], correctAnswer: 'Mag ik pinnen?' },
        { id: 'm3l6e-29', type: 'multiple_choice', prompt: '"De melk staat in het koelschap." ¿Dónde está la leche?', options: ['En la nevera de la tienda', 'En la caja', 'En la entrada', 'Se ha acabado'], correctAnswer: 'En la nevera de la tienda', explanation: 'Koelschap = el estante refrigerado.' },
        { id: 'm3l6e-30', type: 'multiple_choice', prompt: 'Das las gracias y te despides:', options: ['Dank u wel, fijne dag!', 'Hallo, tot straks!', 'Sorry, doei!', 'Alsjeblieft!'], correctAnswer: 'Dank u wel, fijne dag!', explanation: 'Dank u wel (gracias, de usted) + fijne dag (buen día).' },
        { id: 'm3l6e-31', type: 'write_answer', prompt: 'Pide un café y un bocadillo de queso, con educación', correctAnswer: 'Ik wil graag koffie en een broodje kaas', alsoAccept: ['Ik wil graag een koffie en een broodje kaas', 'Ik wil graag een koffie en een broodje kaas, alstublieft', 'Ik wil graag koffie en een broodje kaas, alstublieft', 'Ik wil graag een koffie en een broodje kaas alstublieft', 'Ik wil graag koffie en een broodje kaas alstublieft'], hint: 'La forma educada de pedir lleva graag' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 4: HET WERK
───────────────────────────────────────────────────────────────────────────── */

const m4_les1: Lesson = {
  id: 'm4-les-1-werk-beroep',
  moduleId: 'het-werk',
  title: 'Les 1 — Woordenschat | Werk & Beroep',
  subtitle: 'Vocabulario de trabajo y profesiones',
  order: 1,
  learningObjective: 'Hablar de tu profesión, sector y contrato de trabajo',
  estimatedMinutes: 25,
  blocks: [
    {
      type: 'summary',
      title: 'Werk & Beroep',
      intro: 'En esta lección aprenderás a hablar de tu trabajo: qué profesión tienes, en qué sector trabajas, con quién y para quién, y el vocabulario esencial de entrevistas y contratos en Países Bajos.',
      objectives: [
        'Identificar profesiones y sectores laborales',
        'Decir dónde trabajas, con quién y para quién',
        'Usar vocabulario clave de entrevistas, contratos y empleo',
      ],
      sections: [
        {
          heading: '🏢 Sectores laborales',
          body: 'Para decir en qué sector trabajas usamos **"Ik werk in de/het ..."** o **"Ik werk bij ..."**.',
          items: [
            { nl: 'de zorg / de gezondheidszorg', es: 'sanidad' },
            { nl: 'de horeca', es: 'hostelería' },
            { nl: 'de schoonmaak', es: 'limpieza' },
            { nl: 'de retailsector', es: 'comercio minorista' },
            { nl: 'de landbouw / de vee-industrie', es: 'agricultura / ganadería' },
            { nl: 'het onderwijs', es: 'educación' },
            { nl: 'ICT', es: 'tecnologías de la información' },
            { nl: 'de industriële sector', es: 'sector industrial' },
          ],
        },
        {
          heading: '👥 Con quién trabajas',
          body: 'Usamos **"Ik werk met ..."** para hablar de las personas con las que trabajas.',
          items: [
            { nl: "met mijn collega's", es: 'con mis compañeros' },
            { nl: 'met mijn baas / leidinggevende', es: 'con mi jefe/a' },
            { nl: 'in een team', es: 'en un equipo' },
          ],
        },
        {
          heading: '🏛️ Para quién trabajas',
          body: 'Usamos **"Ik werk voor ..."** para indicar el empleador.',
          items: [
            { nl: 'Ik werk voor een bedrijf', es: 'Trabajo para una empresa' },
            { nl: 'Ik werk voor de Gemeente', es: 'Trabajo para el Ayuntamiento' },
            { nl: 'Ik werk voor mezelf', es: 'Trabajo por cuenta propia' },
          ],
        },
        {
          heading: '📝 Vocabulario clave',
          body: 'Palabras que aparecerán en entrevistas, ofertas y contratos.',
          items: [
            { nl: 'de baan', es: 'el empleo, puesto de trabajo' },
            { nl: 'de vacature', es: 'la vacante' },
            { nl: 'solliciteren', es: 'postularse, candidatearse' },
            { nl: 'het sollicitatiegesprek', es: 'la entrevista de trabajo' },
            { nl: 'de werkervaring', es: 'la experiencia laboral' },
            { nl: "zzp'er zijn", es: 'ser trabajador autónomo' },
            { nl: 'in dienst zijn', es: 'estar en nómina' },
          ],
        },
        {
          heading: '⏱️ Tipos de jornada y contrato',
          items: [
            { nl: 'parttime / fulltime werken', es: 'tiempo parcial / completo' },
            { nl: 'werken op oproepbasis', es: 'trabajo flexible sin horario fijo' },
            { nl: 'het bandbreedtecontract', es: 'contrato con horas máx/mín por trimestre' },
            { nl: 'een vast contract', es: 'contrato fijo / indefinido' },
            { nl: 'een tijdelijk contract', es: 'contrato temporal' },
          ],
        },
      ],
      tip: 'En NL, **het uitzendbureau** (empresa de trabajo temporal) es la puerta de entrada al mercado laboral para muchos. Suelen buscarte empleo rápido con contrato temporal a través de ellos.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l1v-kapper', dutch: 'de kapper', spanish: 'peluquero', article: 'de', emoji: '💇', color: '#1D0084', exampleNl: 'Mijn broer is kapper.', exampleEs: 'Mi hermano es peluquero.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-kapster', dutch: 'de kapster', spanish: 'peluquera', article: 'de', emoji: '💇‍♀️', color: '#025dc7', exampleNl: 'Zij is kapster in het centrum.', exampleEs: 'Ella es peluquera en el centro.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-verpleger', dutch: 'de verpleger', spanish: 'enfermero', article: 'de', emoji: '🩺', color: '#4da3ff', exampleNl: 'Hij werkt als verpleger.', exampleEs: 'Él trabaja de enfermero.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-verpleegster', dutch: 'de verpleegster', spanish: 'enfermera', article: 'de', emoji: '👩‍⚕️', color: '#1D0084', exampleNl: 'De verpleegster helpt de patiënt.', exampleEs: 'La enfermera ayuda al paciente.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-medewerker', dutch: 'de medewerker', spanish: 'empleado', article: 'de', emoji: '🧑‍💼', color: '#025dc7', exampleNl: 'Hij is medewerker bij een bedrijf.', exampleEs: 'Es empleado en una empresa.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-verkoopmedewerker', dutch: 'de verkoopmedewerker', spanish: 'dependiente de ventas', article: 'de', emoji: '🛍️', color: '#4da3ff', exampleNl: 'Ik zoek werk als verkoopmedewerker.', exampleEs: 'Busco trabajo de dependiente.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-kassamedewerker', dutch: 'de kassamedewerker', spanish: 'cajero', article: 'de', emoji: '🧾', color: '#1D0084', exampleNl: 'De kassamedewerker scant de producten.', exampleEs: 'El cajero escanea los productos.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-ober', dutch: 'de ober', spanish: 'camarero', article: 'de', emoji: '🧑‍🍳', color: '#025dc7', exampleNl: 'De ober brengt het eten.', exampleEs: 'El camarero trae la comida.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-serveerster', dutch: 'de serveerster', spanish: 'camarera', article: 'de', emoji: '🍽️', color: '#4da3ff', exampleNl: 'De serveerster werkt in de horeca.', exampleEs: 'La camarera trabaja en hostelería.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-advocaat', dutch: 'de advocaat', spanish: 'abogado', article: 'de', emoji: '⚖️', color: '#1D0084', exampleNl: 'Mijn buurman is advocaat.', exampleEs: 'Mi vecino es abogado.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-receptionist', dutch: 'de receptionist', spanish: 'recepcionista', article: 'de', emoji: '🛎️', color: '#025dc7', exampleNl: 'De receptionist werkt bij de ingang.', exampleEs: 'El recepcionista trabaja en la entrada.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-politieagent', dutch: 'de politieagent', spanish: 'policía', article: 'de', emoji: '👮', color: '#4da3ff', exampleNl: 'De politieagent helpt op straat.', exampleEs: 'El policía ayuda en la calle.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-boer', dutch: 'de boer', spanish: 'granjero', article: 'de', emoji: '🚜', color: '#1D0084', exampleNl: 'De boer werkt in de landbouw.', exampleEs: 'El granjero trabaja en la agricultura.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-leraar', dutch: 'de leraar', spanish: 'profesor', article: 'de', emoji: '👨‍🏫', color: '#025dc7', exampleNl: 'De leraar werkt op een school.', exampleEs: 'El profesor trabaja en una escuela.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-lerares', dutch: 'de lerares', spanish: 'profesora', article: 'de', emoji: '👩‍🏫', color: '#4da3ff', exampleNl: 'Zij is lerares Nederlands.', exampleEs: 'Ella es profesora de neerlandés.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-chauffeur', dutch: 'de chauffeur', spanish: 'chófer, conductor', article: 'de', emoji: '🚌', color: '#1D0084', exampleNl: 'De chauffeur rijdt de bus.', exampleEs: 'El conductor conduce el autobús.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-postbode', dutch: 'de postbode', spanish: 'cartero', article: 'de', emoji: '📮', color: '#025dc7', exampleNl: 'De postbode komt elke ochtend.', exampleEs: 'El cartero viene cada mañana.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-metselaar', dutch: 'de metselaar', spanish: 'albañil', article: 'de', emoji: '🧱', color: '#4da3ff', exampleNl: 'De metselaar bouwt een muur.', exampleEs: 'El albañil construye una pared.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-automonteur', dutch: 'de automonteur', spanish: 'mecánico de coches', article: 'de', emoji: '🔧', color: '#1D0084', exampleNl: 'De automonteur repareert mijn auto.', exampleEs: 'El mecánico repara mi coche.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-electricien', dutch: 'de elektricien', spanish: 'electricista', article: 'de', emoji: '💡', color: '#025dc7', exampleNl: 'De elektricien komt morgen.', exampleEs: 'El electricista viene mañana.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-loodgieter', dutch: 'de loodgieter', spanish: 'fontanero', article: 'de', emoji: '🚰', color: '#4da3ff', exampleNl: 'De loodgieter maakt de kraan.', exampleEs: 'El fontanero arregla el grifo.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-bakker', dutch: 'de bakker', spanish: 'panadero', article: 'de', emoji: '🥖', color: '#1D0084', exampleNl: 'De bakker begint heel vroeg.', exampleEs: 'El panadero empieza muy temprano.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-winkelier', dutch: 'de winkelier', spanish: 'comerciante, tendero', article: 'de', emoji: '🏪', color: '#025dc7', exampleNl: 'De winkelier opent om negen uur.', exampleEs: 'El tendero abre a las nueve.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-verpleegkundige', dutch: 'de verpleegkundige', spanish: 'enfermero titulado', article: 'de', emoji: '🏥', color: '#4da3ff', exampleNl: 'Zij is verpleegkundige in het ziekenhuis.', exampleEs: 'Es enfermera titulada en el hospital.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-huisarts', dutch: 'de huisarts', spanish: 'médico de cabecera', article: 'de', emoji: '👨‍⚕️', color: '#1D0084', exampleNl: 'Ik ga naar de huisarts.', exampleEs: 'Voy al médico de cabecera.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-arts', dutch: 'de arts', spanish: 'médico', article: 'de', emoji: '🩻', color: '#025dc7', exampleNl: 'De arts werkt in een ziekenhuis.', exampleEs: 'El médico trabaja en un hospital.', category: 'beroepen', difficulty: 'A1' },
        { id: 'm4l1v-rechter', dutch: 'de rechter', spanish: 'juez', article: 'de', emoji: '👨‍⚖️', color: '#4da3ff', exampleNl: 'De rechter werkt bij de rechtbank.', exampleEs: 'El juez trabaja en el juzgado.', category: 'beroepen', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l1f-1', dutch: 'Waar werk jij?', spanish: '¿Dónde trabajas?' },
        { id: 'm4l1f-2', dutch: 'Ik werk in een ziekenhuis.', spanish: 'Trabajo en un hospital.' },
        { id: 'm4l1f-3', dutch: 'Ik werk bij een bedrijf.', spanish: 'Trabajo en una empresa.' },
        { id: 'm4l1f-4', dutch: 'Ik werk op een school.', spanish: 'Trabajo en una escuela.' },
        { id: 'm4l1f-5', dutch: 'Ik werk op de tweede etage.', spanish: 'Trabajo en la segunda planta.' },
        { id: 'm4l1f-6', dutch: 'Ik werk thuis.', spanish: 'Trabajo en casa.' },
        { id: 'm4l1f-7', dutch: 'In welke sector werk je?', spanish: '¿En qué sector trabajas?' },
        { id: 'm4l1f-8', dutch: 'Ik werk in de zorg.', spanish: 'Trabajo en el sector de los cuidados.' },
        { id: 'm4l1f-9', dutch: 'Ik werk in de horeca.', spanish: 'Trabajo en hostelería.' },
        { id: 'm4l1f-10', dutch: 'Ik werk in het onderwijs.', spanish: 'Trabajo en educación.' },
        { id: 'm4l1f-11', dutch: 'Met wie werk je?', spanish: '¿Con quién trabajas?' },
        { id: 'm4l1f-12', dutch: "Ik werk met mijn collega's.", spanish: 'Trabajo con mis compañeros.' },
        { id: 'm4l1f-13', dutch: 'Voor wie werk jij?', spanish: '¿Para quién trabajas?' },
        { id: 'm4l1f-14', dutch: 'Ik werk voor mezelf.', spanish: 'Trabajo por mi cuenta.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Een baan bij het uitzendbureau',
      textNl: `Werken via een uitzendbureau

Marta komt uit Sevilla en woont sinds januari in Haarlem. Ze zoekt werk. Op dinsdagochtend gaat ze naar het uitzendbureau in de Grote Houtstraat. Het bureau is open van negen uur tot half zes.

Marta heeft werkervaring in de horeca en in de zorg. Ze neemt haar cv mee. De HR-medewerker bekijkt haar cv en zegt: er is nu geen werk in de zorg, maar wel in de horeca.

Er is een vacature voor receptioniste in een restaurant in het centrum. Het is een baan van vier dagen per week, van woensdag tot zaterdag. Het uurloon is veertien euro.

Marta spreekt Spaans en een beetje Engels. Voor deze baan is dat genoeg. Morgen om elf uur heeft ze een sollicitatiegesprek met de manager van het restaurant.`,
      textEs: `Trabajar a través de una empresa de trabajo temporal

Marta es de Sevilla y vive en Haarlem desde enero. Está buscando trabajo. El martes por la mañana va a la empresa de trabajo temporal de la calle Grote Houtstraat. La oficina abre de nueve a cinco y media.

Marta tiene experiencia en hostelería y en el sector de los cuidados. Lleva su currículum. La persona de recursos humanos mira el currículum y dice: ahora no hay trabajo en cuidados, pero sí en hostelería.

Hay una vacante de recepcionista en un restaurante del centro. Es un trabajo de cuatro días por semana, de miércoles a sábado. El sueldo es de catorce euros la hora.

Marta habla español y un poco de inglés. Para este puesto es suficiente. Mañana a las once tiene una entrevista de trabajo con el encargado del restaurante.`,
      exercises: [
        { id: 'm4l1lz-1', type: 'multiple_choice', prompt: '¿Qué día va Marta al uitzendbureau?', options: ['El martes', 'El lunes', 'El jueves', 'El sábado'], correctAnswer: 'El martes', explanation: '"Op dinsdagochtend gaat ze naar het uitzendbureau". Dinsdag = martes.' },
        { id: 'm4l1lz-2', type: 'multiple_choice', prompt: '¿En qué dos sectores tiene experiencia Marta?', options: ['Horeca y zorg', 'Onderwijs y ICT', 'Landbouw y retail', 'Schoonmaak y bouw'], correctAnswer: 'Horeca y zorg', explanation: '"Marta heeft werkervaring in de horeca en in de zorg".' },
        { id: 'm4l1lz-3', type: 'multiple_choice', prompt: '¿Cuánto se paga por hora en ese trabajo?', options: ['14 euros', '11 euros', '18 euros', '9 euros'], correctAnswer: '14 euros', explanation: '"Het uurloon is veertien euro".' },
        { id: 'm4l1lz-4', type: 'multiple_choice', prompt: '¿Cuántos días por semana es el trabajo?', options: ['Cuatro', 'Tres', 'Cinco', 'Seis'], correctAnswer: 'Cuatro', explanation: '"werk voor vier dagen per week, van woensdag tot zaterdag".' },
        { id: 'm4l1lz-5', type: 'true_false', prompt: 'Hay trabajo disponible en el sector de los cuidados.', correctAnswer: 'falso', explanation: '"er is nu geen werk in de zorg, maar wel in de horeca".' },
        { id: 'm4l1lz-6', type: 'multiple_choice', prompt: '¿A qué hora es la entrevista de trabajo?', options: ['A las once', 'A las nueve', 'A la una', 'A las cinco y media'], correctAnswer: 'A las once', explanation: '"Morgen om elf uur heeft ze een sollicitatiegesprek".' },
        { id: 'm4l1lz-7', type: 'fill_blank', prompt: 'Marta neemt haar ___ mee naar het uitzendbureau. (currículum)', correctAnswer: 'cv', hint: 'dos letras, el papel con tu experiencia', explanation: 'Het cv = el currículum.' },
        { id: 'm4l1lz-8', type: 'multiple_choice', prompt: '¿Qué significa "een vacature"?', options: ['Una vacante', 'Unas vacaciones', 'Un contrato', 'Una nómina'], correctAnswer: 'Una vacante', explanation: 'Ojo con el falso amigo: "vacature" es vacante, no vacaciones (vakantie).' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d1',
        title: 'Gesprek bij het uitzendbureau',
        context: 'Marta zoekt werk. Ze gaat naar het uitzendbureau en praat met een HR-medewerker over haar werkervaring.',
        lines: [
          { id: 'm4d1-1',  speaker: 'HR-medewerker', dutch: 'Hallo, hoe kan ik u helpen?', spanish: 'Hola, ¿cómo puedo ayudarle?' },
          { id: 'm4d1-2',  speaker: 'Marta', dutch: 'Hallo, ik ben op zoek naar een baan.', spanish: 'Hola, estoy buscando trabajo.' },
          { id: 'm4d1-3',  speaker: 'HR-medewerker', dutch: 'Daar kan ik u mee helpen. In welke sector heeft u werkervaring?', spanish: 'Puedo ayudarle con eso. ¿En qué sector tiene experiencia?' },
          { id: 'm4d1-4',  speaker: 'Marta', dutch: 'Ik heb in de horeca en in de zorg gewerkt.', spanish: 'He trabajado en hostelería y en el sector de los cuidados.' },
          { id: 'm4d1-5',  speaker: 'HR-medewerker', dutch: 'Heeft u uw cv meegebracht?', spanish: '¿Ha traído su currículum?' },
          { id: 'm4d1-6',  speaker: 'Marta', dutch: 'Ja zeker, alstublieft.', spanish: 'Sí, claro, aquí lo tiene.' },
          { id: 'm4d1-7',  speaker: 'HR-medewerker', dutch: 'Op dit moment is er geen werk in de zorg, maar wel in de horeca.', spanish: 'En este momento no hay trabajo en cuidados, pero sí en hostelería.' },
          { id: 'm4d1-8',  speaker: 'HR-medewerker', dutch: 'Ik heb hier een vacature voor receptioniste in een restaurant. Hebt u interesse?', spanish: 'Tengo aquí una vacante de recepcionista en un restaurante. ¿Le interesa?' },
          { id: 'm4d1-9',  speaker: 'Marta', dutch: 'Ja! Ik ben geïnteresseerd.', spanish: '¡Sí! Estoy interesada.' },
          { id: 'm4d1-10', speaker: 'HR-medewerker', dutch: 'Spreekt u Engels?', spanish: '¿Habla inglés?' },
          { id: 'm4d1-11', speaker: 'Marta', dutch: 'Een beetje, en ik spreek ook goed Spaans. Ik kom uit Spanje.', spanish: 'Un poco, y también hablo bien español. Soy de España.' },
          { id: 'm4d1-12', speaker: 'HR-medewerker', dutch: 'Dat is prima. Ik neem contact op met het restaurant.', spanish: 'Eso está muy bien. Voy a contactar con el restaurante.' },
          { id: 'm4d1-13', speaker: 'HR-medewerker', dutch: 'Morgen mag u op gesprek komen.', spanish: 'Mañana puede venir a la entrevista de trabajo.' },
          { id: 'm4d1-14', speaker: 'Marta', dutch: 'Heel fijn, bedankt.', spanish: 'Qué bien, gracias.' },
          { id: 'm4d1-15', speaker: 'HR-medewerker', dutch: 'Veel succes!', spanish: '¡Mucha suerte!' },
          { id: 'm4d1-16', speaker: 'Marta', dutch: 'Bedankt en tot ziens!', spanish: '¡Gracias y hasta luego!' },
        ],
      },
      exercises: [
        { id: 'm4d1q-1', type: 'multiple_choice', prompt: '¿Qué busca Marta?', options: ['Una vacante de trabajo', 'Un piso', 'Un curso de neerlandés', 'Un médico'], correctAnswer: 'Una vacante de trabajo', explanation: '"Ik ben op zoek naar een baan" = estoy buscando trabajo.' },
        { id: 'm4d1q-2', type: 'multiple_choice', prompt: '¿Qué documento lleva Marta?', options: ['Su cv', 'Su pasaporte', 'Su contrato', 'Su diploma'], correctAnswer: 'Su cv', explanation: '"Heeft u uw cv meegebracht?": "Ja zeker, alstublieft".' },
        { id: 'm4d1q-3', type: 'multiple_choice', prompt: '¿Para qué puesto es la vacante?', options: ['Recepcionista en un restaurante', 'Enfermera en un hospital', 'Limpiadora en una oficina', 'Profesora en una escuela'], correctAnswer: 'Recepcionista en un restaurante', explanation: '"een vacature voor receptioniste in een restaurant".' },
        { id: 'm4d1q-4', type: 'true_false', prompt: 'Marta habla inglés perfectamente.', correctAnswer: 'falso', explanation: 'Dice "een beetje" (un poco). El español sí lo habla bien.' },
        { id: 'm4d1q-5', type: 'multiple_choice', prompt: '¿Cuándo es la entrevista?', options: ['Mañana', 'Hoy mismo', 'La semana que viene', 'El mes que viene'], correctAnswer: 'Mañana', explanation: '"Morgen mag u op sollicitatiegesprek komen".' },
        { id: 'm4d1q-6', type: 'multiple_choice', prompt: '¿Qué significa "Veel succes!"?', options: ['¡Mucha suerte!', '¡Muchas gracias!', '¡Hasta pronto!', '¡Bienvenida!'], correctAnswer: '¡Mucha suerte!', explanation: 'Se dice antes de un examen, una entrevista o algo difícil.' },
        { id: 'm4d1q-7', type: 'fill_blank', prompt: 'Ik ben op zoek naar een ___. (un empleo)', correctAnswer: 'baan', hint: 'Empieza por «b»', explanation: '"Een baan zoeken" = buscar trabajo.' },
      ],
    },
    {
      // Spreken de la lección de profesiones.
      //
      // Nueve rondas de dibujo y tres situaciones. El corte es el mismo que en
      // la lección de familia: el dibujo enseña bien el OFICIO, pero no puede
      // enseñar el GÉNERO, y el género es justo lo que esta lección enseña
      // (kapper/kapster, leraar/lerares, ober/serveerster). Así que las
      // parejas masculino/femenino van como situación con respuestas que solo
      // suenan.
      //
      // Dentro de cada ronda no se junta nunca a dos que compartan dibujo:
      // advocaat y rechter son los dos la balanza, y arts, huisarts,
      // verpleger y verpleegkundige son los cuatro el hospital.
      type: 'spreken',
      title: 'Welk beroep hoor je?',
      intro: 'Suena una profesión en neerlandés y tú tocas el dibujo. No aparece texto hasta que contestas. En las tres últimas elige de oído la respuesta correcta.',
      exercises: [
        { id: 'm4l1sp-1', type: 'listen_choose_image', prompt: 'de bakker (el panadero)', promptNl: 'de bakker', options: ['de bakker', 'de boer', 'de winkelier', 'de chauffeur'], optionImages: ['🥖', '🚜', '🏪', '🚌'], correctAnswer: 'de bakker' },
        { id: 'm4l1sp-2', type: 'listen_choose_image', prompt: 'de politieagent (el policía)', promptNl: 'de politieagent', options: ['de politieagent', 'de rechter', 'de receptionist', 'de postbode'], optionImages: ['👮', '👨‍⚖️', '🛎️', '📮'], correctAnswer: 'de politieagent' },
        { id: 'm4l1sp-3', type: 'listen_choose_image', prompt: 'de postbode (el cartero)', promptNl: 'de postbode', options: ['de postbode', 'de bakker', 'de chauffeur', 'de winkelier'], optionImages: ['📮', '🥖', '🚌', '🏪'], correctAnswer: 'de postbode', explanation: 'Postbode vale para hombre y para mujer, no tiene forma femenina aparte.' },
        { id: 'm4l1sp-4', type: 'listen_choose_image', prompt: 'de chauffeur (el conductor)', promptNl: 'de chauffeur', options: ['de chauffeur', 'de boer', 'de politieagent', 'de automonteur'], optionImages: ['🚌', '🚜', '👮', '🔧'], correctAnswer: 'de chauffeur', explanation: 'Chauffeur viene del francés y se pronuncia casi igual: "sjoféur".' },
        { id: 'm4l1sp-5', type: 'listen_choose_image', prompt: 'de boer (el granjero)', promptNl: 'de boer', options: ['de boer', 'de chauffeur', 'de metselaar', 'de bakker'], optionImages: ['🚜', '🚌', '🧱', '🥖'], correctAnswer: 'de boer' },
        { id: 'm4l1sp-6', type: 'listen_choose_image', prompt: 'de metselaar (el albañil)', promptNl: 'de metselaar', options: ['de metselaar', 'de automonteur', 'de elektricien', 'de loodgieter'], optionImages: ['🧱', '🔧', '💡', '🚰'], correctAnswer: 'de metselaar', explanation: 'Estos cuatro son los oficios que más se buscan por aquí, así que conviene reconocerlos de oído en un anuncio de trabajo.' },
        { id: 'm4l1sp-7', type: 'listen_choose_image', prompt: 'de loodgieter (el fontanero)', promptNl: 'de loodgieter', options: ['de loodgieter', 'de elektricien', 'de automonteur', 'de metselaar'], optionImages: ['🚰', '💡', '🔧', '🧱'], correctAnswer: 'de loodgieter' },
        { id: 'm4l1sp-8', type: 'listen_choose_image', prompt: 'de huisarts (el médico de cabecera)', promptNl: 'de huisarts', options: ['de huisarts', 'de politieagent', 'de rechter', 'de kapper'], optionImages: ['👨‍⚕️', '👮', '👨‍⚖️', '💇'], correctAnswer: 'de huisarts', explanation: 'El huisarts es el médico al que vas primero para todo. Sin su papel no llegas al especialista.' },
        { id: 'm4l1sp-9', type: 'listen_choose_image', prompt: 'de kassamedewerker (el cajero)', promptNl: 'de kassamedewerker', options: ['de kassamedewerker', 'de verkoopmedewerker', 'de receptionist', 'de kapper'], optionImages: ['🧾', '🛍️', '🛎️', '💇'], correctAnswer: 'de kassamedewerker' },
        { id: 'm4l1sp-10', type: 'spreken_choose', prompt: 'Hablas de una mujer que corta el pelo.', options: ['de kapster', 'de kapper', 'de serveerster'], correctAnswer: 'de kapster', explanation: 'Kapper es él, kapster es ella. La terminación -ster es la femenina más común en los oficios.' },
        { id: 'm4l1sp-11', type: 'spreken_choose', prompt: 'Hablas de una mujer que da clase en una escuela.', options: ['de lerares', 'de leraar', 'de verpleegster'], correctAnswer: 'de lerares', explanation: 'Leraar es él, lerares es ella. Aquí la terminación es -es, no -ster.' },
        { id: 'm4l1sp-12', type: 'spreken_choose', prompt: 'Hablas de una mujer que sirve las mesas en un restaurante.', options: ['de serveerster', 'de ober', 'de kapster'], correctAnswer: 'de serveerster', explanation: 'Aquí ni siquiera es la misma palabra: él es ober y ella serveerster.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l1e-1',  type: 'multiple_choice', prompt: '¿Cuál es el femenino de "de kapper"?', options: ['de kapster', 'de kapperin', 'de kappes', 'de kappere'], correctAnswer: 'de kapster', explanation: 'Muchas profesiones forman el femenino con -ster: kapper → kapster.' },
        { id: 'm4l1e-2',  type: 'multiple_choice', prompt: '¿Y el femenino de "de verpleger"?', options: ['de verpleegster', 'de verplegerin', 'de verplegeres', 'de verpleger'], correctAnswer: 'de verpleegster', explanation: 'verpleger → verpleegster. Ojo, la raíz cambia un poco: verpleeg-.' },
        { id: 'm4l1e-3',  type: 'multiple_choice', prompt: '"De ober" en femenino es…', options: ['de serveerster', 'de oberster', 'de oberin', 'de oberes'], correctAnswer: 'de serveerster', explanation: 'Es la excepción de la lección: no se forma con -ster sobre "ober", es una palabra totalmente distinta.' },
        { id: 'm4l1e-4',  type: 'multiple_choice', prompt: '¿Qué profesión NO cambia entre hombre y mujer?', options: ['de chauffeur', 'de kapper', 'de leraar', 'de boer'], correctAnswer: 'de chauffeur', explanation: 'Chauffeur, minister, postbode, arts… valen igual para todos; solo cambia el plural.' },
        { id: 'm4l1e-5',  type: 'multiple_choice', prompt: '¿Cuál es el plural de "de arts"?', options: ['artsen', 'artss', 'arten', 'artsers'], correctAnswer: 'artsen', explanation: 'arts → artsen, y huisarts → huisartsen.' },
        { id: 'm4l1e-6',  type: 'multiple_choice', prompt: '¿Qué diferencia hay entre "de arts" y "de huisarts"?', options: ['El huisarts es el médico de cabecera', 'El huisarts trabaja en casa', 'Son lo mismo', 'El arts es el enfermero'], correctAnswer: 'El huisarts es el médico de cabecera', explanation: 'Arts = médico en general. Huisarts = tu médico de cabecera, el primero al que vas en NL.' },
        { id: 'm4l1e-7',  type: 'fill_blank', prompt: 'Ik werk ___ een ziekenhuis. (en un hospital)', correctAnswer: 'in', hint: 'in, op o bij · es un edificio en el que entras', explanation: 'Con ziekenhuis se usa "in": Ik werk in een ziekenhuis.' },
        { id: 'm4l1e-8',  type: 'fill_blank', prompt: 'Ik werk ___ een school. (en una escuela)', correctAnswer: 'op', hint: 'in, op o bij · school es de las raras, no sigue la regla del edificio', explanation: 'School y etage llevan "op": Ik werk op een school.' },
        { id: 'm4l1e-9',  type: 'fill_blank', prompt: 'Ik werk ___ een bedrijf. (en una empresa)', correctAnswer: 'bij', alsoAccept: ['voor'], hint: 'aquí no dices dónde estás, dices para quién trabajas', explanation: 'Con bedrijf se usa "bij" (y también vale "voor"): Ik werk bij een bedrijf.' },
        { id: 'm4l1e-10', type: 'true_false', prompt: 'Se dice "Ik werk in thuis".', correctAnswer: 'falso', explanation: '"Thuis" no lleva preposición: Ik werk thuis. Es el aviso de la profe en la presentación.' },
        { id: 'm4l1e-11', type: 'multiple_choice', prompt: 'Trabajas en hostelería. ¿Cómo lo dices?', options: ['Ik werk in de horeca', 'Ik werk op de horeca', 'Ik werk bij horeca', 'Ik werk horeca'], correctAnswer: 'Ik werk in de horeca', explanation: 'El patrón es "Ik werk in de + sector".' },
        { id: 'm4l1e-12', type: 'multiple_choice', prompt: 'in ___ onderwijs · in ___ zorg · in ___ horeca · in ___ landbouw. ¿Cuál de los cuatro sectores lleva HET?', options: ['onderwijs', 'zorg', 'horeca', 'landbouw'], correctAnswer: 'onderwijs', explanation: 'Onderwijs es de het; los otros tres son de de. Se dice in het onderwijs, in de zorg, in de horeca, in de landbouw.' },
        { id: 'm4l1e-13', type: 'multiple_choice', prompt: '"Ik werk voor mezelf" significa…', options: ['Soy autónomo', 'Trabajo solo en la oficina', 'Trabajo gratis', 'Trabajo desde casa'], correctAnswer: 'Soy autónomo', explanation: 'Trabajar para uno mismo = ser zzp\'er (zelfstandige zonder personeel).' },
        { id: 'm4l1e-14', type: 'multiple_choice', prompt: '¿Qué preposición usas para decir CON QUIÉN trabajas?', options: ['met', 'voor', 'in', 'op'], correctAnswer: 'met', explanation: 'met = con (personas) · voor = para (empleador).' },
        { id: 'm4l1e-15', type: 'multiple_choice', prompt: '¿Qué es una "vacature"?', options: ['Una vacante, un puesto libre', 'Unas vacaciones', 'Una entrevista', 'Un contrato fijo'], correctAnswer: 'Una vacante, un puesto libre', explanation: 'Cuidado con el falso amigo: vacature NO son vacaciones (eso es vakantie).' },
        { id: 'm4l1e-16', type: 'multiple_choice', prompt: '¿Qué haces cuando "solliciteren"?', options: ['Te presentas a un puesto', 'Firmas el contrato', 'Pides un aumento', 'Te despides'], correctAnswer: 'Te presentas a un puesto', explanation: 'Solliciteren = postularse. Y el sollicitatiegesprek es la entrevista.' },
        { id: 'm4l1e-17', type: 'word_scramble', prompt: '¿Cómo se dice "vacante"?', correctAnswer: 'vacature', hint: 'un puesto libre en una empresa' },
        { id: 'm4l1e-18', type: 'word_scramble', prompt: '¿Cómo se dice "el empleo, el puesto"?', correctAnswer: 'baan', hint: 'een ___ zoeken = buscar empleo' },
        { id: 'm4l1e-19', type: 'order_sentence', prompt: 'Ordena: "Trabajo con mis compañeros."', options: ['Ik', 'werk', 'met', 'mijn', "collega's"], correctAnswer: "Ik werk met mijn collega's" },
        { id: 'm4l1e-20', type: 'order_sentence', prompt: 'Ordena: "¿En qué sector trabajas?"', options: ['In', 'welke', 'sector', 'werk', 'je?'], correctAnswer: 'In welke sector werk je?' },
      ],
    },
    { type: 'review' },
  ],
};

const m4_les2: Lesson = {
  id: 'm4-les-2-hebben-zijn',
  moduleId: 'het-werk',
  title: 'Les 2 — Grammatica | Hebben & Zijn',
  subtitle: 'Tener y ser/estar en el trabajo',
  order: 2,
  learningObjective: 'Usar hebben y zijn para decir dónde estás, cómo estás, si estás listo y qué tienes',
  estimatedMinutes: 25,
  blocks: [
    {
      type: 'summary',
      title: 'Hebben & Zijn',
      intro: 'Los dos verbos que más vas a usar. Con ellos dices dónde estás, cómo estás, si has terminado y qué tienes: todo lo que hace falta en un día de trabajo.',
      objectives: [
        'Conjugar hebben (tener) y zijn (ser / estar)',
        'Decir dónde estás y cómo estás, y por qué',
        'Decir si estás listo y qué tienes ahora',
      ],
      sections: [
        {
          heading: '📗 Hebben · tener',
          body: 'La **h** se pronuncia siempre, con aspiración. Fíjate en que solo cambian las tres formas del singular.',
          items: [
            { nl: 'ik heb', es: 'yo tengo' },
            { nl: 'jij hebt', es: 'tú tienes' },
            { nl: 'hij / zij heeft', es: 'él / ella tiene' },
            { nl: 'wij · jullie · zij hebben', es: 'nosotros · vosotros · ellos tenemos/tenéis/tienen' },
          ],
        },
        {
          heading: '📘 Zijn · ser / estar',
          body: 'Se pronuncia como «záin». En plural es **siempre zijn**, sin excepciones.',
          items: [
            { nl: 'ik ben', es: 'yo soy / estoy' },
            { nl: 'jij bent', es: 'tú eres / estás' },
            { nl: 'hij / zij is', es: 'él / ella es / está' },
            { nl: 'wij · jullie · zij zijn', es: 'nosotros · vosotros · ellos somos/sois/son' },
          ],
        },
        {
          heading: '📍 Dónde estás',
          body: 'La preposición depende del sitio. Y **thuis va sin preposición**.',
          items: [
            { nl: 'Ik ben thuis', es: 'Estoy en casa' },
            { nl: 'Ik ben op het werk', es: 'Estoy en el trabajo' },
            { nl: 'Ik ben in de trein', es: 'Estoy en el tren' },
            { nl: 'Ik ben op het station', es: 'Estoy en la estación' },
          ],
        },
        {
          heading: '💬 Cómo estás, y por qué',
          body: 'Combina una respuesta de **cómo** con un motivo. "Hoe gaat het?" y "Hoe is het?" son lo mismo.',
          items: [
            { nl: 'Het gaat goed / prima', es: 'Va bien / genial' },
            { nl: 'Niet zo goed / min of meer / redelijk', es: 'No muy bien / más o menos / regular' },
            { nl: 'Ik ben moe · ik heb het druk', es: 'Estoy cansado · estoy muy liado' },
            { nl: 'Ik heb hard gewerkt', es: 'He trabajado duro' },
            { nl: 'Ik ben vrij vandaag', es: 'Hoy tengo el día libre' },
          ],
        },
        {
          heading: '✅ ¿Estás listo? ¿Qué tienes?',
          items: [
            { nl: 'Ben je klaar?: Ja, ik ben klaar', es: '¿Estás listo?: Sí, estoy listo' },
            { nl: 'Nee, ik ben nog niet klaar', es: 'No, todavía no' },
            { nl: 'Ik heb nu pauze / Nederlandse les', es: 'Ahora tengo pausa / clase de neerlandés' },
            { nl: 'Wij hebben avonddienst / een afspraak', es: 'Tenemos turno de tarde / una cita' },
          ],
        },
      ],
      tip: 'Los dos errores típicos: decir **"ik ben honger"** (es *ik heb honger*, el hambre se tiene) y meter preposición en **thuis**. Si dominas eso, ya hablas mejor que muchos.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l2v-thuis', dutch: 'thuis', spanish: 'en casa', article: null, emoji: '🏠', color: '#1D0084', exampleNl: 'Ik ben thuis.', exampleEs: 'Estoy en casa.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-werk', dutch: 'het werk', spanish: 'el trabajo', article: 'het', emoji: '🏢', color: '#025dc7', exampleNl: 'Ik ben op het werk.', exampleEs: 'Estoy en el trabajo.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-trein', dutch: 'de trein', spanish: 'el tren', article: 'de', emoji: '🚆', color: '#4da3ff', exampleNl: 'Ik ben in de trein.', exampleEs: 'Estoy en el tren.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-station', dutch: 'het station', spanish: 'la estación', article: 'het', emoji: '🚉', color: '#1D0084', exampleNl: 'Ik ben op het station.', exampleEs: 'Estoy en la estación.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-kantoor', dutch: 'het kantoor', spanish: 'la oficina', article: 'het', emoji: '🏙️', color: '#025dc7', exampleNl: 'Wij zijn op kantoor.', exampleEs: 'Estamos en la oficina.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-kantine', dutch: 'de kantine', spanish: 'la cantina', article: 'de', emoji: '🍽️', color: '#4da3ff', exampleNl: 'Wij zijn in de kantine.', exampleEs: 'Estamos en la cantina.', category: 'plaats', difficulty: 'A1' },
        { id: 'm4l2v-moe', dutch: 'moe', spanish: 'cansado', article: null, emoji: '😴', color: '#1D0084', exampleNl: 'Ik ben moe.', exampleEs: 'Estoy cansado.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-blij', dutch: 'blij', spanish: 'contento', article: null, emoji: '😄', color: '#025dc7', exampleNl: 'Ik ben blij.', exampleEs: 'Estoy contento.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-boos', dutch: 'boos', spanish: 'enfadado', article: null, emoji: '😠', color: '#4da3ff', exampleNl: 'Ik ben boos.', exampleEs: 'Estoy enfadado.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-verdrietig', dutch: 'verdrietig', spanish: 'triste', article: null, emoji: '😢', color: '#1D0084', exampleNl: 'Ik ben verdrietig.', exampleEs: 'Estoy triste.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-ziek', dutch: 'ziek', spanish: 'enfermo', article: null, emoji: '🤒', color: '#025dc7', exampleNl: 'Ik ben ziek.', exampleEs: 'Estoy enfermo.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-druk', dutch: 'het druk hebben', spanish: 'estar muy liado', article: null, emoji: '😰', color: '#4da3ff', exampleNl: 'Ik heb het druk.', exampleEs: 'Estoy muy liado.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l2v-vrij', dutch: 'vrij zijn', spanish: 'estar libre, tener el día libre', article: null, emoji: '🎉', color: '#1D0084', exampleNl: 'Ik ben vrij vandaag.', exampleEs: 'Hoy tengo el día libre.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-klaar', dutch: 'klaar', spanish: 'listo, terminado', article: null, emoji: '✅', color: '#025dc7', exampleNl: 'Ik ben klaar.', exampleEs: 'Estoy listo.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-nognietklaar', dutch: 'nog niet', spanish: 'todavía no', article: null, emoji: '⏳', color: '#4da3ff', exampleNl: 'Ik ben nog niet klaar.', exampleEs: 'Todavía no he terminado.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-pauze', dutch: 'de pauze', spanish: 'la pausa, el descanso', article: 'de', emoji: '☕', color: '#1D0084', exampleNl: 'Ik heb nu pauze.', exampleEs: 'Ahora tengo pausa.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-dienst', dutch: 'de dienst', spanish: 'el turno', article: 'de', emoji: '🕐', color: '#025dc7', exampleNl: 'Wij hebben avonddienst.', exampleEs: 'Tenemos turno de tarde.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-afspraak', dutch: 'de afspraak', spanish: 'la cita, el compromiso', article: 'de', emoji: '📅', color: '#4da3ff', exampleNl: 'Wij hebben een afspraak.', exampleEs: 'Tenemos una cita.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-les', dutch: 'de les', spanish: 'la clase', article: 'de', emoji: '📚', color: '#1D0084', exampleNl: 'Ik heb nu Nederlandse les.', exampleEs: 'Ahora tengo clase de neerlandés.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l2v-zoon', dutch: 'de zoon', spanish: 'el hijo', article: 'de', emoji: '👦', color: '#025dc7', exampleNl: 'Ik heb een zoon.', exampleEs: 'Tengo un hijo.', category: 'familie', difficulty: 'A1' },
        { id: 'm4l2v-dochter', dutch: 'de dochter', spanish: 'la hija', article: 'de', emoji: '👧', color: '#4da3ff', exampleNl: 'Ik heb een dochter.', exampleEs: 'Tengo una hija.', category: 'familie', difficulty: 'A1' },
        { id: 'm4l2v-honger', dutch: 'honger hebben', spanish: 'tener hambre', article: null, emoji: '🍔', color: '#1D0084', exampleNl: 'Wij hebben honger.', exampleEs: 'Tenemos hambre.', category: 'gevoel', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l2f-1', dutch: 'Waar ben je?', spanish: '¿Dónde estás?' },
        { id: 'm4l2f-2', dutch: 'Ik ben op het werk.', spanish: 'Estoy en el trabajo.' },
        { id: 'm4l2f-3', dutch: 'Ik ben in de trein.', spanish: 'Estoy en el tren.' },
        { id: 'm4l2f-4', dutch: 'Waar zijn jullie?', spanish: '¿Dónde estáis?' },
        { id: 'm4l2f-5', dutch: 'Wij zijn op kantoor.', spanish: 'Estamos en la oficina.' },
        { id: 'm4l2f-6', dutch: 'Hoe gaat het met je?', spanish: '¿Cómo te va?' },
        { id: 'm4l2f-7', dutch: 'Het gaat goed!', spanish: '¡Va bien!' },
        { id: 'm4l2f-8', dutch: 'Het gaat niet goed.', spanish: 'No va bien.' },
        { id: 'm4l2f-9', dutch: 'Ik ben moe, ik heb het druk.', spanish: 'Estoy cansado, estoy muy liado.' },
        { id: 'm4l2f-10', dutch: 'Ben je klaar?', spanish: '¿Estás listo?' },
        { id: 'm4l2f-11', dutch: 'Nee, ik ben nog niet klaar.', spanish: 'No, todavía no he terminado.' },
        { id: 'm4l2f-12', dutch: 'Wat heb je nu?', spanish: '¿Qué tienes ahora?' },
        { id: 'm4l2f-13', dutch: 'Ik heb nu pauze.', spanish: 'Ahora tengo pausa.' },
        { id: 'm4l2f-14', dutch: 'Wij hebben avonddienst.', spanish: 'Tenemos turno de tarde.' },
        { id: 'm4l2f-15', dutch: 'Heb jij kinderen?', spanish: '¿Tienes hijos?' },
        { id: 'm4l2f-16', dutch: 'Nee, ik heb geen kinderen.', spanish: 'No, no tengo hijos.' },
      ],
    },
    {
      type: 'lezen',
      title: 'De eerste dag in de winkel',
      textNl: `Marta is nieuw

Marta is sinds maandag de nieuwe collega in de winkel. Ze is vierentwintig jaar en ze komt uit Spanje. Ze heeft twee collega's in de winkel: Tom en Sanne. Ze zijn allebei aardig.

De winkel is open van tien uur tot zes uur. Op zaterdag is het altijd druk. Marta heeft dan veel werk en aan het eind van de dag is ze moe.

Marta heeft elke dag pauze om half een. De pauze duurt een half uur. Ze heeft meestal een broodje en een appel bij zich. Tom heeft altijd koffie, want zonder koffie wordt hij niet wakker.

Vandaag is het dinsdag en het is rustig in de winkel. Marta is blij: ze heeft tijd om alles te leren.`,
      textEs: `Marta es nueva

Marta es desde el lunes la compañera nueva de la tienda. Tiene veinticuatro años y es de España. Tiene dos compañeros en la tienda: Tom y Sanne. Los dos son majos.

La tienda abre de diez a seis. Los sábados siempre hay mucho movimiento. Marta tiene entonces mucho trabajo y al final del día está cansada.

Marta tiene pausa todos los días a las doce y media. La pausa es de media hora. Suele llevar un bocadillo y una manzana. Tom siempre tiene café, porque sin café no se despierta.

Hoy es martes y la tienda está tranquila. Marta está contenta: tiene tiempo para aprenderlo todo.`,
      exercises: [
        { id: 'm4l2lz-1', type: 'multiple_choice', prompt: '¿Desde qué día trabaja Marta en la tienda?', options: ['Desde el lunes', 'Desde el martes', 'Desde el sábado', 'Desde el domingo'], correctAnswer: 'Desde el lunes', explanation: '"Marta is sinds maandag de nieuwe collega".' },
        { id: 'm4l2lz-2', type: 'multiple_choice', prompt: '¿Cuántos compañeros tiene?', options: ['Dos', 'Uno', 'Tres', 'Cinco'], correctAnswer: 'Dos', explanation: '"Ze heeft twee collega\'s in de winkel: Tom en Sanne".' },
        { id: 'm4l2lz-3', type: 'multiple_choice', prompt: '¿A qué hora es la pausa?', options: ['A las doce y media', 'A la una', 'A las doce', 'A las dos'], correctAnswer: 'A las doce y media', explanation: '"pauze om half een" = a las doce y media. Ojo: half een NO es la una y media.' },
        { id: 'm4l2lz-4', type: 'multiple_choice', prompt: '¿Qué día está siempre lleno?', options: ['El sábado', 'El martes', 'El lunes', 'El jueves'], correctAnswer: 'El sábado', explanation: '"Op zaterdag is het altijd druk".' },
        { id: 'm4l2lz-5', type: 'true_false', prompt: 'Hoy la tienda está muy llena.', correctAnswer: 'falso', explanation: '"Vandaag is het dinsdag en het is rustig in de winkel".' },
        { id: 'm4l2lz-6', type: 'fill_blank', prompt: 'Marta ___ vierentwintig jaar. (tiene)', correctAnswer: 'is', hint: 'la edad en neerlandés va con zijn, no con hebben', explanation: 'Se dice "ik ben 24 jaar", no "ik heb 24 jaar". Es de los errores más típicos del hispanohablante.' },
        { id: 'm4l2lz-7', type: 'fill_blank', prompt: 'Marta ___ veel werk op zaterdag. (tiene)', correctAnswer: 'heeft', hint: 'aquí sí es hebben', explanation: '"Werk hebben" = tener trabajo.' },
        { id: 'm4l2lz-8', type: 'multiple_choice', prompt: '¿Cuánto dura la pausa?', options: ['Media hora', 'Una hora', 'Quince minutos', 'Dos horas'], correctAnswer: 'Media hora', explanation: '"De pauze is een half uur".' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d2',
        title: 'Gesprek – De nieuwe collega',
        context: 'Tom ziet Marta voor het eerst op het werk. Let op de werkwoorden hebben en zijn: bijna elke zin heeft er een.',
        lines: [
          { id: 'm4d2-1',  speaker: 'Tom', dutch: 'Hallo, ben jij nieuw?', spanish: 'Hola, ¿eres nueva?' },
          { id: 'm4d2-2',  speaker: 'Marta', dutch: 'Ja, ik ben nieuw. Ik ben Marta.', spanish: 'Sí, soy nueva. Soy Marta.' },
          { id: 'm4d2-3',  speaker: 'Tom', dutch: 'Aangenaam, Marta. Ik ben Tom. Hoe gaat het?', spanish: 'Encantado, Marta. Soy Tom. ¿Cómo estás?' },
          { id: 'm4d2-4',  speaker: 'Marta', dutch: 'Het gaat goed, maar ik ben een beetje moe vandaag.', spanish: 'Estoy bien, pero hoy estoy un poco cansada.' },
          { id: 'm4d2-5',  speaker: 'Tom', dutch: 'Heb je veel werk?', spanish: '¿Tienes mucho trabajo?' },
          { id: 'm4d2-6',  speaker: 'Marta', dutch: 'Ja, ik heb veel werk.', spanish: 'Sí, tengo mucho trabajo.' },
          { id: 'm4d2-7',  speaker: 'Tom', dutch: 'Waar ben je vandaag?', spanish: '¿Dónde estás hoy?' },
          { id: 'm4d2-8',  speaker: 'Marta', dutch: 'Ik ben in de winkel.', spanish: 'Estoy en la tienda.' },
          { id: 'm4d2-9',  speaker: 'Tom', dutch: 'Heb je collega\'s daar?', spanish: '¿Tienes compañeros allí?' },
          { id: 'm4d2-10', speaker: 'Marta', dutch: 'Ja, ik heb twee collega\'s. Ze zijn aardig.', spanish: 'Sí, tengo dos compañeros. Son majos.' },
          { id: 'm4d2-11', speaker: 'Tom', dutch: 'Heb je nu pauze?', spanish: '¿Tienes pausa ahora?' },
          { id: 'm4d2-12', speaker: 'Marta', dutch: 'Ja, ik heb nu pauze.', spanish: 'Sí, ahora tengo pausa.' },
          { id: 'm4d2-13', speaker: 'Tom', dutch: 'Heb je eten bij je?', spanish: '¿Llevas algo de comer?' },
          { id: 'm4d2-14', speaker: 'Marta', dutch: 'Ja, ik heb een broodje en een appel.', spanish: 'Sí, tengo un bocadillo y una manzana.' },
          { id: 'm4d2-15', speaker: 'Tom', dutch: 'Is het druk in de winkel?', spanish: '¿Hay mucha gente en la tienda?' },
          { id: 'm4d2-16', speaker: 'Marta', dutch: 'Ja, het is druk.', spanish: 'Sí, está llena.' },
          { id: 'm4d2-17', speaker: 'Tom', dutch: 'Oké, succes!', spanish: 'Vale, ¡suerte!' },
          { id: 'm4d2-18', speaker: 'Marta', dutch: 'Dank je!', spanish: '¡Gracias!' },
        ],
      },
      exercises: [
        { id: 'm4d2q-1', type: 'multiple_choice', prompt: '¿Cómo se siente Marta hoy?', options: ['Un poco cansada', 'Enferma', 'Enfadada', 'Muy descansada'], correctAnswer: 'Un poco cansada', explanation: '"ik ben een beetje moe vandaag".' },
        { id: 'm4d2q-2', type: 'multiple_choice', prompt: '¿Dónde está Marta hoy?', options: ['En la tienda', 'En casa', 'En la oficina', 'En el hospital'], correctAnswer: 'En la tienda', explanation: '"Ik ben in de winkel".' },
        { id: 'm4d2q-3', type: 'multiple_choice', prompt: '¿Qué lleva Marta para comer?', options: ['Un bocadillo y una manzana', 'Solo café', 'Una ensalada', 'Nada'], correctAnswer: 'Un bocadillo y una manzana', explanation: '"ik heb een broodje en een appel".' },
        { id: 'm4d2q-4', type: 'true_false', prompt: 'Los compañeros de Marta son antipáticos.', correctAnswer: 'falso', explanation: '"Ze zijn aardig" = son majos.' },
        { id: 'm4d2q-5', type: 'fill_blank', prompt: 'Ik ___ nu pauze. (tengo)', correctAnswer: 'heb', hint: 'hebben en primera persona', explanation: 'Pauze hebben = tener pausa.' },
        { id: 'm4d2q-6', type: 'fill_blank', prompt: 'Ik ___ in de winkel. (estoy)', correctAnswer: 'ben', hint: 'zijn en primera persona', explanation: 'Estar en un sitio va con zijn.' },
        { id: 'm4d2q-7', type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre "Heb je veel werk?" y "Ben je moe?"', options: ['Hebben es tener, zijn es ser o estar', 'Son lo mismo', 'Hebben es para preguntas y zijn para respuestas', 'Zijn solo se usa en pasado'], correctAnswer: 'Hebben es tener, zijn es ser o estar', explanation: 'Es la regla de toda esta lección: hebben = tener, zijn = ser/estar.' },
        { id: 'm4d2q-8', type: 'multiple_choice', prompt: '¿Qué significa "Is het druk?"', options: ['¿Hay mucha gente?', '¿Está cerrado?', '¿Está lejos?', '¿Es caro?'], correctAnswer: '¿Hay mucha gente?', explanation: 'Druk = concurrido, con mucho movimiento. Lo vas a oír todos los días.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l2e-1',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta con "jij" del verbo hebben?', options: ['jij hebt', 'jij heb', 'jij heeft', 'jij hebben'], correctAnswer: 'jij hebt', explanation: 'ik heb · jij hebt · hij/zij heeft.' },
        { id: 'm4l2e-2',  type: 'multiple_choice', prompt: '¿Y con "hij"?', options: ['hij heeft', 'hij hebt', 'hij heb', 'hij hebben'], correctAnswer: 'hij heeft', explanation: 'La tercera persona del singular es "heeft", con doble e.' },
        { id: 'm4l2e-3',  type: 'multiple_choice', prompt: '¿Cuál es la forma correcta con "jij" del verbo zijn?', options: ['jij bent', 'jij ben', 'jij is', 'jij zijn'], correctAnswer: 'jij bent', explanation: 'ik ben · jij bent · hij/zij is.' },
        { id: 'm4l2e-4',  type: 'multiple_choice', prompt: 'En plural, el verbo zijn es…', options: ['siempre zijn', 'siempre bent', 'siempre is', 'depende del pronombre'], correctAnswer: 'siempre zijn', explanation: 'wij zijn · jullie zijn · zij zijn. En plural no cambia nunca.' },
        { id: 'm4l2e-5',  type: 'fill_blank', prompt: 'Ik ___ Carlos en ik ___ leraar. (ser)', correctAnswer: 'ben ben', hint: 'la misma forma las dos veces', explanation: 'Ik ben Carlos en ik ben leraar.' },
        { id: 'm4l2e-6',  type: 'fill_blank', prompt: 'Zij ___ een auto. (ella: tener)', correctAnswer: 'heeft', hint: 'tercera persona del singular' },
        { id: 'm4l2e-7',  type: 'fill_blank', prompt: 'Wij ___ honger. (tener)', correctAnswer: 'hebben', hint: 'plural' },
        { id: 'm4l2e-8',  type: 'true_false', prompt: 'Para decir "tengo hambre" se dice "ik ben honger".', correctAnswer: 'falso', explanation: 'El hambre se TIENE: "ik heb honger". Es el calco del español que más se oye.' },
        { id: 'm4l2e-9',  type: 'multiple_choice', prompt: '¿Cómo dices "Estoy en casa"?', options: ['Ik ben thuis', 'Ik ben in thuis', 'Ik ben op thuis', 'Ik ben in het thuis'], correctAnswer: 'Ik ben thuis', explanation: 'Thuis no lleva preposición nunca.' },
        { id: 'm4l2e-10', type: 'fill_blank', prompt: 'Ik ben ___ het werk. (en el trabajo)', correctAnswer: 'op', hint: 'no es "in"' },
        { id: 'm4l2e-11', type: 'fill_blank', prompt: 'Ik ben ___ de trein. (en el tren)', correctAnswer: 'in', hint: 'dentro del vagón' },
        { id: 'm4l2e-12', type: 'fill_blank', prompt: 'Ik ben ___ het station. (en la estación)', correctAnswer: 'op', hint: 'la misma que con "het werk"' },
        { id: 'm4l2e-13', type: 'multiple_choice', prompt: 'Te preguntan "Ben je klaar?" y todavía no has terminado. ¿Qué contestas?', options: ['Nee, ik ben nog niet klaar', 'Nee, ik ben niet klaar nog', 'Nee, ik heb nog niet klaar', 'Nee, ik ben klaar niet'], correctAnswer: 'Nee, ik ben nog niet klaar', explanation: '"Nog niet" = todavía no, y va junto delante de klaar.' },
        { id: 'm4l2e-14', type: 'multiple_choice', prompt: '"Wij hebben avonddienst" significa…', options: ['Tenemos turno de tarde', 'Tenemos una cita por la tarde', 'Estamos cansados', 'Salimos por la tarde'], correctAnswer: 'Tenemos turno de tarde', explanation: 'De dienst = el turno. Avond = tarde/noche.' },
        { id: 'm4l2e-15', type: 'multiple_choice', prompt: '¿Qué contestas a "Heb jij kinderen?" si no tienes?', options: ['Nee, ik heb geen kinderen', 'Nee, ik heb niet kinderen', 'Nee, ik ben geen kinderen', 'Nee, ik heb kinderen niet'], correctAnswer: 'Nee, ik heb geen kinderen', explanation: 'Para negar un sustantivo se usa "geen", no "niet".' },
        { id: 'm4l2e-16', type: 'multiple_choice', prompt: '"Hoe is het?" es lo mismo que…', options: ['Hoe gaat het?', 'Wat heb je?', 'Waar ben je?', 'Ben je klaar?'], correctAnswer: 'Hoe gaat het?', explanation: 'Son sinónimos: las dos preguntan cómo estás.' },
        { id: 'm4l2e-17', type: 'order_sentence', prompt: 'Ordena: "Estamos un poco cansados."', options: ['Wij', 'zijn', 'een', 'beetje', 'moe'], correctAnswer: 'Wij zijn een beetje moe' },
        { id: 'm4l2e-18', type: 'order_sentence', prompt: 'Ordena: "Tenemos mucho trabajo hoy."', options: ['Wij', 'hebben', 'veel', 'werk', 'vandaag'], correctAnswer: 'Wij hebben veel werk vandaag', alsoAccept: ['Wij hebben vandaag veel werk'] },
        { id: 'm4l2e-19', type: 'word_scramble', prompt: '¿Cómo se dice "listo, terminado"?', correctAnswer: 'klaar', hint: 'Ben je ___?' },
        { id: 'm4l2e-20', type: 'word_scramble', prompt: '¿Cómo se dice "la pausa"?', correctAnswer: 'pauze', hint: 'Ik heb nu ___.' },
      ],
    },
    { type: 'review' },
  ],
};

const m4_les3: Lesson = {
  id: 'm4-les-3-om-te',
  moduleId: 'het-werk',
  title: 'Les 3 — Grammatica | Om…te',
  subtitle: 'Decir para qué haces las cosas',
  order: 3,
  learningObjective: 'Expresar el objetivo de una acción con om…te + infinitivo',
  estimatedMinutes: 25,
  blocks: [
    {
      type: 'summary',
      title: 'Om…te',
      intro: 'Con "om…te" dices PARA QUÉ haces algo. Es la respuesta a "Waarvoor doe je dat?", y una vez que la tienes, tus frases dejan de ser sueltas y empiezan a explicar tus motivos.',
      objectives: [
        'Formar frases con om + te + infinitivo',
        'Colocar el complemento entre "om" y "te"',
        'Contestar a "¿para qué?" en el día a día',
      ],
      sections: [
        {
          heading: '🔧 La estructura',
          body: 'La regla que no falla: **el verbo va SIEMPRE al final**, con "te" justo delante.',
          items: [
            { nl: 'Ik werk om te leven', es: 'Trabajo para vivir: sin complemento: om + te + infinitivo' },
            { nl: 'Ik werk om geld te sparen', es: 'Trabajo para ahorrar dinero: con complemento: om + complemento + te + infinitivo' },
          ],
        },
        {
          heading: '🎯 Para qué trabajas',
          items: [
            { nl: 'Ik werk om de huur te betalen', es: 'Trabajo para pagar el alquiler' },
            { nl: 'Ik werk om een huis te kopen', es: 'Trabajo para comprar una casa' },
            { nl: 'Ik studeer Nederlands om de taal te leren', es: 'Estudio neerlandés para aprender el idioma' },
          ],
        },
        {
          heading: '🧰 Para qué sirve cada cosa',
          body: 'La pregunta es **"Waarvoor gebruik je…?"** y se contesta con om … te …',
          items: [
            { nl: 'Een computer? Om te werken', es: '¿Un ordenador? Para trabajar' },
            { nl: 'Een pen? Om notities te maken', es: '¿Un bolígrafo? Para tomar notas' },
            { nl: 'Een telefoon? Om mijn moeder te bellen', es: '¿Un teléfono? Para llamar a mi madre' },
            { nl: 'Een koelkast? Om het eten te bewaren', es: '¿Una nevera? Para conservar la comida' },
          ],
        },
        {
          heading: '⚠️ Los verbos separables',
          body: 'Si el verbo es separable, **"te" se mete en medio**: afspreken → om met hem **af te spreken**.',
          items: [
            { nl: 'Ik bel Kees om met hem af te spreken', es: 'Llamo a Kees para quedar con él' },
            { nl: 'Wij fietsen naar de stad om te gaan winkelen', es: 'Vamos en bici al centro para ir de compras' },
          ],
        },
      ],
      tip: 'En español el verbo va justo detrás de "para" (*para pagar el alquiler*). En neerlandés se va al final: **om de huur te betalen**. Piensa la frase entera antes de empezar a hablar y no te quedarás colgado a mitad.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l3v-sparen', dutch: 'sparen', spanish: 'ahorrar', article: null, emoji: '💶', color: '#1D0084', exampleNl: 'Ik werk om geld te sparen.', exampleEs: 'Trabajo para ahorrar dinero.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-betalen', dutch: 'betalen', spanish: 'pagar', article: null, emoji: '🧾', color: '#025dc7', exampleNl: 'Ik werk om de huur te betalen.', exampleEs: 'Trabajo para pagar el alquiler.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-huur', dutch: 'de huur', spanish: 'el alquiler', article: 'de', emoji: '🏠', color: '#4da3ff', exampleNl: 'De huur is hoog in Amsterdam.', exampleEs: 'El alquiler es alto en Ámsterdam.', category: 'wonen', difficulty: 'A1' },
        { id: 'm4l3v-kopen', dutch: 'kopen', spanish: 'comprar', article: null, emoji: '🛒', color: '#1D0084', exampleNl: 'Ik werk om een huis te kopen.', exampleEs: 'Trabajo para comprar una casa.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-huren', dutch: 'huren', spanish: 'alquilar', article: null, emoji: '🔑', color: '#025dc7', exampleNl: 'Wij zoeken een appartement om te huren.', exampleEs: 'Buscamos un piso para alquilar.', category: 'wonen', difficulty: 'A1' },
        { id: 'm4l3v-boterham', dutch: 'de boterham', spanish: 'el sándwich', article: 'de', emoji: '🥪', color: '#4da3ff', exampleNl: 'Ik koop brood om een boterham te maken.', exampleEs: 'Compro pan para hacer un sándwich.', category: 'eten', difficulty: 'A1' },
        { id: 'm4l3v-afspreken', dutch: 'afspreken', spanish: 'quedar (con alguien)', article: null, emoji: '📞', color: '#1D0084', exampleNl: 'Ik bel Kees om met hem af te spreken.', exampleEs: 'Llamo a Kees para quedar con él.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-verlaten', dutch: 'verlaten', spanish: 'salir de, abandonar', article: null, emoji: '🚪', color: '#025dc7', exampleNl: 'Ik verlaat mijn huis om te gaan werken.', exampleEs: 'Salgo de casa para ir a trabajar.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-notities', dutch: 'notities maken', spanish: 'tomar notas', article: null, emoji: '🖊️', color: '#4da3ff', exampleNl: 'Ik gebruik een pen om notities te maken.', exampleEs: 'Uso un bolígrafo para tomar notas.', category: 'studie', difficulty: 'A1' },
        { id: 'm4l3v-bewaren', dutch: 'bewaren', spanish: 'conservar, guardar', article: null, emoji: '🧊', color: '#1D0084', exampleNl: 'Een koelkast is om het eten te bewaren.', exampleEs: 'Una nevera es para conservar la comida.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l3v-koelkast', dutch: 'de koelkast', spanish: 'la nevera', article: 'de', emoji: '🧊', color: '#025dc7', exampleNl: 'De koelkast is leeg.', exampleEs: 'La nevera está vacía.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l3v-mes', dutch: 'het mes', spanish: 'el cuchillo', article: 'het', emoji: '🔪', color: '#4da3ff', exampleNl: 'Ik gebruik een mes om brood te snijden.', exampleEs: 'Uso un cuchillo para cortar pan.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l3v-bezoeken', dutch: 'bezoeken', spanish: 'visitar', article: null, emoji: '✈️', color: '#1D0084', exampleNl: 'Ik ga naar Spanje om mijn familie te bezoeken.', exampleEs: 'Voy a España para visitar a mi familia.', category: 'werkwoorden', difficulty: 'A1' },
        { id: 'm4l3v-winkelen', dutch: 'winkelen', spanish: 'ir de compras', article: null, emoji: '🛍️', color: '#025dc7', exampleNl: 'Wij fietsen naar de stad om te gaan winkelen.', exampleEs: 'Vamos en bici al centro para ir de compras.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm4l3v-halen', dutch: 'halen', spanish: 'sacar, conseguir', article: null, emoji: '🎓', color: '#4da3ff', exampleNl: 'Zij gaat naar school om haar diploma te halen.', exampleEs: 'Va a la escuela para sacarse el título.', category: 'studie', difficulty: 'A1' },
        { id: 'm4l3v-diploma', dutch: 'het diploma', spanish: 'el título, el diploma', article: 'het', emoji: '📜', color: '#1D0084', exampleNl: 'Ik wil mijn diploma halen.', exampleEs: 'Quiero sacarme el título.', category: 'studie', difficulty: 'A1' },
        { id: 'm4l3v-oefenen', dutch: 'oefenen', spanish: 'practicar', article: null, emoji: '💪', color: '#025dc7', exampleNl: 'Oefenen is belangrijk om de taal te leren.', exampleEs: 'Practicar es importante para aprender el idioma.', category: 'studie', difficulty: 'A1' },
        { id: 'm4l3v-belangrijk', dutch: 'belangrijk', spanish: 'importante', article: null, emoji: '⭐', color: '#4da3ff', exampleNl: 'Dat is heel belangrijk.', exampleEs: 'Eso es muy importante.', category: 'algemeen', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l3f-1', dutch: 'Waarvoor doe je dat?', spanish: '¿Para qué haces eso?' },
        { id: 'm4l3f-2', dutch: 'Ik werk om te leven.', spanish: 'Trabajo para vivir.' },
        { id: 'm4l3f-3', dutch: 'Ik werk om geld te sparen.', spanish: 'Trabajo para ahorrar dinero.' },
        { id: 'm4l3f-4', dutch: 'Ik werk om de huur te betalen.', spanish: 'Trabajo para pagar el alquiler.' },
        { id: 'm4l3f-5', dutch: 'Ik werk om een huis te kopen.', spanish: 'Trabajo para comprar una casa.' },
        { id: 'm4l3f-6', dutch: 'Ik studeer Nederlands om de taal te leren.', spanish: 'Estudio neerlandés para aprender el idioma.' },
        { id: 'm4l3f-7', dutch: 'Ik koop brood om een boterham te maken.', spanish: 'Compro pan para hacer un sándwich.' },
        { id: 'm4l3f-8', dutch: 'Ik verlaat mijn huis om te gaan werken.', spanish: 'Salgo de casa para ir a trabajar.' },
        { id: 'm4l3f-9', dutch: 'Ik bel Kees om met hem af te spreken.', spanish: 'Llamo a Kees para quedar con él.' },
        { id: 'm4l3f-10', dutch: 'Waarvoor gebruik je een computer?', spanish: '¿Para qué usas un ordenador?' },
        { id: 'm4l3f-11', dutch: 'Om te werken.', spanish: 'Para trabajar.' },
        { id: 'm4l3f-12', dutch: 'Om notities te maken.', spanish: 'Para tomar notas.' },
        { id: 'm4l3f-13', dutch: 'Om het eten te bewaren.', spanish: 'Para conservar la comida.' },
        { id: 'm4l3f-14', dutch: 'Om mijn moeder te bellen.', spanish: 'Para llamar a mi madre.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Waarvoor werkt Kees?',
      textNl: `Iedereen heeft een reden

Kees werkt vier dagen per week bij een garage in Utrecht. Hij werkt om zijn hypotheek te betalen, maar ook om geld te sparen. Volgend jaar wil hij naar Canada. Hij spaart nu al twee jaar.

Zijn collega Fatima heeft een andere reden. Zij volgt op maandagavond een cursus Nederlands om beter met de klanten te spreken. De cursus is van zeven tot negen uur en kost honderd euro per maand.

De baas van de garage, meneer De Vries, komt elke ochtend om half acht om de agenda van de dag te bekijken. Hij zegt altijd hetzelfde: wij zijn hier niet om snel te werken, maar om goed te werken.

Op vrijdag is de garage dicht. Kees gebruikt die dag om boodschappen te doen en om zijn moeder te bezoeken.`,
      textEs: `Cada uno tiene su motivo

Kees trabaja cuatro días por semana en un taller de Utrecht. Trabaja para pagar su hipoteca, pero también para ahorrar dinero. El año que viene quiere ir a Canadá. Lleva ya dos años ahorrando.

Su compañera Fatima tiene otro motivo. Ella hace los lunes por la tarde un curso de neerlandés para hablar mejor con los clientes. El curso es de siete a nueve y cuesta cien euros al mes.

El jefe del taller, el señor De Vries, llega cada mañana a las siete y media para revisar la agenda del día. Siempre dice lo mismo: no estamos aquí para trabajar rápido, sino para trabajar bien.

Los viernes el taller está cerrado. Kees aprovecha ese día para hacer la compra y para visitar a su madre.`,
      exercises: [
        { id: 'm4l3lz-1', type: 'multiple_choice', prompt: '¿Para qué trabaja Kees?', options: ['Para pagar su hipoteca y ahorrar', 'Para comprar un coche', 'Para aprender neerlandés', 'Para ayudar a su madre'], correctAnswer: 'Para pagar su hipoteca y ahorrar', explanation: '"om zijn hypotheek te betalen, maar ook om geld te sparen".' },
        { id: 'm4l3lz-2', type: 'multiple_choice', prompt: '¿Para qué hace Fatima el curso?', options: ['Para hablar mejor con los clientes', 'Para cambiar de trabajo', 'Para ir a Canadá', 'Para ayudar a Kees'], correctAnswer: 'Para hablar mejor con los clientes', explanation: '"om beter met de klanten te spreken".' },
        { id: 'm4l3lz-3', type: 'multiple_choice', prompt: '¿Qué día por la tarde es el curso?', options: ['El lunes', 'El martes', 'El jueves', 'El viernes'], correctAnswer: 'El lunes', explanation: '"op maandagavond een cursus Nederlands".' },
        { id: 'm4l3lz-4', type: 'multiple_choice', prompt: '¿Cuánto cuesta el curso al mes?', options: ['100 euros', '150 euros', '70 euros', '200 euros'], correctAnswer: '100 euros', explanation: '"kost honderd euro per maand".' },
        { id: 'm4l3lz-5', type: 'multiple_choice', prompt: '¿A qué hora llega el jefe?', options: ['A las siete y media', 'A las ocho y media', 'A las siete', 'A las nueve'], correctAnswer: 'A las siete y media', explanation: '"om half acht" = a las siete y media.' },
        { id: 'm4l3lz-6', type: 'true_false', prompt: 'El taller abre los viernes.', correctAnswer: 'falso', explanation: '"Op vrijdag is de garage dicht".' },
        { id: 'm4l3lz-7', type: 'fill_blank', prompt: 'Ik werk ___ geld ___ sparen. (para ahorrar dinero)', correctAnswer: 'om te', hint: 'la estructura de esta lección', explanation: 'Om + complemento + te + infinitivo: "om geld te sparen".' },
        { id: 'm4l3lz-8', type: 'multiple_choice', prompt: '¿Dónde va el "te" en la frase "Ik ga naar het centrum om boodschappen ___ doen"?', options: ['Justo antes del infinitivo', 'Al principio de la frase', 'Detrás del infinitivo', 'No se pone'], correctAnswer: 'Justo antes del infinitivo', explanation: 'El "te" va siempre pegado delante del infinitivo, al final: "om boodschappen te doen".' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d3',
        title: 'Gesprek – Waarvoor doe je dat?',
        context: 'Kees en Fatima praten in de pauze over hun plannen. Luister naar de zinnen met om ... te.',
        lines: [
          { id: 'm4d3-1',  speaker: 'Fatima', dutch: 'Kees, waarom werk jij zo veel?', spanish: 'Kees, ¿por qué trabajas tanto?' },
          { id: 'm4d3-2',  speaker: 'Kees', dutch: 'Ik werk om geld te sparen. Volgend jaar ga ik naar Canada.', spanish: 'Trabajo para ahorrar dinero. El año que viene me voy a Canadá.' },
          { id: 'm4d3-3',  speaker: 'Fatima', dutch: 'Wat leuk! En hoe lang spaar je al?', spanish: '¡Qué bien! ¿Y cuánto llevas ahorrando?' },
          { id: 'm4d3-4',  speaker: 'Kees', dutch: 'Twee jaar. En jij? Waarvoor volg jij die cursus?', spanish: 'Dos años. ¿Y tú? ¿Para qué haces ese curso?' },
          { id: 'm4d3-5',  speaker: 'Fatima', dutch: 'Om beter met de klanten Nederlands te spreken.', spanish: 'Para hablar mejor neerlandés con los clientes.' },
          { id: 'm4d3-6',  speaker: 'Kees', dutch: 'Slim. Wanneer is de cursus?', spanish: 'Qué lista. ¿Cuándo es el curso?' },
          { id: 'm4d3-7',  speaker: 'Fatima', dutch: 'Op maandagavond, van zeven tot negen uur.', spanish: 'Los lunes por la tarde, de siete a nueve.' },
          { id: 'm4d3-8',  speaker: 'Kees', dutch: 'En daarna? Ga je dan een nieuwe baan zoeken?', spanish: '¿Y después? ¿Vas a buscar un trabajo nuevo?' },
          { id: 'm4d3-9',  speaker: 'Fatima', dutch: 'Misschien. Ik leer nu vooral om zelfverzekerder te worden.', spanish: 'Quizá. Ahora estudio sobre todo para tener más confianza.' },
          { id: 'm4d3-10', speaker: 'Kees', dutch: 'Dat begrijp ik. Ik gebruik mijn vrije dag om boodschappen te doen.', spanish: 'Lo entiendo. Yo uso mi día libre para hacer la compra.' },
          { id: 'm4d3-11', speaker: 'Fatima', dutch: 'En om je moeder te bezoeken, toch?', spanish: 'Y para visitar a tu madre, ¿no?' },
          { id: 'm4d3-12', speaker: 'Kees', dutch: 'Precies. Zij belt mij elke week om te vragen hoe het gaat.', spanish: 'Exacto. Ella me llama cada semana para preguntar qué tal estoy.' },
        ],
      },
      exercises: [
        { id: 'm4d3q-1', type: 'multiple_choice', prompt: '¿Para qué trabaja tanto Kees?', options: ['Para ahorrar dinero', 'Para comprar una casa', 'Para pagar un curso', 'Para ayudar a Fatima'], correctAnswer: 'Para ahorrar dinero', explanation: '"Ik werk om geld te sparen".' },
        { id: 'm4d3q-2', type: 'multiple_choice', prompt: '¿Adónde quiere ir el año que viene?', options: ['A Canadá', 'A España', 'A Bélgica', 'A Alemania'], correctAnswer: 'A Canadá', explanation: '"Volgend jaar ga ik naar Canada".' },
        { id: 'm4d3q-3', type: 'multiple_choice', prompt: '¿Para qué hace Fatima el curso?', options: ['Para hablar mejor con los clientes', 'Para viajar', 'Para ganar más', 'Para ayudar a su hijo'], correctAnswer: 'Para hablar mejor con los clientes', explanation: '"Om beter met de klanten Nederlands te spreken".' },
        { id: 'm4d3q-4', type: 'multiple_choice', prompt: '¿De qué hora a qué hora es el curso?', options: ['De siete a nueve', 'De seis a ocho', 'De ocho a diez', 'De cinco a siete'], correctAnswer: 'De siete a nueve', explanation: '"van zeven tot negen uur".' },
        { id: 'm4d3q-5', type: 'true_false', prompt: 'La madre de Kees le llama todas las semanas.', correctAnswer: 'verdadero', explanation: '"Zij belt mij elke week om te vragen hoe het gaat".' },
        { id: 'm4d3q-6', type: 'fill_blank', prompt: 'Ik gebruik mijn vrije dag ___ boodschappen ___ doen.', correctAnswer: 'om te', hint: 'las dos palabras de la estructura', explanation: 'Om ... te + infinitivo, con el complemento en medio.' },
        { id: 'm4d3q-7', type: 'multiple_choice', prompt: 'Cuando el verbo es separable, ¿dónde va el "te"?', options: ['En medio del verbo: op te nemen', 'Delante del verbo entero', 'Detrás del verbo', 'Se quita el te'], correctAnswer: 'En medio del verbo: op te nemen', explanation: 'Con verbos separables el te se mete dentro: "om contact op te nemen", "om af te spreken".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l3e-1',  type: 'multiple_choice', prompt: '¿Dónde va el verbo en una frase con om…te?', options: ['Al final', 'Justo detrás de "om"', 'Delante del sujeto', 'Da igual'], correctAnswer: 'Al final', explanation: 'om + (complemento) + te + infinitivo, y el infinitivo cierra la frase.' },
        { id: 'm4l3e-2',  type: 'multiple_choice', prompt: '¿Cuál es correcta?', options: ['Ik werk om geld te sparen', 'Ik werk om te sparen geld', 'Ik werk om sparen te geld', 'Ik werk te om geld sparen'], correctAnswer: 'Ik werk om geld te sparen', explanation: 'El complemento (geld) va entre "om" y "te".' },
        { id: 'm4l3e-3',  type: 'multiple_choice', prompt: '"Trabajo para vivir" es…', options: ['Ik werk om te leven', 'Ik werk om leven te', 'Ik werk te leven om', 'Ik werk voor leven'], correctAnswer: 'Ik werk om te leven', explanation: 'Sin complemento se quedan juntos: om te + infinitivo.' },
        { id: 'm4l3e-4',  type: 'fill_blank', prompt: 'Ik studeer Nederlands ___ de taal te leren.', correctAnswer: 'om', hint: 'la palabra que abre el objetivo' },
        { id: 'm4l3e-5',  type: 'fill_blank', prompt: 'Ik koop brood om een boterham ___ maken.', correctAnswer: 'te', hint: 'va justo delante del infinitivo' },
        { id: 'm4l3e-6',  type: 'multiple_choice', prompt: 'Con un verbo separable como "afspreken", ¿dónde va el "te"?', options: ['En medio: af te spreken', 'Delante: te afspreken', 'Detrás: afspreken te', 'No se pone te'], correctAnswer: 'En medio: af te spreken', explanation: 'El prefijo se separa y el "te" se cuela dentro: om met hem af te spreken.' },
        { id: 'm4l3e-7',  type: 'multiple_choice', prompt: '¿Para qué usas una nevera?', options: ['Om het eten te bewaren', 'Om te eten bewaren', 'Om bewaren het eten te', 'Voor het eten bewaren'], correctAnswer: 'Om het eten te bewaren', explanation: 'Bewaren = conservar, guardar.' },
        { id: 'm4l3e-8',  type: 'multiple_choice', prompt: '¿Qué pregunta usas para saber el objetivo?', options: ['Waarvoor doe je dat?', 'Waar doe je dat?', 'Wanneer doe je dat?', 'Hoe doe je dat?'], correctAnswer: 'Waarvoor doe je dat?', explanation: 'Waarvoor = para qué. Waar = dónde.' },
        { id: 'm4l3e-9',  type: 'multiple_choice', prompt: '"Wij zoeken een appartement…" ¿cómo sigue?', options: ['om te huren of te kopen', 'om huren of kopen te', 'om te huren of kopen te', 'te huren om kopen'], correctAnswer: 'om te huren of te kopen', explanation: 'Con dos infinitivos, cada uno lleva su "te".' },
        { id: 'm4l3e-10', type: 'multiple_choice', prompt: '"Zij gaat naar school…" ¿para qué?', options: ['om haar diploma te halen', 'om te halen haar diploma', 'om haar diploma halen te', 'voor haar diploma halen'], correctAnswer: 'om haar diploma te halen', explanation: 'Een diploma halen = sacarse el título.' },
        { id: 'm4l3e-11', type: 'true_false', prompt: 'En "om ... te ...", el complemento va detrás del infinitivo.', correctAnswer: 'falso', explanation: 'Va DELANTE: om + complemento + te + infinitivo.' },
        { id: 'm4l3e-12', type: 'order_sentence', prompt: 'Ordena: "Trabajo para pagar el alquiler."', options: ['Ik', 'werk', 'om', 'de', 'huur', 'te', 'betalen'], correctAnswer: 'Ik werk om de huur te betalen' },
        { id: 'm4l3e-13', type: 'order_sentence', prompt: 'Ordena: "Salgo de casa para ir a trabajar."', options: ['Ik', 'verlaat', 'mijn', 'huis', 'om', 'te', 'gaan', 'werken'], correctAnswer: 'Ik verlaat mijn huis om te gaan werken' },
        { id: 'm4l3e-14', type: 'order_sentence', prompt: 'Ordena: "Voy a España para visitar a mi familia."', options: ['Ik', 'ga', 'naar', 'Spanje', 'om', 'mijn', 'familie', 'te', 'bezoeken'], correctAnswer: 'Ik ga naar Spanje om mijn familie te bezoeken' },
        { id: 'm4l3e-15', type: 'word_scramble', prompt: '¿Cómo se dice "ahorrar"?', correctAnswer: 'sparen', hint: 'geld ___' },
        { id: 'm4l3e-16', type: 'word_scramble', prompt: '¿Cómo se dice "el alquiler"?', correctAnswer: 'huur', hint: 'lo que pagas cada mes por tu casa' },
        { id: 'm4l3e-17', type: 'multiple_choice', prompt: '¿Qué significa "oefenen"?', options: ['Practicar', 'Trabajar', 'Descansar', 'Enseñar'], correctAnswer: 'Practicar', explanation: 'Oefenen is belangrijk om de taal te leren.' },
        { id: 'm4l3e-18', type: 'multiple_choice', prompt: '¿Qué significa "bezoeken"?', options: ['Visitar', 'Buscar', 'Llamar', 'Recoger'], correctAnswer: 'Visitar', explanation: 'Mijn familie bezoeken = visitar a mi familia.' },
      ],
    },
    { type: 'review' },
  ],
};

const m4_les4: Lesson = {
  id: 'm4-les-4-hoe-laat',
  moduleId: 'het-werk',
  title: 'Les 4 — Hoe laat is het?',
  subtitle: 'La hora y los horarios',
  order: 4,
  learningObjective: 'Leer el reloj y hablar de tus horarios en el trabajo',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Hoe laat is het?',
      intro: 'La hora en neerlandés tiene una trampa que hace tropezar a todos los hispanohablantes. Si entiendes solo una cosa de esta lección, que sea la del "half".',
      objectives: [
        'Repasar los números y decir qué hora es',
        'Decir a qué hora pasa algo y en qué parte del día',
        'Hablar de tu horario: de cuándo a cuándo trabajas',
      ],
      sections: [
        {
          heading: '⚠️ La trampa del "half"',
          body: '**"Half twee" NO es las dos y media: es la UNA y media.** El neerlandés cuenta hacia la hora siguiente, o sea "media hora PARA las dos". Si piensas en español te equivocas una hora entera, y llegas tarde a la reunión.',
          items: [
            { nl: 'half twee', es: 'la 1:30: media para las dos' },
            { nl: 'half negen', es: 'las 8:30: media para las nueve' },
          ],
        },
        {
          heading: '🕐 Las cuatro piezas del reloj',
          items: [
            { nl: 'over', es: 'y (pasada la hora): tien over zeven = 7:10' },
            { nl: 'voor', es: 'menos (antes de la hora): vijf voor acht = 7:55' },
            { nl: 'kwart', es: 'cuarto: kwart voor negen = 8:45' },
            { nl: 'half', es: 'media, hacia la hora siguiente' },
          ],
        },
        {
          heading: '🗣️ Siempre "Het is…"',
          body: 'Se empieza siempre igual, y **siempre en singular**, aunque en español digas "son las".',
          items: [
            { nl: 'Het is drie uur', es: 'Son las tres' },
            { nl: 'Het is elf uur', es: 'Son las once' },
            { nl: 'Het is vijf voor half twee', es: 'Es la 1:25' },
            { nl: 'Het is tien over half negen', es: 'Son las 8:40' },
          ],
        },
        {
          heading: '📅 A qué hora, y de cuándo a cuándo',
          items: [
            { nl: 'Om drie uur', es: 'A las tres: para la hora concreta se usa "om"' },
            { nl: 'Ik werk van negen tot vijf', es: 'Trabajo de nueve a cinco' },
            { nl: 'We spreken rond vier uur af', es: 'Quedamos sobre las cuatro' },
            { nl: 'Ik werk acht uur ongeveer', es: 'Trabajo unas ocho horas' },
          ],
        },
        {
          heading: '🌅 Las partes del día',
          body: 'Se escriben con ese apóstrofo delante, que despista pero es lo normal.',
          items: [
            { nl: "'s morgens", es: 'por la mañana' },
            { nl: "'s middags", es: 'por la tarde (mediodía)' },
            { nl: "'s avonds", es: 'por la noche' },
          ],
        },
      ],
      tip: 'Truco para el "half": cuando oigas **half X**, resta una hora y pon 30 minutos. Half twee → una y media. Half negen → ocho y media. Con diez veces que lo hagas, te sale solo.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l4v-uur', dutch: 'het uur', spanish: 'la hora', article: 'het', emoji: '🕐', color: '#1D0084', exampleNl: 'Het is drie uur.', exampleEs: 'Son las tres.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-half', dutch: 'half', spanish: 'y media (¡pero hacia la hora siguiente!)', article: null, emoji: '🕜', color: '#025dc7', exampleNl: 'Het is half twee.', exampleEs: 'Es la una y media.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-kwart', dutch: 'het kwart', spanish: 'el cuarto', article: 'het', emoji: '🕘', color: '#4da3ff', exampleNl: 'Het is kwart voor negen.', exampleEs: 'Son las nueve menos cuarto.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-over', dutch: 'over', spanish: 'pasadas, y (después de la hora)', article: null, emoji: '➕', color: '#1D0084', exampleNl: 'Het is tien over zeven.', exampleEs: 'Son las siete y diez.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-voor', dutch: 'voor', spanish: 'menos (antes de la hora)', article: null, emoji: '➖', color: '#025dc7', exampleNl: 'Het is vijf voor acht.', exampleEs: 'Son las ocho menos cinco.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-vergadering', dutch: 'de vergadering', spanish: 'la reunión', article: 'de', emoji: '📋', color: '#4da3ff', exampleNl: 'De vergadering is om tien uur.', exampleEs: 'La reunión es a las diez.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l4v-afspreken4', dutch: 'afspreken', spanish: 'quedar', article: null, emoji: '🤝', color: '#1D0084', exampleNl: 'Hoe laat spreken we af?', exampleEs: '¿A qué hora quedamos?', category: 'werk', difficulty: 'A1' },
        { id: 'm4l4v-bijna', dutch: 'bijna', spanish: 'casi', article: null, emoji: '⏳', color: '#025dc7', exampleNl: 'Het is bijna twaalf uur.', exampleEs: 'Son casi las doce.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-rond', dutch: 'rond', spanish: 'alrededor de', article: null, emoji: '🔄', color: '#4da3ff', exampleNl: 'We spreken rond vier uur af.', exampleEs: 'Quedamos sobre las cuatro.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-ongeveer', dutch: 'ongeveer', spanish: 'aproximadamente', article: null, emoji: '≈', color: '#1D0084', exampleNl: 'Ik werk acht uur ongeveer.', exampleEs: 'Trabajo unas ocho horas.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-morgens', dutch: "'s morgens", spanish: 'por la mañana', article: null, emoji: '🌅', color: '#025dc7', exampleNl: "Ik sport 's morgens.", exampleEs: 'Hago deporte por la mañana.', category: 'dagdeel', difficulty: 'A1' },
        { id: 'm4l4v-middags', dutch: "'s middags", spanish: 'por la tarde (mediodía)', article: null, emoji: '🌤️', color: '#4da3ff', exampleNl: "Ik doe 's middags de boodschappen.", exampleEs: 'Hago la compra por la tarde.', category: 'dagdeel', difficulty: 'A1' },
        { id: 'm4l4v-avonds', dutch: "'s avonds", spanish: 'por la noche', article: null, emoji: '🌙', color: '#1D0084', exampleNl: "We gaan om acht uur 's avonds naar huis.", exampleEs: 'Nos vamos a casa a las ocho de la noche.', category: 'dagdeel', difficulty: 'A1' },
        { id: 'm4l4v-duren', dutch: 'duren', spanish: 'durar', article: null, emoji: '⏱️', color: '#025dc7', exampleNl: 'De film duurt anderhalf uur.', exampleEs: 'La película dura hora y media.', category: 'klok', difficulty: 'A1' },
        { id: 'm4l4v-sporten', dutch: 'sporten', spanish: 'hacer deporte', article: null, emoji: '🏃', color: '#4da3ff', exampleNl: 'Wanneer ga je sporten?', exampleEs: '¿Cuándo haces deporte?', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm4l4v-boodschappen', dutch: 'de boodschappen', spanish: 'la compra', article: 'de', emoji: '🛒', color: '#1D0084', exampleNl: 'Ik doe de boodschappen.', exampleEs: 'Hago la compra.', category: 'dagelijks', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l4f-1', dutch: 'Hoe laat is het?', spanish: '¿Qué hora es?' },
        { id: 'm4l4f-2', dutch: 'Het is drie uur.', spanish: 'Son las tres.' },
        { id: 'm4l4f-3', dutch: 'Het is half twee.', spanish: 'Es la una y media.' },
        { id: 'm4l4f-4', dutch: 'Het is kwart voor negen.', spanish: 'Son las nueve menos cuarto.' },
        { id: 'm4l4f-5', dutch: 'Het is tien over zeven.', spanish: 'Son las siete y diez.' },
        { id: 'm4l4f-6', dutch: 'Het is bijna twaalf uur.', spanish: 'Son casi las doce.' },
        { id: 'm4l4f-7', dutch: 'Hoe laat is de vergadering?', spanish: '¿A qué hora es la reunión?' },
        { id: 'm4l4f-8', dutch: 'Om drie uur.', spanish: 'A las tres.' },
        { id: 'm4l4f-9', dutch: 'Hoe laat spreken we af?', spanish: '¿A qué hora quedamos?' },
        { id: 'm4l4f-10', dutch: 'We spreken rond vier uur af.', spanish: 'Quedamos sobre las cuatro.' },
        { id: 'm4l4f-11', dutch: 'Van hoe laat tot hoe laat werk je?', spanish: '¿De qué hora a qué hora trabajas?' },
        { id: 'm4l4f-12', dutch: 'Ik werk van negen tot vijf.', spanish: 'Trabajo de nueve a cinco.' },
        { id: 'm4l4f-13', dutch: 'Hoe lang werk je?', spanish: '¿Cuánto tiempo trabajas?' },
        { id: 'm4l4f-14', dutch: "Ik sport 's morgens.", spanish: 'Hago deporte por la mañana.' },
        { id: 'm4l4f-15', dutch: 'Ik ben rond zes uur thuis.', spanish: 'Estoy en casa sobre las seis.' },
      ],
    },
    {
      type: 'lezen',
      title: 'De werkdag van Ahmed',
      textNl: `Van half zeven tot kwart over vier

Ahmed werkt in een magazijn in Tilburg. Hij begint elke ochtend om half zeven. Hij staat om vijf uur op, want zijn bus vertrekt om tien over zes.

's Morgens laadt hij de vrachtwagens. Om twaalf uur is er pauze. De pauze duurt drie kwartier, van twaalf tot kwart voor een.

's Middags werkt hij op kantoor. Op woensdag is er een vergadering van twee tot drie uur. De vergadering duurt dus precies een uur.

Ahmed werkt van maandag tot vrijdag, acht uur per dag. Om kwart over vier is hij klaar en om vijf uur is hij thuis.

Op vrijdagavond spreekt hij af met zijn collega's. Ze eten rond zeven uur samen in de stad.`,
      textEs: `De seis y media a cuatro y cuarto

Ahmed trabaja en un almacén de Tilburg. Empieza cada mañana a las seis y media. Se levanta a las cinco, porque su autobús sale a las seis y diez.

Por la mañana carga los camiones. A las doce hay pausa. La pausa dura tres cuartos de hora, de doce a menos cuarto.

Por la tarde trabaja en la oficina. Los miércoles hay una reunión de dos a tres. La reunión dura entonces exactamente una hora.

Ahmed trabaja de lunes a viernes, ocho horas al día. A las cuatro y cuarto termina y a las cinco está en casa.

Los viernes por la tarde queda con sus compañeros. Cenan sobre las siete juntos en el centro.`,
      exercises: [
        { id: 'm4l4lz-1', type: 'multiple_choice', prompt: '¿A qué hora empieza a trabajar Ahmed?', options: ['A las 6:30', 'A las 7:30', 'A las 6:00', 'A las 5:00'], correctAnswer: 'A las 6:30', explanation: '"om half zeven" = a las seis y media. Half zeven NO son las siete y media: en neerlandés half apunta a la hora que viene.' },
        { id: 'm4l4lz-2', type: 'multiple_choice', prompt: '¿A qué hora sale su autobús?', options: ['A las 6:10', 'A las 6:50', 'A las 5:10', 'A las 7:10'], correctAnswer: 'A las 6:10', explanation: '"om tien over zes" = diez pasadas las seis.' },
        { id: 'm4l4lz-3', type: 'multiple_choice', prompt: '¿Cuánto dura la pausa?', options: ['45 minutos', '30 minutos', '15 minutos', '1 hora'], correctAnswer: '45 minutos', explanation: '"drie kwartier" = tres cuartos de hora, de twaalf tot kwart voor een.' },
        { id: 'm4l4lz-4', type: 'multiple_choice', prompt: '¿Qué día hay reunión?', options: ['El miércoles', 'El lunes', 'El viernes', 'El martes'], correctAnswer: 'El miércoles', explanation: '"Op woensdag is er een vergadering".' },
        { id: 'm4l4lz-5', type: 'multiple_choice', prompt: '¿A qué hora termina de trabajar?', options: ['A las 16:15', 'A las 15:45', 'A las 17:00', 'A las 16:45'], correctAnswer: 'A las 16:15', explanation: '"Om kwart over vier is hij klaar" = a las cuatro y cuarto.' },
        { id: 'm4l4lz-6', type: 'true_false', prompt: 'Ahmed trabaja también los sábados.', correctAnswer: 'falso', explanation: '"Ahmed werkt van maandag tot vrijdag".' },
        { id: 'm4l4lz-7', type: 'fill_blank', prompt: 'De vergadering is ___ twee ___ drie uur. (de dos a tres)', correctAnswer: 'van tot', hint: 'de … a …', explanation: 'Van ... tot ... = de ... a ...' },
        { id: 'm4l4lz-8', type: 'multiple_choice', prompt: '¿Qué significa "kwart voor een"?', options: ['Las 12:45', 'Las 13:15', 'Las 12:15', 'Las 11:45'], correctAnswer: 'Las 12:45', explanation: 'Kwart voor een = un cuarto antes de la una.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d4',
        title: 'Gesprek – Hoe laat spreken we af?',
        context: 'Sanne en Ahmed willen na het werk samen eten. Let goed op alle tijden die ze noemen.',
        lines: [
          { id: 'm4d4-1',  speaker: 'Sanne', dutch: 'Hoi Ahmed, hoe laat ben jij vandaag klaar?', spanish: 'Hola Ahmed, ¿a qué hora terminas hoy?' },
          { id: 'm4d4-2',  speaker: 'Ahmed', dutch: 'Om kwart over vier. En jij?', spanish: 'A las cuatro y cuarto. ¿Y tú?' },
          { id: 'm4d4-3',  speaker: 'Sanne', dutch: 'Ik werk tot vijf uur. Zullen we daarna samen eten?', spanish: 'Yo trabajo hasta las cinco. ¿Cenamos juntos después?' },
          { id: 'm4d4-4',  speaker: 'Ahmed', dutch: 'Leuk! Hoe laat spreken we af?', spanish: '¡Genial! ¿A qué hora quedamos?' },
          { id: 'm4d4-5',  speaker: 'Sanne', dutch: 'Rond half zeven? Dan ben ik eerst nog even thuis.', spanish: '¿Sobre las seis y media? Así paso primero un momento por casa.' },
          { id: 'm4d4-6',  speaker: 'Ahmed', dutch: 'Half zeven is prima. Waar spreken we af?', spanish: 'Las seis y media me va bien. ¿Dónde quedamos?' },
          { id: 'm4d4-7',  speaker: 'Sanne', dutch: 'In het restaurant bij de brug.', spanish: 'En el restaurante que hay al lado del puente.' },
          { id: 'm4d4-8',  speaker: 'Ahmed', dutch: 'Hoe lang doe jij erover met de fiets?', spanish: '¿Cuánto tardas en bici?' },
          { id: 'm4d4-9',  speaker: 'Sanne', dutch: 'Ongeveer twintig minuten.', spanish: 'Unos veinte minutos.' },
          { id: 'm4d4-10', speaker: 'Ahmed', dutch: 'Oké. Dan zie ik je om half zeven.', spanish: 'Vale. Entonces nos vemos a las seis y media.' },
          { id: 'm4d4-11', speaker: 'Sanne', dutch: 'Tot straks!', spanish: '¡Hasta luego!' },
        ],
      },
      exercises: [
        { id: 'm4d4q-1', type: 'multiple_choice', prompt: '¿A qué hora termina Ahmed?', options: ['A las 16:15', 'A las 17:00', 'A las 16:45', 'A las 18:30'], correctAnswer: 'A las 16:15', explanation: '"Om kwart over vier".' },
        { id: 'm4d4q-2', type: 'multiple_choice', prompt: '¿Hasta qué hora trabaja Sanne?', options: ['Hasta las 17:00', 'Hasta las 16:15', 'Hasta las 18:00', 'Hasta las 15:30'], correctAnswer: 'Hasta las 17:00', explanation: '"Ik werk tot vijf uur".' },
        { id: 'm4d4q-3', type: 'multiple_choice', prompt: '¿A qué hora quedan?', options: ['A las 18:30', 'A las 19:30', 'A las 17:30', 'A las 18:00'], correctAnswer: 'A las 18:30', explanation: '"Rond half zeven" = sobre las seis y media, o sea 18:30.' },
        { id: 'm4d4q-4', type: 'multiple_choice', prompt: '¿Dónde quedan?', options: ['En el restaurante junto al puente', 'En casa de Sanne', 'En la oficina', 'En la estación'], correctAnswer: 'En el restaurante junto al puente', explanation: '"In het restaurant bij de brug".' },
        { id: 'm4d4q-5', type: 'multiple_choice', prompt: '¿Cuánto tarda Sanne en bici?', options: ['Unos 20 minutos', 'Una hora', 'Unos 5 minutos', 'Unos 45 minutos'], correctAnswer: 'Unos 20 minutos', explanation: '"Ongeveer twintig minuten".' },
        { id: 'm4d4q-6', type: 'fill_blank', prompt: 'Hoe ___ spreken we af? (a qué hora)', correctAnswer: 'laat', hint: 'Literalmente se pregunta «¿cómo de tarde?»', explanation: 'Literalmente "qué tan tarde". Es LA pregunta para la hora.' },
        { id: 'm4d4q-7', type: 'multiple_choice', prompt: '¿Qué significa "afspreken"?', options: ['Quedar con alguien', 'Despedirse', 'Hablar mal de alguien', 'Llegar tarde'], correctAnswer: 'Quedar con alguien', explanation: 'Es separable: "ik spreek met hem af". Lo vas a usar cada semana.' },
      ],
    },
    {
      // Spreken: decir la hora es de las cosas que más se dicen en voz alta,
      // así que aquí la consigna va también en neerlandés y con audio.
      type: 'spreken',
      title: 'Hoe laat?',
      intro: 'Primero escuchas una hora y tocas el reloj que la marca. Después, situaciones para decirla tú. Ojo con el "half": es la trampa de esta lección, y en los relojes se ve de golpe.',
      exercises: [
        // ── Escuchar y tocar el reloj ──
        //
        // El emoji de reloj solo existe en punto y en media, y resulta que eso
        // es EXACTAMENTE lo que esta lección necesita: la trampa del "half".
        // Quien piensa en español oye "half twee" y toca las 2:30; al ver que
        // la respuesta buena era la 1:30 entiende la regla de una vez, y sin
        // que nadie se la explique otra vez.
        //
        // Por eso en las rondas del "half" las opciones falsas SIEMPRE incluyen
        // la hora siguiente en media: es el error que se quiere provocar.
        //
        // No se usa la 1:00 en ninguna ronda a propósito: escrita suelta,
        // "een uur" se lee igual que "una hora", y aquí se está preguntando la
        // hora, no cuánto dura algo.
        { id: 'm4l4sp-r1', type: 'listen_choose_image', prompt: 'half twee (la 1:30)', promptNl: 'half twee', options: ['half twee', 'half drie', 'twee uur', 'drie uur'], optionImages: ['🕜', '🕝', '🕑', '🕒'], correctAnswer: 'half twee', explanation: 'Si has tocado las 2:30, acabas de cometer el error de esta lección. "Half twee" es media hora PARA las dos, o sea la 1:30.' },
        { id: 'm4l4sp-r2', type: 'listen_choose_image', prompt: 'half negen (las 8:30)', promptNl: 'half negen', options: ['half negen', 'half tien', 'acht uur', 'negen uur'], optionImages: ['🕣', '🕤', '🕗', '🕘'], correctAnswer: 'half negen', explanation: 'Half negen = las 8:30. La hora que dices es siempre la que viene DESPUÉS.' },
        { id: 'm4l4sp-r3', type: 'listen_choose_image', prompt: 'drie uur (las 3:00)', promptNl: 'drie uur', options: ['drie uur', 'half vier', 'vier uur', 'twee uur'], optionImages: ['🕒', '🕞', '🕓', '🕑'], correctAnswer: 'drie uur' },
        { id: 'm4l4sp-r4', type: 'listen_choose_image', prompt: 'half zes (las 5:30)', promptNl: 'half zes', options: ['half zes', 'half zeven', 'vijf uur', 'zes uur'], optionImages: ['🕠', '🕡', '🕔', '🕕'], correctAnswer: 'half zes' },
        { id: 'm4l4sp-r5', type: 'listen_choose_image', prompt: 'zeven uur (las 7:00)', promptNl: 'zeven uur', options: ['zeven uur', 'half acht', 'acht uur', 'zes uur'], optionImages: ['🕖', '🕢', '🕗', '🕕'], correctAnswer: 'zeven uur' },
        { id: 'm4l4sp-r6', type: 'listen_choose_image', prompt: 'half elf (las 10:30)', promptNl: 'half elf', options: ['half elf', 'half twaalf', 'tien uur', 'elf uur'], optionImages: ['🕥', '🕦', '🕙', '🕚'], correctAnswer: 'half elf' },
        { id: 'm4l4sp-r7', type: 'listen_choose_image', prompt: 'half vier (las 3:30)', promptNl: 'half vier', options: ['half vier', 'half vijf', 'drie uur', 'vier uur'], optionImages: ['🕞', '🕟', '🕒', '🕓'], correctAnswer: 'half vier' },
        { id: 'm4l4sp-r8', type: 'listen_choose_image', prompt: 'half een (las 12:30)', promptNl: 'half een', options: ['half een', 'half twee', 'twaalf uur', 'elf uur'], optionImages: ['🕧', '🕜', '🕛', '🕚'], correctAnswer: 'half een', explanation: 'La más rara de todas: "half een" son las 12:30, media hora para la una. Es la hora de comer aquí, así que la vas a oír mucho.' },
        // ── Y ahora, decirla tú ──
        { id: 'm4l4sp-1', type: 'spreken_choose', promptNl: 'Hoe laat is het?', prompt: 'Te preguntan la hora y son las 13:30.', options: ['Het is half twee.', 'Het is half een.', 'Het is twee uur.'], correctAnswer: 'Het is half twee.', explanation: 'Las 13:30 son media hora PARA las dos: half twee. "Half een" serían las 12:30.' },
        { id: 'm4l4sp-2', type: 'spreken_choose', promptNl: 'Hoe laat is het?', prompt: 'Son las 19:55.', options: ['Het is vijf voor acht.', 'Het is vijf over acht.', 'Het is vijf voor half acht.'], correctAnswer: 'Het is vijf voor acht.', explanation: 'Faltan cinco para las ocho: vijf voor acht. "Over" sería después.' },
        { id: 'm4l4sp-3', type: 'spreken_choose', promptNl: 'Hoe laat is de vergadering?', prompt: 'La reunión es a las tres.', options: ['Om drie uur.', 'Op drie uur.', 'In drie uur.'], correctAnswer: 'Om drie uur.', explanation: 'Para la hora concreta siempre "om".' },
        { id: 'm4l4sp-4', type: 'spreken_choose', promptNl: 'Van hoe laat tot hoe laat werk je?', prompt: 'Trabajas de nueve a cinco.', options: ['Ik werk van negen tot vijf.', 'Ik werk om negen tot vijf.', 'Ik werk van negen naar vijf.'], correctAnswer: 'Ik werk van negen tot vijf.', explanation: 'El par es van … tot …, como "de … a …".' },
        { id: 'm4l4sp-5', type: 'spreken_choose', promptNl: 'Wanneer doe je de boodschappen?', prompt: 'Haces la compra por la tarde.', options: ["Ik doe 's middags de boodschappen.", "Ik doe 's morgens de boodschappen.", "Ik doe 's avonds de boodschappen."], correctAnswer: "Ik doe 's middags de boodschappen.", explanation: "'s middags = por la tarde (mediodía). 's morgens = mañana, 's avonds = noche." },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l4e-1',  type: 'multiple_choice', prompt: '"Half twee" son las…', options: ['1:30', '2:30', '2:00', '1:00'], correctAnswer: '1:30', explanation: 'El neerlandés cuenta hacia la hora siguiente: media PARA las dos.' },
        { id: 'm4l4e-2',  type: 'multiple_choice', prompt: 'Entonces, ¿cómo se dicen las 8:30?', options: ['half negen', 'half acht', 'acht en half', 'half over acht'], correctAnswer: 'half negen', explanation: 'Media para las nueve. Suma una a la hora española.' },
        { id: 'm4l4e-3',  type: 'multiple_choice', prompt: '¿Cómo se dicen las 7:10?', options: ['tien over zeven', 'tien voor zeven', 'tien over half zeven', 'zeven over tien'], correctAnswer: 'tien over zeven', explanation: 'Over = pasada la hora.' },
        { id: 'm4l4e-4',  type: 'multiple_choice', prompt: '¿Y las 8:45?', options: ['kwart voor negen', 'kwart over acht', 'kwart voor acht', 'half negen'], correctAnswer: 'kwart voor negen', explanation: 'Un cuarto para las nueve.' },
        { id: 'm4l4e-5',  type: 'multiple_choice', prompt: '¿Cómo se dicen las 13:25?', options: ['vijf voor half twee', 'vijf over half twee', 'vijf voor twee', 'half twee over vijf'], correctAnswer: 'vijf voor half twee', explanation: 'Cinco antes de la media: vijf voor half twee.' },
        { id: 'm4l4e-6',  type: 'multiple_choice', prompt: '¿Y las 20:40?', options: ['tien over half negen', 'tien voor negen', 'tien voor half negen', 'half negen over tien'], correctAnswer: 'tien over half negen', explanation: 'Diez pasada la media: tien over half negen.' },
        { id: 'm4l4e-7',  type: 'true_false', prompt: 'Para decir la hora se empieza con "Het is…", siempre en singular.', correctAnswer: 'verdadero', explanation: 'Aunque en español digas "son las tres", en neerlandés es "Het is drie uur".' },
        { id: 'm4l4e-8',  type: 'fill_blank', prompt: 'De vergadering is ___ tien uur. (a las diez)', correctAnswer: 'om', hint: 'la preposición de la hora concreta' },
        { id: 'm4l4e-9',  type: 'fill_blank', prompt: 'Ik werk ___ negen tot vijf.', correctAnswer: 'van', hint: 'van … tot …' },
        { id: 'm4l4e-10', type: 'multiple_choice', prompt: '"We spreken rond vier uur af" significa…', options: ['Quedamos sobre las cuatro', 'Quedamos a las cuatro en punto', 'Quedamos antes de las cuatro', 'Quedamos durante cuatro horas'], correctAnswer: 'Quedamos sobre las cuatro', explanation: 'Rond = alrededor de, aproximadamente.' },
        { id: 'm4l4e-11', type: 'multiple_choice', prompt: '¿Qué significa "De film duurt anderhalf uur"?', options: ['Dura hora y media', 'Empieza a la una y media', 'Dura una hora', 'Termina a las dos'], correctAnswer: 'Dura hora y media', explanation: 'Duren = durar. Anderhalf = uno y medio.' },
        { id: 'm4l4e-12', type: 'multiple_choice', prompt: '"Het is bijna twaalf uur" quiere decir…', options: ['Son casi las doce', 'Son las doce en punto', 'Son las doce y pico', 'Faltan doce minutos'], correctAnswer: 'Son casi las doce', explanation: 'Bijna = casi.' },
        { id: 'm4l4e-13', type: 'multiple_choice', prompt: '¿Cuál es "por la noche"?', options: ["'s avonds", "'s morgens", "'s middags", 'overdag'], correctAnswer: "'s avonds", explanation: "'s morgens (mañana) · 's middags (tarde) · 's avonds (noche)." },
        { id: 'm4l4e-14', type: 'multiple_choice', prompt: '¿Cómo se dice 25?', options: ['vijfentwintig', 'twintigenvijf', 'vijftwintig', 'twintigvijf'], correctAnswer: 'vijfentwintig', explanation: 'Primero la unidad: vijf-en-twintig. Al revés que en español.' },
        { id: 'm4l4e-15', type: 'multiple_choice', prompt: '¿Y 42?', options: ['tweeënveertig', 'veertigtwee', 'vierentwintig', 'tweeveertig'], correctAnswer: 'tweeënveertig', explanation: 'twee-en-veertig, con diéresis en la e.' },
        { id: 'm4l4e-16', type: 'order_sentence', prompt: 'Ordena: "¿A qué hora quedamos?"', options: ['Hoe', 'laat', 'spreken', 'we', 'af?'], correctAnswer: 'Hoe laat spreken we af?' },
        { id: 'm4l4e-17', type: 'order_sentence', prompt: 'Ordena: "Estoy en casa sobre las seis."', options: ['Ik', 'ben', 'rond', 'zes', 'uur', 'thuis'], correctAnswer: 'Ik ben rond zes uur thuis' },
        { id: 'm4l4e-18', type: 'word_scramble', prompt: '¿Cómo se dice "la reunión"?', correctAnswer: 'vergadering', hint: 'lo que tienes en el trabajo a las diez' },
      ],
    },
    { type: 'review' },
  ],
};

const m4_les5: Lesson = {
  id: 'm4-les-5-modale-werkwoorden',
  moduleId: 'het-werk',
  title: 'Les 5 — Modale werkwoorden',
  subtitle: 'Los verbos modales: poder, querer, tener que',
  order: 5,
  learningObjective: 'Usar zullen, willen, kunnen, mogen y moeten para hablar del día a día',
  estimatedMinutes: 35,
  blocks: [
    {
      type: 'summary',
      title: 'Modale werkwoorden',
      intro: 'Cinco verbos que cambian el sentido de todo lo que dices: si algo lo puedes, lo quieres, lo tienes que hacer o te dejan hacerlo. Son los que más se usan en una conversación normal.',
      objectives: [
        'Conocer los cinco verbos modales y conjugarlos',
        'Colocar bien el segundo verbo (al final, en infinitivo)',
        'Elegir el modal según tu intención: permiso, deseo, obligación, futuro',
      ],
      sections: [
        {
          heading: '🔑 Qué son y cómo se colocan',
          body: 'Un verbo modal es un **verbo auxiliar**: acompaña a otro verbo y le cambia el matiz (habilidad, permiso, obligación, futuro, sugerencia). El modal se conjuga y **el otro verbo se va al FINAL de la frase, en infinitivo**.',
          items: [
            { nl: 'Ik moet vandaag werken.', es: 'Hoy tengo que trabajar. (moet conjugado · werken al final)' },
            { nl: 'Wij kunnen in de tuin werken.', es: 'Podemos trabajar en el jardín.' },
            { nl: 'Mag ik iets vragen?', es: '¿Puedo preguntar algo?' },
          ],
        },
        {
          heading: '📋 La conjugación (la regla corta)',
          body: '**Singular (ik, je, hij/zij) → forma corta. Plural (wij, jullie, ze) → el infinitivo tal cual.** Con eso ya tienes casi todo.',
          items: [
            { nl: 'zullen', es: 'ik zal · je zal/zult · hij zal · wij/jullie/ze zullen' },
            { nl: 'willen', es: 'ik wil · je wil/wilt · hij wil · wij/jullie/ze willen' },
            { nl: 'kunnen', es: 'ik kan · je kan/kunt · hij kan · wij/jullie/ze kunnen' },
            { nl: 'mogen', es: 'ik mag · je mag · hij mag · wij/jullie/ze mogen' },
            { nl: 'moeten', es: 'ik moet · je moet · hij moet · wij/jullie/ze moeten' },
          ],
        },
        {
          heading: '🔮 Zullen · futuro, propuesta, promesa',
          body: 'Es el que suena raro al principio porque en español lo dirías de tres maneras distintas.',
          items: [
            { nl: 'Zal ik de boodschappen doen vandaag?', es: '¿Quieres que haga yo la compra hoy? (propuesta)' },
            { nl: 'Zullen we wat gaan drinken?', es: '¿Vamos a tomar algo? (invitación)' },
            { nl: 'Zij zal het raam repareren.', es: 'Ella reparará la ventana. (futuro)' },
          ],
        },
        {
          heading: '💪 Kunnen vs mogen · dos "poder" distintos',
          body: '**Kunnen** = ser capaz, saber hacer algo, ser posible. **Mogen** = tener permiso. En español los dos son "poder", y por eso se confunden.',
          items: [
            { nl: 'Kan jij autorijden?', es: '¿Sabes conducir? (capacidad → kunnen)' },
            { nl: 'Ik kan de lamp ophangen.', es: 'Puedo colgar la lámpara.' },
            { nl: 'Mag ik iets vragen?', es: '¿Puedo preguntar algo? (permiso → mogen)' },
            { nl: 'Je mag niet roken in de tram.', es: 'No se puede fumar en el tranvía. (prohibido)' },
          ],
        },
        {
          heading: '🎯 Willen vs moeten · deseo u obligación',
          items: [
            { nl: 'Ik wil morgen naar de kapper gaan.', es: 'Mañana quiero ir al peluquero.' },
            { nl: 'Wil jij een elektrische auto kopen?', es: '¿Quieres comprar un coche eléctrico?' },
            { nl: 'Wij moeten vandaag werken.', es: 'Tenemos que trabajar hoy.' },
            { nl: 'Hij moet de vuilnis buitenzetten.', es: 'Tiene que sacar la basura.' },
          ],
        },
        {
          heading: '🔁 La misma frase, cinco sentidos',
          body: 'Cambias solo el modal y cambia todo. Fíjate en que el resto de la frase no se mueve.',
          items: [
            { nl: 'Ik zal naar de sportschool gaan.', es: 'Iré al gimnasio. (futuro)' },
            { nl: 'Ik kan vandaag naar de sportschool gaan.', es: 'Hoy puedo ir al gimnasio. (me es posible)' },
            { nl: 'Mag ik naar de sportschool gaan?', es: '¿Puedo ir al gimnasio? (permiso)' },
            { nl: 'Ik wil naar de sportschool gaan.', es: 'Quiero ir al gimnasio. (deseo)' },
            { nl: 'Ik moet vandaag naar de sportschool gaan.', es: 'Hoy tengo que ir al gimnasio. (obligación)' },
          ],
        },
      ],
      tip: 'Si dudas entre **kunnen** y **mogen**, pregúntate: ¿es que soy capaz, o es que me dejan? Capaz → kunnen. Me dejan → mogen.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l5v-zullen', dutch: 'zullen', spanish: 'ir a (futuro), ¿te parece si…?', article: null, emoji: '🔮', color: '#1D0084', exampleNl: 'Zullen we wat gaan drinken?', exampleEs: '¿Vamos a tomar algo?', category: 'modaal', difficulty: 'A1' },
        { id: 'm4l5v-willen', dutch: 'willen', spanish: 'querer', article: null, emoji: '🎯', color: '#025dc7', exampleNl: 'Ik wil morgen naar de kapper gaan.', exampleEs: 'Mañana quiero ir al peluquero.', category: 'modaal', difficulty: 'A1' },
        { id: 'm4l5v-kunnen', dutch: 'kunnen', spanish: 'poder, saber hacer algo', article: null, emoji: '💪', color: '#4da3ff', exampleNl: 'Wij kunnen goed fietsen.', exampleEs: 'Sabemos montar bien en bici.', category: 'modaal', difficulty: 'A1' },
        { id: 'm4l5v-mogen', dutch: 'mogen', spanish: 'poder (tener permiso)', article: null, emoji: '🙋', color: '#1D0084', exampleNl: 'Mogen wij binnenkomen?', exampleEs: '¿Podemos entrar?', category: 'modaal', difficulty: 'A1' },
        { id: 'm4l5v-moeten', dutch: 'moeten', spanish: 'tener que, deber', article: null, emoji: '❗', color: '#025dc7', exampleNl: 'Wij moeten vandaag werken.', exampleEs: 'Tenemos que trabajar hoy.', category: 'modaal', difficulty: 'A1' },
        { id: 'm4l5v-pauze', dutch: 'pauze nemen', spanish: 'tomar la pausa', article: null, emoji: '☕', color: '#4da3ff', exampleNl: 'Wij mogen iedere dag pauze nemen.', exampleEs: 'Podemos tomar la pausa todos los días.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l5v-lenen', dutch: 'lenen', spanish: 'pedir prestado, prestar', article: null, emoji: '🤲', color: '#1D0084', exampleNl: 'Waarvoor wil jij mijn auto lenen?', exampleEs: '¿Para qué quieres que te preste mi coche?', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l5v-rekenen', dutch: 'rekenen', spanish: 'calcular', article: null, emoji: '🧮', color: '#025dc7', exampleNl: 'Jij kunt goed rekenen.', exampleEs: 'Se te da bien calcular.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l5v-afwas', dutch: 'de afwas doen', spanish: 'fregar los platos', article: 'de', emoji: '🍽️', color: '#4da3ff', exampleNl: 'Ik zal vandaag de afwas doen.', exampleEs: 'Hoy fregaré los platos.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l5v-bezoek', dutch: 'op bezoek komen', spanish: 'venir de visita', article: null, emoji: '🚪', color: '#1D0084', exampleNl: 'Mijn broer en zus zullen op bezoek komen.', exampleEs: 'Mi hermano y mi hermana vendrán de visita.', category: 'familie', difficulty: 'A1' },
        { id: 'm4l5v-opruimen', dutch: 'opruimen', spanish: 'ordenar, recoger', article: null, emoji: '🧹', color: '#025dc7', exampleNl: 'Jullie moeten je kamer opruimen.', exampleEs: 'Tenéis que ordenar vuestra habitación.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l5v-roken', dutch: 'roken', spanish: 'fumar', article: null, emoji: '🚭', color: '#4da3ff', exampleNl: 'Je mag niet roken in de tram.', exampleEs: 'No se puede fumar en el tranvía.', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l5v-tram', dutch: 'de tram', spanish: 'el tranvía', article: 'de', emoji: '🚋', color: '#1D0084', exampleNl: 'Ik ga met de tram naar mijn werk.', exampleEs: 'Voy al trabajo en tranvía.', category: 'vervoer', difficulty: 'A1' },
        { id: 'm4l5v-tuin', dutch: 'de tuin', spanish: 'el jardín', article: 'de', emoji: '🌷', color: '#025dc7', exampleNl: 'Wij kunnen in de tuin werken.', exampleEs: 'Podemos trabajar en el jardín.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l5v-repareren', dutch: 'repareren', spanish: 'reparar, arreglar', article: null, emoji: '🔧', color: '#4da3ff', exampleNl: 'Ik kan veel dingen repareren.', exampleEs: 'Puedo reparar muchas cosas.', category: 'werk', difficulty: 'A1' },
        { id: 'm4l5v-raam', dutch: 'het raam', spanish: 'la ventana', article: 'het', emoji: '🪟', color: '#1D0084', exampleNl: 'Zij zal het raam repareren.', exampleEs: 'Ella reparará la ventana.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l5v-sportschool', dutch: 'de sportschool', spanish: 'el gimnasio', article: 'de', emoji: '🏋️', color: '#025dc7', exampleNl: 'Wij willen naar de sportschool gaan.', exampleEs: 'Queremos ir al gimnasio.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm4l5v-kapper', dutch: 'de kapper', spanish: 'el peluquero', article: 'de', emoji: '💇', color: '#4da3ff', exampleNl: 'Ik wil morgen naar de kapper gaan.', exampleEs: 'Mañana quiero ir al peluquero.', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l5v-vuilnis', dutch: 'de vuilnis', spanish: 'la basura', article: 'de', emoji: '🗑️', color: '#1D0084', exampleNl: 'Hij moet de vuilnis buitenzetten.', exampleEs: 'Tiene que sacar la basura.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l5v-binnenkomen', dutch: 'binnenkomen', spanish: 'entrar, pasar', article: null, emoji: '🚶', color: '#025dc7', exampleNl: 'Mogen wij binnenkomen?', exampleEs: '¿Podemos entrar?', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l5v-afspreken5', dutch: 'met elkaar afspreken', spanish: 'quedar (entre nosotros)', article: null, emoji: '📅', color: '#4da3ff', exampleNl: 'Wij zullen met elkaar afspreken.', exampleEs: 'Vamos a quedar.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm4l5v-autorijden', dutch: 'autorijden', spanish: 'conducir', article: null, emoji: '🚗', color: '#1D0084', exampleNl: 'Kan jij autorijden?', exampleEs: '¿Sabes conducir?', category: 'vervoer', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l5f-1',  dutch: 'Ik kan veel dingen repareren.', spanish: 'Puedo reparar muchas cosas.' },
        { id: 'm4l5f-2',  dutch: 'Wij kunnen goed fietsen.', spanish: 'Sabemos montar bien en bicicleta.' },
        { id: 'm4l5f-3',  dutch: 'Ik zal de boodschappen doen.', spanish: 'Haré la compra.' },
        { id: 'm4l5f-4',  dutch: 'Wij zullen met elkaar afspreken.', spanish: 'Vamos a quedar.' },
        { id: 'm4l5f-5',  dutch: 'Je mag niet roken in de tram.', spanish: 'No puedes fumar en el tranvía.' },
        { id: 'm4l5f-6',  dutch: 'Mogen wij binnenkomen?', spanish: '¿Podemos entrar?' },
        { id: 'm4l5f-7',  dutch: 'Wil jij wat drinken?', spanish: '¿Quieres tomar algo?' },
        { id: 'm4l5f-8',  dutch: 'Wij willen naar de sportschool gaan.', spanish: 'Queremos ir al gimnasio.' },
        { id: 'm4l5f-9',  dutch: 'Moet jij vandaag niet werken?', spanish: '¿No tienes que trabajar hoy?' },
        { id: 'm4l5f-10', dutch: 'Jullie moeten om twaalf uur thuis zijn.', spanish: 'Debéis estar en casa a las doce.' },
        { id: 'm4l5f-11', dutch: 'Zal ik de boodschappen doen vandaag?', spanish: '¿Quieres que haga yo la compra hoy?' },
        { id: 'm4l5f-12', dutch: 'Zullen we wat gaan drinken?', spanish: '¿Vamos a tomar algo?' },
        { id: 'm4l5f-13', dutch: 'Mag ik iets vragen?', spanish: '¿Puedo preguntar algo?' },
        { id: 'm4l5f-14', dutch: 'Kan jij autorijden?', spanish: '¿Sabes conducir?' },
        { id: 'm4l5f-15', dutch: 'Zullen we weer gaan werken?', spanish: '¿Volvemos a trabajar?' },
      ],
    },
    {
      type: 'lezen',
      title: 'Wat mag wel en wat moet?',
      textNl: `De regels van het bedrijf

Bij een schoonmaakbedrijf in Breda krijgen nieuwe werknemers op de eerste dag een blad met de regels. Het blad heeft maar één kant, want de regels zijn kort.

Je moet om acht uur beginnen. Ben je ziek? Dan moet je voor half acht bellen. Zonder je pasje mag je niet naar binnen.

Je mag twee keer per dag pauze nemen: een kwartier om tien uur en een half uur om half een. In de kantine mag je eten, in de bus niet.

Kun je niet autorijden? Dan werk je in de stad. Wil je in een dorp werken? Dan heb je een rijbewijs nodig.

Op vrijdag vraagt de baas altijd hetzelfde: zullen we volgende week weer zo doorgaan? Meestal zegt iedereen ja.`,
      textEs: `Las normas de la empresa

En una empresa de limpieza de Breda, a los empleados nuevos les dan el primer día una hoja con las normas. La hoja tiene solo una cara, porque las normas son cortas.

Tienes que empezar a las ocho. ¿Estás enfermo? Entonces tienes que llamar antes de las siete y media. Sin tu tarjeta no puedes entrar.

Puedes hacer dos pausas al día: un cuarto de hora a las diez y media hora a las doce y media. En el comedor puedes comer; en la furgoneta, no.

¿No sabes conducir? Entonces trabajas en la ciudad. ¿Quieres trabajar en un pueblo? Entonces necesitas carné.

Los viernes el jefe pregunta siempre lo mismo: ¿seguimos así la semana que viene? Casi todo el mundo dice que sí.`,
      exercises: [
        { id: 'm4l5lz-1', type: 'multiple_choice', prompt: '¿A qué hora hay que empezar?', options: ['A las ocho', 'A las siete y media', 'A las nueve', 'A las diez'], correctAnswer: 'A las ocho', explanation: '"Je moet om acht uur beginnen".' },
        { id: 'm4l5lz-2', type: 'multiple_choice', prompt: 'Si estás enfermo, ¿antes de qué hora hay que llamar?', options: ['Antes de las 7:30', 'Antes de las 8:30', 'Antes de las 8:00', 'Antes de las 9:00'], correctAnswer: 'Antes de las 7:30', explanation: '"moet je voor half acht bellen" = antes de las siete y media.' },
        { id: 'm4l5lz-3', type: 'multiple_choice', prompt: '¿Cuántas pausas hay al día?', options: ['Dos', 'Una', 'Tres', 'Ninguna'], correctAnswer: 'Dos', explanation: '"twee keer per dag pauze nemen": un kwartier y un half uur.' },
        { id: 'm4l5lz-4', type: 'true_false', prompt: 'Se puede comer dentro de la furgoneta.', correctAnswer: 'falso', explanation: '"In de kantine mag je eten, in de bus niet".' },
        { id: 'm4l5lz-5', type: 'multiple_choice', prompt: '¿Qué necesitas para trabajar en un pueblo?', options: ['Carné de conducir', 'Un pasaporte', 'Dos años de experiencia', 'Hablar inglés'], correctAnswer: 'Carné de conducir', explanation: '"Dan heb je een rijbewijs nodig".' },
        { id: 'm4l5lz-6', type: 'fill_blank', prompt: 'Zonder je pasje ___ je niet naar binnen. (permiso)', correctAnswer: 'mag', hint: 'el modal del permiso', explanation: 'Mogen = tener permiso. "Mag niet" = no está permitido.' },
        { id: 'm4l5lz-7', type: 'fill_blank', prompt: 'Ik ___ om acht uur beginnen. (obligación)', correctAnswer: 'moet', hint: 'el modal de la obligación', explanation: 'Moeten = tener que.' },
        { id: 'm4l5lz-8', type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre "kunnen" y "mogen"?', options: ['Kunnen es ser capaz, mogen es tener permiso', 'Son sinónimos', 'Kunnen es para el futuro', 'Mogen solo se usa en preguntas'], correctAnswer: 'Kunnen es ser capaz, mogen es tener permiso', explanation: '"Ik kan autorijden" = sé conducir. "Ik mag autorijden" = tengo permiso para conducir.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d5',
        title: 'Gesprek – Mag ik iets vragen?',
        context: 'Sanne vraagt haar chef of ze eerder weg mag. Let op de modale werkwoorden: mogen, moeten, kunnen, willen en zullen.',
        lines: [
          { id: 'm4d5-1',  speaker: 'Sanne', dutch: 'Mag ik iets vragen?', spanish: '¿Puedo preguntarte una cosa?' },
          { id: 'm4d5-2',  speaker: 'Chef', dutch: 'Natuurlijk, zeg het maar.', spanish: 'Claro, dime.' },
          { id: 'm4d5-3',  speaker: 'Sanne', dutch: 'Mag ik vandaag eerder naar huis? Ik moet naar de tandarts.', spanish: '¿Puedo irme hoy antes a casa? Tengo que ir al dentista.' },
          { id: 'm4d5-4',  speaker: 'Chef', dutch: 'Hoe laat is je afspraak?', spanish: '¿A qué hora es tu cita?' },
          { id: 'm4d5-5',  speaker: 'Sanne', dutch: 'Om vier uur.', spanish: 'A las cuatro.' },
          { id: 'm4d5-6',  speaker: 'Chef', dutch: 'Dan kun je om half vier weg. Kun je morgen een uur langer blijven?', spanish: 'Entonces puedes irte a las tres y media. ¿Puedes quedarte mañana una hora más?' },
          { id: 'm4d5-7',  speaker: 'Sanne', dutch: 'Ja, dat kan.', spanish: 'Sí, puedo.' },
          { id: 'm4d5-8',  speaker: 'Chef', dutch: 'Prima. Wil je de sleutels meenemen?', spanish: 'Perfecto. ¿Quieres llevarte las llaves?' },
          { id: 'm4d5-9',  speaker: 'Sanne', dutch: 'Nee, dat hoeft niet. Zal ik het aan Ahmed vragen?', spanish: 'No, no hace falta. ¿Se lo pregunto a Ahmed?' },
          { id: 'm4d5-10', speaker: 'Chef', dutch: 'Goed idee. Hij moet morgen toch al vroeg beginnen.', spanish: 'Buena idea. De todas formas mañana él tiene que empezar pronto.' },
          { id: 'm4d5-11', speaker: 'Sanne', dutch: 'Dank je wel!', spanish: '¡Muchas gracias!' },
        ],
      },
      exercises: [
        { id: 'm4d5q-1', type: 'multiple_choice', prompt: '¿Por qué quiere irse antes Sanne?', options: ['Tiene cita en el dentista', 'Está enferma', 'Llega su familia', 'Tiene otro trabajo'], correctAnswer: 'Tiene cita en el dentista', explanation: '"Ik moet naar de tandarts".' },
        { id: 'm4d5q-2', type: 'multiple_choice', prompt: '¿A qué hora puede irse?', options: ['A las 15:30', 'A las 16:00', 'A las 14:30', 'A las 17:00'], correctAnswer: 'A las 15:30', explanation: '"Dan kun je om half vier weg" = a las tres y media.' },
        { id: 'm4d5q-3', type: 'multiple_choice', prompt: '¿Qué le pide el jefe a cambio?', options: ['Quedarse una hora más mañana', 'Trabajar el sábado', 'Llamar al cliente', 'Cerrar la oficina'], correctAnswer: 'Quedarse una hora más mañana', explanation: '"Kun je morgen een uur langer blijven?"' },
        { id: 'm4d5q-4', type: 'true_false', prompt: 'Sanne se lleva las llaves.', correctAnswer: 'falso', explanation: '"Nee, dat hoeft niet" = no hace falta.' },
        { id: 'm4d5q-5', type: 'fill_blank', prompt: '___ ik iets vragen? (pedir permiso)', correctAnswer: 'Mag', hint: 'el modal del permiso, al principio de la pregunta', explanation: '"Mag ik...?" es la forma educada de pedir permiso. Se usa a diario.' },
        { id: 'm4d5q-6', type: 'multiple_choice', prompt: '¿Qué significa "Zal ik het aan Ahmed vragen?"', options: ['¿Se lo pregunto a Ahmed?', 'Ahmed me lo preguntó', 'Ahmed no lo sabe', 'Le preguntaré mañana'], correctAnswer: '¿Se lo pregunto a Ahmed?', explanation: 'Zullen en primera persona sirve para ofrecerse: "¿lo hago yo?".' },
        { id: 'm4d5q-7', type: 'multiple_choice', prompt: '¿Dónde va el segundo verbo en "Mag ik vandaag eerder naar huis gaan"?', options: ['Al final de la frase', 'Justo detrás del modal', 'Al principio', 'No se pone'], correctAnswer: 'Al final de la frase', explanation: 'Con un verbo modal, el infinitivo se va al final. Es la regla que más cuesta al principio.' },
      ],
    },
    {
      // Spreken: los modales son justo lo que se dice en voz alta para pedir
      // permiso, ofrecerse o excusarse. Consigna también en neerlandés.
      type: 'spreken',
      title: 'Welk modaal werkwoord?',
      intro: 'Escucha la situación y elige lo que dirías. Piensa primero en la intención: permiso, deseo, obligación o propuesta.',
      exercises: [
        { id: 'm4l5sp-1', type: 'spreken_choose', promptNl: 'Je wilt iets vragen aan je baas.', prompt: 'Quieres pedirle permiso a tu jefe para preguntarle algo.', options: ['Mag ik iets vragen?', 'Kan ik iets vragen?', 'Moet ik iets vragen?'], correctAnswer: 'Mag ik iets vragen?', explanation: 'Pides permiso → mogen. "Kan ik" preguntaría si eres capaz.' },
        { id: 'm4l5sp-2', type: 'spreken_choose', promptNl: 'Je collega vraagt of je kunt autorijden.', prompt: 'Sabes conducir y quieres decirlo.', options: ['Ja, ik kan autorijden.', 'Ja, ik mag autorijden.', 'Ja, ik moet autorijden.'], correctAnswer: 'Ja, ik kan autorijden.', explanation: 'Es una capacidad, algo que sabes hacer → kunnen.' },
        { id: 'm4l5sp-3', type: 'spreken_choose', promptNl: 'Je wilt je collega uitnodigen om iets te drinken.', prompt: 'Quieres proponerle a tu compañero ir a tomar algo.', options: ['Zullen we wat gaan drinken?', 'Moeten we wat gaan drinken?', 'Mogen we wat gaan drinken?'], correctAnswer: 'Zullen we wat gaan drinken?', explanation: 'Para proponer un plan se usa zullen: "Zullen we…?".' },
        { id: 'm4l5sp-4', type: 'spreken_choose', promptNl: 'Je hebt vandaag veel werk.', prompt: 'Explicas que hoy tienes que trabajar.', options: ['Ik moet vandaag werken.', 'Ik mag vandaag werken.', 'Ik wil vandaag werken.'], correctAnswer: 'Ik moet vandaag werken.', explanation: 'Obligación → moeten.' },
        { id: 'm4l5sp-5', type: 'spreken_choose', promptNl: 'Je staat voor de deur bij een afspraak.', prompt: 'Estás en la puerta y pides pasar.', options: ['Mogen wij binnenkomen?', 'Kunnen wij binnenkomen?', 'Willen wij binnenkomen?'], correctAnswer: 'Mogen wij binnenkomen?', explanation: 'Pedir permiso para entrar → mogen.' },
        { id: 'm4l5sp-6', type: 'spreken_choose', promptNl: 'Morgen wil je naar de kapper.', prompt: 'Cuentas que mañana quieres ir al peluquero.', options: ['Ik wil morgen naar de kapper gaan.', 'Ik mag morgen naar de kapper gaan.', 'Ik zal morgen naar de kapper moeten.'], correctAnswer: 'Ik wil morgen naar de kapper gaan.', explanation: 'Es un deseo → willen, y el segundo verbo (gaan) al final.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l5e-1',  type: 'multiple_choice', prompt: '¿Cuál NO es un verbo modal?', options: ['werken', 'kunnen', 'mogen', 'moeten'], correctAnswer: 'werken', explanation: 'Los cinco modales son zullen, willen, kunnen, mogen y moeten.' },
        { id: 'm4l5e-2',  type: 'true_false', prompt: 'Con un verbo modal, el segundo verbo va al final de la frase y en infinitivo.', correctAnswer: 'verdadero', explanation: 'Ik moet vandaag werken. El modal se conjuga, el otro verbo se va al final.' },
        { id: 'm4l5e-3',  type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre "kunnen" y "mogen"?', options: ['kunnen = ser capaz · mogen = tener permiso', 'kunnen = permiso · mogen = capacidad', 'Son exactamente lo mismo', 'kunnen = futuro · mogen = obligación'], correctAnswer: 'kunnen = ser capaz · mogen = tener permiso', explanation: 'En español los dos son "poder", por eso hay que fijarse en la intención.' },
        { id: 'm4l5e-4',  type: 'fill_blank', prompt: 'Je ___ in de tram niet roken. (mogen)', correctAnswer: 'mag', hint: 'je + mogen', explanation: 'Singular → forma corta: mag.' },
        { id: 'm4l5e-5',  type: 'fill_blank', prompt: 'Wij ___ iedere dag pauze nemen om twaalf uur. (mogen)', correctAnswer: 'mogen', hint: 'plural → el infinitivo tal cual' },
        { id: 'm4l5e-6',  type: 'fill_blank', prompt: 'Waarvoor ___ jij mijn auto lenen? (willen)', correctAnswer: 'wil', hint: 'jij + willen' },
        { id: 'm4l5e-7',  type: 'fill_blank', prompt: 'Zij ___ nooit samen tv-kijken. (willen)', correctAnswer: 'willen', hint: 'aquí "zij" es ellos, plural' },
        { id: 'm4l5e-8',  type: 'fill_blank', prompt: 'Jij ___ goed rekenen. (kunnen)', correctAnswer: 'kunt', alsoAccept: ['kan'], hint: 'jij + kunnen → forma con -t', explanation: 'Con jij valen las dos: "jij kunt" y "jij kan".' },
        { id: 'm4l5e-9',  type: 'fill_blank', prompt: 'Wij ___ in de tuin werken. Het is mooi weer. (kunnen)', correctAnswer: 'kunnen', hint: 'plural' },
        { id: 'm4l5e-10', type: 'fill_blank', prompt: 'Ik ___ vandaag de afwas doen. (zullen)', correctAnswer: 'zal', hint: 'ik + zullen' },
        { id: 'm4l5e-11', type: 'fill_blank', prompt: 'Mijn broer en zus ___ op bezoek komen. (zullen)', correctAnswer: 'zullen', hint: 'dos personas → plural' },
        { id: 'm4l5e-12', type: 'fill_blank', prompt: '___ jij niet gaan werken? (moeten)', correctAnswer: 'Moet', hint: 'jij + moeten' },
        { id: 'm4l5e-13', type: 'fill_blank', prompt: 'Jullie ___ je kamer opruimen. (moeten)', correctAnswer: 'moeten', hint: 'jullie → plural' },
        { id: 'm4l5e-14', type: 'multiple_choice', prompt: '"Zullen we wat gaan drinken?" es…', options: ['una propuesta', 'una obligación', 'un permiso', 'una prohibición'], correctAnswer: 'una propuesta', explanation: 'Zullen we…? = ¿te parece si…?, ¿vamos a…?' },
        { id: 'm4l5e-15', type: 'multiple_choice', prompt: '¿Cómo dices "Tengo que sacar la basura"?', options: ['Ik moet de vuilnis buitenzetten.', 'Ik mag de vuilnis buitenzetten.', 'Ik kan de vuilnis buitenzetten.', 'Ik zal de vuilnis buitenzetten moeten.'], correctAnswer: 'Ik moet de vuilnis buitenzetten.', explanation: 'Obligación → moeten, y buitenzetten al final.' },
        { id: 'm4l5e-16', type: 'multiple_choice', prompt: '"Wij kunnen goed fietsen" significa…', options: ['Sabemos montar bien en bici', 'Nos dejan ir en bici', 'Tenemos que ir en bici', 'Iremos en bici'], correctAnswer: 'Sabemos montar bien en bici', explanation: 'Kunnen + goed = se nos da bien.' },
        { id: 'm4l5e-17', type: 'odd_one_out', prompt: '¿Cuál no es un verbo modal?', options: ['zullen', 'willen', 'wonen', 'moeten'], correctAnswer: 'wonen', explanation: 'Wonen = vivir (residir). No es modal.' },
        { id: 'm4l5e-18', type: 'order_sentence', prompt: 'Ordena: "Ella reparará la ventana."', options: ['Zij', 'zal', 'het', 'raam', 'repareren'], correctAnswer: 'Zij zal het raam repareren' },
        { id: 'm4l5e-19', type: 'order_sentence', prompt: 'Ordena: "Debéis estar en casa a las doce."', options: ['Jullie', 'moeten', 'om', 'twaalf', 'uur', 'thuis', 'zijn'], correctAnswer: 'Jullie moeten om twaalf uur thuis zijn' },
        { id: 'm4l5e-20', type: 'word_scramble', prompt: '¿Cómo se dice "ordenar, recoger"?', correctAnswer: 'opruimen', hint: 'lo que hay que hacer con la habitación' },
      ],
    },
    { type: 'review' },
  ],
};

const m4_les6: Lesson = {
  id: 'm4-les-6-g-en-ch',
  moduleId: 'het-werk',
  title: 'Les 6 — De -g en de -ch',
  subtitle: 'Pronunciación y escritura del sonido más neerlandés',
  order: 6,
  learningObjective: 'Distinguir -g, -ch, -gt, -cht y sch-, y pronunciarlas',
  estimatedMinutes: 35,
  blocks: [
    {
      type: 'summary',
      title: 'Uitspraak: -g & -ch',
      intro: 'El sonido raspado es la marca de la casa del neerlandés. Lo difícil no es hacerlo, es saber **cuándo se escribe -g y cuándo -ch**, porque suenan igual. Esta lección te da las reglas cortas para no dudar.',
      objectives: [
        'Conocer la zachte g y la harde g',
        'Saber cuándo una palabra lleva -g y cuándo -ch',
        'Distinguir -gt (verbo) de -cht (sustantivo)',
        'Reconocer los sonidos /sj/ de las palabras venidas del francés',
      ],
      sections: [
        {
          heading: '🔊 Zachte g y harde g',
          body: 'Hoy casi todo el mundo pronuncia igual una **-g** y una **-ch**. Lo que cambia es la zona: la **zachte g** (suave) es del sur de los Países Bajos y de Flandes; la **harde g** (raspada) es del resto y es la más extendida. Las dos son correctas: elige una y sé constante.',
          items: [
            { nl: 'de sigaar', es: 'el cigarro' },
            { nl: 'de kachel', es: 'la estufa' },
            { nl: 'gek', es: 'loco, raro' },
            { nl: 'het uitzicht', es: 'la vista' },
          ],
        },
        {
          heading: '🅰️ Al principio: casi siempre -g',
          body: 'Si una palabra **empieza** con ese sonido, se escribe con **-g**. Las poquitas con **ch-** vienen del latín o del griego: *chroom* (cromo), *chemisch* (químico), *chaos* (caos).',
          items: [
            { nl: 'goed · graag · groot · groente', es: 'bien · con gusto · grande · verdura' },
            { nl: 'geld · gezellig · geven · gaan', es: 'dinero · agradable · dar · ir' },
            { nl: 'Ik wil graag een kopje koffie.', es: 'Quisiera un café.' },
          ],
        },
        {
          heading: '🅱️ Al final: solo seis palabras con -ch',
          body: 'Aprende esta lista y ya está: **zich · pech · lach · toch · ach · och**. Todas las demás terminan en **-g**.',
          items: [
            { nl: 'Hij gaat zich douchen.', es: 'Se va a duchar.' },
            { nl: 'Soms heb je geluk, soms heb je pech.', es: 'A veces tienes suerte, a veces mala suerte.' },
            { nl: 'Jij houdt van muziek, toch?', es: 'Te gusta la música, ¿verdad?' },
            { nl: 'dag · vraag · vlag · brug · rug · zorg · oog', es: 'las demás van con -g' },
          ],
        },
        {
          heading: '⚖️ -gt o -cht: ¿verbo o sustantivo?',
          body: 'Esta es la regla que más se cae en los dictados. **Sustantivo → -cht. Verbo (hij/zij/jij) → -gt.**',
          items: [
            { nl: 'licht · vlucht · lucht · gezicht · acht · tocht', es: 'sustantivos → -cht' },
            { nl: 'hij liegt · hij zaagt · zij zegt', es: 'verbos con raíz en g → -gt (pero lachen → hij lacht)' },
            { nl: 'Doe het licht uit.', es: 'Apaga la luz.' },
            { nl: 'De vlucht vertrekt om een uur.', es: 'El vuelo sale a la una.' },
          ],
        },
        {
          heading: '🇫🇷 El sonido /sj/: las francesas',
          body: 'Un montón de palabras vienen del francés y **no** llevan el sonido raspado: suenan como la "sh" inglesa (o la Y/LL argentina). Unas se escriben con **ch-** y otras con **g**, pero suenan igual.',
          items: [
            { nl: 'chips · chef · chocola · chirurg · machine · douche', es: 'con ch-' },
            { nl: 'champagne · chauffeur · chique · chagrijnig', es: 'con ch-' },
            { nl: 'giraf · courgette · garage · etage · horloge · bagage', es: 'con g, pero suenan /sj/' },
            { nl: 'energie · passagier · massage · percentage · aubergine', es: 'con g, pero suenan /sj/' },
          ],
        },
        {
          heading: '🏫 sch- al principio: nunca sg-',
          body: 'En neerlandés **no existe sg-** al principio de palabra: siempre **sch-**.',
          items: [
            { nl: 'school · schoen · schaap', es: 'escuela · zapato · oveja' },
            { nl: 'schrijven · schaatsen · schrikken', es: 'escribir · patinar · asustarse' },
            { nl: 'schoonmaken · schandaal', es: 'limpiar · escándalo' },
          ],
        },
      ],
      tip: 'Regla de bolsillo: **empieza → -g**, **acaba → -g** (salvo zich, pech, lach, toch, ach, och), **sustantivo → -cht**, **verbo → -gt**. Con eso aciertas el 95% de las veces.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4l6v-uitspraak', dutch: 'de uitspraak', spanish: 'la pronunciación', article: 'de', emoji: '🗣️', color: '#1D0084', exampleNl: 'De uitspraak van de g is moeilijk.', exampleEs: 'La pronunciación de la g es difícil.', category: 'taal', difficulty: 'A1' },
        { id: 'm4l6v-kachel', dutch: 'de kachel', spanish: 'la estufa', article: 'de', emoji: '🔥', color: '#025dc7', exampleNl: 'Zal ik de kachel aandoen?', exampleEs: '¿Enciendo la estufa?', category: 'huis', difficulty: 'A1' },
        { id: 'm4l6v-gek', dutch: 'gek', spanish: 'loco, raro', article: null, emoji: '🤪', color: '#4da3ff', exampleNl: 'Dat is een gek verhaal.', exampleEs: 'Es una historia rara.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm4l6v-uitzicht', dutch: 'het uitzicht', spanish: 'la vista (el panorama)', article: 'het', emoji: '🏞️', color: '#1D0084', exampleNl: 'Wij hebben een mooi uitzicht.', exampleEs: 'Tenemos unas vistas bonitas.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l6v-lachen', dutch: 'lachen', spanish: 'reír', article: null, emoji: '😄', color: '#025dc7', exampleNl: 'Ik moet altijd met jou lachen.', exampleEs: 'Contigo siempre me río.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l6v-glimlach', dutch: 'de glimlach', spanish: 'la sonrisa', article: 'de', emoji: '😊', color: '#4da3ff', exampleNl: 'Ze heeft een mooie glimlach.', exampleEs: 'Tiene una sonrisa bonita.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l6v-gezellig', dutch: 'gezellig', spanish: 'agradable, acogedor', article: null, emoji: '🥰', color: '#1D0084', exampleNl: 'Het was gezellig op het feest.', exampleEs: 'La fiesta fue agradable.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm4l6v-graag', dutch: 'graag', spanish: 'con gusto', article: null, emoji: '🙏', color: '#025dc7', exampleNl: 'Ik wil graag een kopje koffie.', exampleEs: 'Quisiera un café.', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l6v-groente', dutch: 'de groente', spanish: 'la verdura', article: 'de', emoji: '🥦', color: '#4da3ff', exampleNl: 'Ik eet veel groente.', exampleEs: 'Como mucha verdura.', category: 'eten', difficulty: 'A1' },
        { id: 'm4l6v-geluk', dutch: 'het geluk', spanish: 'la suerte, la felicidad', article: 'het', emoji: '🍀', color: '#1D0084', exampleNl: 'Soms heb je geluk.', exampleEs: 'A veces tienes suerte.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l6v-pech', dutch: 'de pech', spanish: 'la mala suerte, la avería', article: 'de', emoji: '🚨', color: '#025dc7', exampleNl: 'Soms heb je pech.', exampleEs: 'A veces tienes mala suerte.', category: 'gevoel', difficulty: 'A1' },
        { id: 'm4l6v-toch', dutch: 'toch', spanish: '¿verdad?, aun así', article: null, emoji: '❔', color: '#4da3ff', exampleNl: 'Jij houdt van muziek, toch?', exampleEs: 'Te gusta la música, ¿verdad?', category: 'taal', difficulty: 'A1' },
        { id: 'm4l6v-douchen', dutch: 'zich douchen', spanish: 'ducharse', article: null, emoji: '🚿', color: '#1D0084', exampleNl: 'Hij gaat zich douchen.', exampleEs: 'Se va a duchar.', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l6v-licht', dutch: 'het licht', spanish: 'la luz', article: 'het', emoji: '💡', color: '#025dc7', exampleNl: 'Doe het licht uit.', exampleEs: 'Apaga la luz.', category: 'huis', difficulty: 'A1' },
        { id: 'm4l6v-vlucht', dutch: 'de vlucht', spanish: 'el vuelo', article: 'de', emoji: '✈️', color: '#4da3ff', exampleNl: 'Om acht uur is mijn vlucht.', exampleEs: 'Mi vuelo es a las ocho.', category: 'reizen', difficulty: 'A1' },
        { id: 'm4l6v-lucht', dutch: 'de lucht', spanish: 'el cielo, el aire', article: 'de', emoji: '☁️', color: '#1D0084', exampleNl: 'De lucht is blauw.', exampleEs: 'El cielo es azul.', category: 'natuur', difficulty: 'A1' },
        { id: 'm4l6v-gezicht', dutch: 'het gezicht', spanish: 'la cara', article: 'het', emoji: '😐', color: '#025dc7', exampleNl: 'Was je gezicht.', exampleEs: 'Lávate la cara.', category: 'lichaam', difficulty: 'A1' },
        { id: 'm4l6v-liegen', dutch: 'liegen', spanish: 'mentir', article: null, emoji: '🤥', color: '#4da3ff', exampleNl: 'Hij liegt nooit.', exampleEs: 'Él nunca miente.', category: 'werkwoord', difficulty: 'A1' },
        { id: 'm4l6v-zagen', dutch: 'zagen', spanish: 'serrar', article: null, emoji: '🪚', color: '#1D0084', exampleNl: 'Hij zaagt het hout.', exampleEs: 'Sierra la madera.', category: 'werkwoord', difficulty: 'A1' },
        { id: 'm4l6v-brug', dutch: 'de brug', spanish: 'el puente', article: 'de', emoji: '🌉', color: '#025dc7', exampleNl: 'We lopen over de brug.', exampleEs: 'Cruzamos el puente andando.', category: 'stad', difficulty: 'A1' },
        { id: 'm4l6v-chirurg', dutch: 'de chirurg', spanish: 'el cirujano', article: 'de', emoji: '🩺', color: '#4da3ff', exampleNl: 'De chirurg werkt in het ziekenhuis.', exampleEs: 'El cirujano trabaja en el hospital.', category: 'beroep', difficulty: 'A1' },
        { id: 'm4l6v-horloge', dutch: 'het horloge', spanish: 'el reloj (de pulsera)', article: 'het', emoji: '⌚', color: '#1D0084', exampleNl: 'Mijn horloge loopt achter.', exampleEs: 'Mi reloj va atrasado.', category: 'dagelijks', difficulty: 'A1' },
        { id: 'm4l6v-courgette', dutch: 'de courgette', spanish: 'el calabacín', article: 'de', emoji: '🥒', color: '#025dc7', exampleNl: 'Ik koop een courgette.', exampleEs: 'Compro un calabacín.', category: 'eten', difficulty: 'A1' },
        { id: 'm4l6v-schrikken', dutch: 'schrikken', spanish: 'asustarse', article: null, emoji: '😱', color: '#4da3ff', exampleNl: 'Ik schrik van het geluid.', exampleEs: 'Me asusto con el ruido.', category: 'werkwoord', difficulty: 'A1' },
        { id: 'm4l6v-schoonmaken', dutch: 'schoonmaken', spanish: 'limpiar', article: null, emoji: '🧽', color: '#1D0084', exampleNl: 'Ik moet het huis schoonmaken.', exampleEs: 'Tengo que limpiar la casa.', category: 'huis', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4l6f-1',  dutch: 'Zal ik de kachel aandoen?', spanish: '¿Enciendo la estufa?' },
        { id: 'm4l6f-2',  dutch: 'Dat is goed, maar het kost veel geld.', spanish: 'Está bien, pero cuesta mucho dinero.' },
        { id: 'm4l6f-3',  dutch: 'Ik moet altijd met jou lachen.', spanish: 'Contigo siempre me río.' },
        { id: 'm4l6f-4',  dutch: 'Ja, lachen is gratis!', spanish: '¡Sí, reírse es gratis!' },
        { id: 'm4l6f-5',  dutch: 'Ik wil graag een kopje koffie.', spanish: 'Quisiera un café.' },
        { id: 'm4l6f-6',  dutch: 'Het was gezellig op het feest.', spanish: 'La fiesta fue agradable.' },
        { id: 'm4l6f-7',  dutch: 'Hij gaat zich douchen.', spanish: 'Se va a duchar.' },
        { id: 'm4l6f-8',  dutch: 'Soms heb je geluk, soms heb je pech.', spanish: 'A veces tienes suerte, a veces mala suerte.' },
        { id: 'm4l6f-9',  dutch: 'Ze heeft een mooie glimlach.', spanish: 'Tiene una sonrisa bonita.' },
        { id: 'm4l6f-10', dutch: 'Jij houdt van muziek, toch?', spanish: 'Te gusta la música, ¿verdad?' },
        { id: 'm4l6f-11', dutch: 'Och, het is niet zo erg.', spanish: 'Bah, no es para tanto.' },
        { id: 'm4l6f-12', dutch: 'Ach, wat een lief kindje!', spanish: '¡Ay, qué niño más majo!' },
        { id: 'm4l6f-13', dutch: 'Doe het licht uit.', spanish: 'Apaga la luz.' },
        { id: 'm4l6f-14', dutch: 'Om acht uur is mijn vlucht.', spanish: 'Mi vuelo es a las ocho.' },
        { id: 'm4l6f-15', dutch: 'Dan is het al licht en de lucht is blauw.', spanish: 'Entonces ya es de día y el cielo está azul.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Een dag met pech',
      textNl: `Pech op maandagochtend

Op maandagochtend gaat Gerard naar zijn werk. Het is acht uur en het licht in de gang doet het niet. Hij zegt niets en loopt naar buiten.

Bij de brug staat zijn fiets, maar hij heeft pech: de band is leeg. Gerard loopt daarom naar de garage in de Schoolstraat. De garage is open van acht tot zes.

De monteur lacht. Geen zorgen, zegt hij, dit is zo klaar. Het kost acht euro. Gerard geeft hem het geld en vraagt of hij ook naar zijn horloge kan kijken.

Dat kan niet, zegt de monteur. Daarvoor moet u naar de winkel op de gracht.

Om negen uur is de fiets klaar. De lucht is blauw en Gerard gaat graag weer op weg.`,
      textEs: `Mala suerte un lunes por la mañana

El lunes por la mañana Gerard va a su trabajo. Son las ocho y la luz del pasillo no funciona. No dice nada y sale a la calle.

Junto al puente está su bici, pero tiene mala suerte: la rueda está pinchada. Gerard va entonces andando al taller de la calle Schoolstraat. El taller abre de ocho a seis.

El mecánico se ríe. Sin problema, dice, esto está hecho en un momento. Cuesta ocho euros. Gerard le da el dinero y pregunta si puede mirarle también el reloj.

Eso no puede ser, dice el mecánico. Para eso tiene que ir a la tienda del canal.

A las nueve la bici está lista. El cielo está azul y Gerard se pone en camino tan contento.`,
      exercises: [
        { id: 'm4l6lz-1', type: 'multiple_choice', prompt: '¿Qué le pasa a la bici de Gerard?', options: ['Tiene la rueda pinchada', 'Se la han robado', 'No tiene luz', 'Se ha roto la cadena'], correctAnswer: 'Tiene la rueda pinchada', explanation: '"de band is leeg" = la rueda está sin aire.' },
        { id: 'm4l6lz-2', type: 'multiple_choice', prompt: '¿En qué calle está el taller?', options: ['En la Schoolstraat', 'En la Grachtstraat', 'En la Houtstraat', 'Junto al puente'], correctAnswer: 'En la Schoolstraat', explanation: '"de garage in de Schoolstraat".' },
        { id: 'm4l6lz-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta el arreglo?', options: ['8 euros', '9 euros', '18 euros', '6 euros'], correctAnswer: '8 euros', explanation: '"Het kost acht euro".' },
        { id: 'm4l6lz-4', type: 'multiple_choice', prompt: '¿A qué hora está lista la bici?', options: ['A las nueve', 'A las ocho', 'A las seis', 'A las diez'], correctAnswer: 'A las nueve', explanation: '"Om negen uur is de fiets klaar".' },
        { id: 'm4l6lz-5', type: 'true_false', prompt: 'El mecánico también arregla relojes.', correctAnswer: 'falso', explanation: '"Dat kan niet, zegt de monteur. Daarvoor moet u naar de winkel op de gracht".' },
        { id: 'm4l6lz-6', type: 'multiple_choice', prompt: '¿Cuál de estas palabras se escribe con -cht y no con -gt?', options: ['licht', 'zegt', 'vraagt', 'liegt'], correctAnswer: 'licht', explanation: 'Los sustantivos acaban en -cht (licht, lucht, vlucht); los verbos en -gt (hij zegt, hij vraagt).' },
        { id: 'm4l6lz-7', type: 'fill_blank', prompt: 'Hij heeft ___. (mala suerte)', correctAnswer: 'pech', hint: 'acaba en -ch, como lach o toch', explanation: 'Pech = mala suerte. Es una de las pocas palabras que terminan en -ch.' },
        { id: 'm4l6lz-8', type: 'multiple_choice', prompt: '¿Por qué "garage" y "horloge" no llevan el sonido fuerte de "goed"?', options: ['Vienen del francés y suenan como la Y argentina', 'Son excepciones sin motivo', 'Se pronuncian igual que goed', 'Llevan una ch escondida'], correctAnswer: 'Vienen del francés y suenan como la Y argentina', explanation: 'Garage, horloge, etage, bagage: la -g suena suave, como la Y o LL argentina.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm4d6',
        title: 'Gesprek – Bij de garage',
        context: 'Gerard heeft pech met zijn fiets. Luister goed naar alle woorden met een g of een ch: goedemorgen, pech, garage, lachen, licht, gracht.',
        lines: [
          { id: 'm4d6-1',  speaker: 'Gerard', dutch: 'Goedemorgen! Ik heb pech met mijn fiets.', spanish: '¡Buenos días! Tengo un problema con la bici.' },
          { id: 'm4d6-2',  speaker: 'Monteur', dutch: 'Goedemorgen. Wat is er aan de hand?', spanish: 'Buenos días. ¿Qué le pasa?' },
          { id: 'm4d6-3',  speaker: 'Gerard', dutch: 'De band is leeg. Kunt u ernaar kijken?', spanish: 'La rueda está pinchada. ¿Puede mirarla?' },
          { id: 'm4d6-4',  speaker: 'Monteur', dutch: 'Natuurlijk. Zet hem maar bij de deur van de garage.', spanish: 'Claro. Déjela junto a la puerta del taller.' },
          { id: 'm4d6-5',  speaker: 'Gerard', dutch: 'Hoeveel kost het ongeveer?', spanish: '¿Cuánto cuesta más o menos?' },
          { id: 'm4d6-6',  speaker: 'Monteur', dutch: 'Acht euro. Het is zo klaar, hoor.', spanish: 'Ocho euros. Está listo en nada, tranquilo.' },
          { id: 'm4d6-7',  speaker: 'Gerard', dutch: 'Fijn, want ik moet om negen uur op mijn werk zijn.', spanish: 'Qué bien, porque a las nueve tengo que estar en el trabajo.' },
          { id: 'm4d6-8',  speaker: 'Monteur', dutch: 'Dat lukt. Wilt u ook nieuw licht op uw fiets?', spanish: 'Llega de sobra. ¿Quiere también luz nueva en la bici?' },
          { id: 'm4d6-9',  speaker: 'Gerard', dutch: 'Graag. En kunt u ook naar mijn horloge kijken?', spanish: 'Sí, gracias. ¿Y puede mirarme también el reloj?' },
          { id: 'm4d6-10', speaker: 'Monteur', dutch: 'Nee, dat doe ik niet. Daarvoor moet u naar de winkel op de gracht.', spanish: 'No, eso no lo hago. Para eso tiene que ir a la tienda del canal.' },
          { id: 'm4d6-11', speaker: 'Gerard', dutch: 'Oké, dank u wel. Tot ziens!', spanish: 'Vale, muchas gracias. ¡Hasta luego!' },
          { id: 'm4d6-12', speaker: 'Monteur', dutch: 'Veel succes vandaag!', spanish: '¡Que vaya bien el día!' },
        ],
      },
      exercises: [
        { id: 'm4d6q-1', type: 'multiple_choice', prompt: '¿Qué le pasa a la bici?', options: ['La rueda está pinchada', 'No tiene frenos', 'La han robado', 'Está sucia'], correctAnswer: 'La rueda está pinchada', explanation: '"De band is leeg".' },
        { id: 'm4d6q-2', type: 'multiple_choice', prompt: '¿Cuánto cuesta?', options: ['8 euros', '9 euros', '5 euros', '12 euros'], correctAnswer: '8 euros', explanation: '"Acht euro".' },
        { id: 'm4d6q-3', type: 'multiple_choice', prompt: '¿A qué hora tiene que estar en el trabajo?', options: ['A las nueve', 'A las ocho', 'A las diez', 'A las siete'], correctAnswer: 'A las nueve', explanation: '"ik moet om negen uur op mijn werk zijn".' },
        { id: 'm4d6q-4', type: 'true_false', prompt: 'El mecánico le arregla también el reloj.', correctAnswer: 'falso', explanation: '"Nee, dat doe ik niet". Le manda a la tienda del canal.' },
        { id: 'm4d6q-5', type: 'multiple_choice', prompt: '¿Qué significa "Wat is er aan de hand?"', options: ['¿Qué pasa?', '¿Qué lleva en la mano?', '¿Cuánto cuesta?', '¿Dónde vive?'], correctAnswer: '¿Qué pasa?', explanation: 'Expresión de todos los días para preguntar qué ocurre.' },
        { id: 'm4d6q-6', type: 'fill_blank', prompt: 'Het is zo ___, hoor. (listo, terminado)', correctAnswer: 'klaar', hint: 'Empieza por «k»', explanation: '"Zo klaar" = listo enseguida. Y "hoor" al final suaviza la frase; no se traduce.' },
        { id: 'm4d6q-7', type: 'multiple_choice', prompt: 'De estas palabras del diálogo, ¿cuál lleva la -g suave del francés?', options: ['garage', 'goedemorgen', 'graag', 'gracht'], correctAnswer: 'garage', explanation: 'Garage suena como la Y argentina. Goedemorgen, graag y gracht llevan la -g fuerte neerlandesa.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4l6e-1',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "de kachel"', options: ['la estufa', 'el cirujano', 'la sonrisa', 'el puente'], correctAnswer: 'la estufa', explanation: 'Kachel lleva el sonido raspado de la -ch.' },
        { id: 'm4l6e-2',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "het uitzicht"', options: ['la vista', 'la luz', 'el vuelo', 'la cara'], correctAnswer: 'la vista' },
        { id: 'm4l6e-3',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "de chirurg"', options: ['el cirujano', 'el conductor', 'el jefe', 'el pasajero'], correctAnswer: 'el cirujano', explanation: 'Viene del francés: la ch suena /sj/, no raspada.' },
        { id: 'm4l6e-4',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "de courgette"', options: ['el calabacín', 'la berenjena', 'el espárrago', 'la verdura'], correctAnswer: 'el calabacín', explanation: 'Se escribe con g pero suena /sj/, como en francés.' },
        { id: 'm4l6e-5',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "de vlucht"', options: ['el vuelo', 'el cielo', 'la corriente de aire', 'la luz'], correctAnswer: 'el vuelo' },
        { id: 'm4l6e-6',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "de pech"', options: ['la mala suerte', 'la suerte', 'la sonrisa', 'la pregunta'], correctAnswer: 'la mala suerte' },
        { id: 'm4l6e-7',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "schrikken"', options: ['asustarse', 'escribir', 'patinar', 'limpiar'], correctAnswer: 'asustarse' },
        { id: 'm4l6e-8',  type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "het horloge"', options: ['el reloj de pulsera', 'el escaparate', 'el equipaje', 'la planta del edificio'], correctAnswer: 'el reloj de pulsera' },
        { id: 'm4l6e-9',  type: 'multiple_choice', prompt: '¿Cuál es la diferencia entre la zachte g y la harde g?', options: ['Es la zona: sur y Flandes (suave) frente al resto (raspada)', 'La zachte g solo se usa por escrito', 'La harde g es incorrecta', 'Son dos letras distintas'], correctAnswer: 'Es la zona: sur y Flandes (suave) frente al resto (raspada)', explanation: 'Las dos son correctas. Elige una y sé constante.' },
        { id: 'm4l6e-10', type: 'true_false', prompt: 'Casi todas las palabras que EMPIEZAN con ese sonido se escriben con -g.', correctAnswer: 'verdadero', explanation: 'Las excepciones con ch- vienen del latín o del griego: chroom, chemisch, chaos.' },
        { id: 'm4l6e-11', type: 'multiple_choice', prompt: '¿Cuál de estas palabras termina en -ch?', options: ['pech', 'brug', 'vraag', 'zorg'], correctAnswer: 'pech', explanation: 'Solo zich, pech, lach, toch, ach y och. Las demás con -g.' },
        { id: 'm4l6e-12', type: 'odd_one_out', prompt: '¿Cuál NO termina en -ch?', options: ['zich', 'toch', 'lach', 'dag'], correctAnswer: 'dag', explanation: 'Dag va con -g, como vraag, vlag, brug o oog.' },
        { id: 'm4l6e-13', type: 'multiple_choice', prompt: 'Un SUSTANTIVO que acaba en ese sonido + T se escribe con…', options: ['-cht', '-gt', '-ch', '-g'], correctAnswer: '-cht', explanation: 'licht, vlucht, lucht, gezicht, acht, tocht.' },
        { id: 'm4l6e-14', type: 'multiple_choice', prompt: 'Y un VERBO con la raíz en G (liegen, zagen, zeggen), con hij/zij/jij termina en…', options: ['-gt', '-cht', '-ch', '-sch'], correctAnswer: '-gt', explanation: 'hij liegt, hij zaagt, zij zegt. Si la raíz ya lleva ch, se queda: lachen → hij lacht.' },
        { id: 'm4l6e-15', type: 'fill_blank', prompt: 'Doe het ___ uit. (la luz)', correctAnswer: 'licht', hint: 'sustantivo → -cht' },
        { id: 'm4l6e-16', type: 'fill_blank', prompt: 'Hij ___ nooit tegen mij. (liegen, hij-vorm)', correctAnswer: 'liegt', hint: 'verbo → -gt' },
        { id: 'm4l6e-17', type: 'fill_blank', prompt: 'Zij ___ dat het waar is. (zeggen, zij-vorm)', correctAnswer: 'zegt', hint: 'verbo → -gt' },
        { id: 'm4l6e-18', type: 'fill_blank', prompt: 'De ___ vertrekt om een uur. (el vuelo)', correctAnswer: 'vlucht', hint: 'sustantivo → -cht' },
        { id: 'm4l6e-19', type: 'multiple_choice', prompt: 'Al principio de palabra, ¿qué NO existe en neerlandés?', options: ['sg-', 'sch-', 'gr-', 'ch-'], correctAnswer: 'sg-', explanation: 'Siempre sch-: school, schoen, schaap, schrijven.' },
        { id: 'm4l6e-20', type: 'multiple_choice', prompt: '¿Cuál de estas suena /sj/ (como la "sh") y NO raspada?', options: ['garage', 'gek', 'goed', 'graag'], correctAnswer: 'garage', explanation: 'Viene del francés. Igual que etage, bagage, energie o massage.' },
        { id: 'm4l6e-21', type: 'true_false', prompt: 'Palabras como "giraf", "horloge" o "passagier" se escriben con g pero suenan /sj/.', correctAnswer: 'verdadero', explanation: 'Son préstamos del francés y conservan su sonido suave.' },
        { id: 'm4l6e-22', type: 'order_sentence', prompt: 'Ordena: "A veces tienes suerte, a veces mala suerte."', options: ['Soms', 'heb', 'je', 'geluk,', 'soms', 'heb', 'je', 'pech'], correctAnswer: 'Soms heb je geluk, soms heb je pech' },
        { id: 'm4l6e-23', type: 'order_sentence', prompt: 'Ordena: "Quisiera un café."', options: ['Ik', 'wil', 'graag', 'een', 'kopje', 'koffie'], correctAnswer: 'Ik wil graag een kopje koffie' },
        { id: 'm4l6e-24', type: 'word_scramble', prompt: '¿Cómo se dice "agradable, acogedor"?', correctAnswer: 'gezellig', hint: 'la palabra más neerlandesa que existe' },
      ],
    },
    { type: 'review' },
  ],
};

/**
 * Extra del módulo 2: abreviaturas.
 *
 * Va en Familie & vrienden porque es donde se aprende a escribirse con gente,
 * pero cubre las dos caras: las del chat (que ves en un WhatsApp del cole) y
 * las oficiales (que te llegan en una carta de la gemeente o del seguro).
 */
const m2_extra4: Lesson = {
  id: 'm2-extra-afkortingen',
  moduleId: 'familie-vrienden',
  title: 'Extra | Afkortingen',
  subtitle: 'Las abreviaturas: del chat a la carta oficial',
  order: 4,
  isExtra: true,
  learningObjective: 'Entender las abreviaturas del día a día, en el móvil y en el papeleo',
  estimatedMinutes: 20,
  blocks: [
    {
      type: 'summary',
      title: 'Afkortingen',
      intro: 'Los neerlandeses abrevian TODO. En el chat porque van rápido, y en las cartas oficiales porque siempre se ha hecho así. El problema es que una carta de la gemeente con cinco abreviaturas se vuelve ilegible aunque sepas las palabras. Aquí están las que de verdad se repiten.',
      objectives: [
        'Entender las abreviaturas del chat sin sentirte fuera',
        'Leer una carta oficial o un formulario sin perderte',
        'Reconocer las de los anuncios de segunda mano',
      ],
      sections: [
        {
          heading: '💬 En el chat (informal)',
          body: 'Estas no se escriben nunca en un correo de trabajo, pero las vas a leer todos los días en el grupo del cole o de los vecinos.',
          items: [
            { nl: 'idd', es: 'inderdaad: efectivamente, sí' },
            { nl: 'ff', es: 'even: un momentito ("bel me ff" = llámame un momento)' },
            { nl: 'mss', es: 'misschien: quizá' },
            { nl: 'iig', es: 'in ieder geval, en cualquier caso' },
            { nl: 'grtjs', es: 'groetjes: saludos, un abrazo' },
            { nl: 'wrs', es: 'waarschijnlijk: probablemente' },
          ],
        },
        {
          heading: '📄 En cartas y correos (formal)',
          items: [
            { nl: 'a.u.b.', es: 'alstublieft: por favor' },
            { nl: 'z.s.m.', es: 'zo spoedig mogelijk: lo antes posible' },
            { nl: 'i.v.m.', es: 'in verband met: debido a, por motivo de' },
            { nl: 'd.w.z.', es: 'dat wil zeggen: es decir' },
            { nl: 'm.v.g.', es: 'met vriendelijke groet: saludos cordiales (para firmar)' },
            { nl: 't.a.v.', es: 'ter attentie van: a la atención de' },
          ],
        },
        {
          heading: '📝 En formularios',
          body: 'Las tres que más confunden. **t/m incluye el último día**: "1 t/m 5" son cinco días, no cuatro.',
          items: [
            { nl: 't/m', es: 'tot en met: hasta … incluido' },
            { nl: 'n.v.t.', es: 'niet van toepassing: no aplica (déjalo en blanco)' },
            { nl: 'm.i.v.', es: 'met ingang van: a partir de (una fecha)' },
            { nl: 'incl. / excl.', es: 'inclusief / exclusief: con / sin (p. ej. el IVA)' },
            { nl: 'BSN', es: 'burgerservicenummer: tu número de ciudadano, te lo piden en todas partes' },
          ],
        },
        {
          heading: '🛒 En Marktplaats (segunda mano)',
          body: 'Si compras de segunda mano —y en Países Bajos se compra muchísimo—, estas dos aparecen en casi todos los anuncios.',
          items: [
            { nl: 'z.g.a.n.', es: 'zo goed als nieuw: casi nuevo' },
            { nl: 'n.o.t.k.', es: 'nader overeen te komen: precio a convenir' },
            { nl: 'i.g.st.', es: 'in goede staat, en buen estado' },
          ],
        },
        {
          heading: '🗣️ ¿Cómo se leen en voz alta?',
          body: 'Las de puntos se leen **letra por letra** (a-u-b, t-a-v). Las siglas de organismos también (B-S-N, O-V). Pero *bijv.* y *enz.* se leen enteras: **bijvoorbeeld**, **enzovoort**. Y *t/m* se dice **tot en met**.',
        },
      ],
      tip: 'Si te llega una carta oficial y no entiendes una abreviatura, búscala tal cual con los puntos. Casi todas son solo dos o tres palabras normales pegadas.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm2x4v-aub',   dutch: 'a.u.b.',    spanish: 'por favor (alstublieft)',                 article: null, emoji: '🙏', color: '#1D0084', exampleNl: 'Wilt u hier tekenen, a.u.b.?', exampleEs: '¿Puede firmar aquí, por favor?', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-zsm',   dutch: 'z.s.m.',    spanish: 'lo antes posible (zo spoedig mogelijk)',  article: null, emoji: '⚡', color: '#025dc7', exampleNl: 'Graag z.s.m. reageren.', exampleEs: 'Responda lo antes posible, por favor.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-ivm',   dutch: 'i.v.m.',    spanish: 'debido a (in verband met)',               article: null, emoji: '🔗', color: '#4da3ff', exampleNl: 'Gesloten i.v.m. vakantie.', exampleEs: 'Cerrado por vacaciones.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-dwz',   dutch: 'd.w.z.',    spanish: 'es decir (dat wil zeggen)',               article: null, emoji: '➡️', color: '#1D0084', exampleNl: 'Morgen, d.w.z. dinsdag.', exampleEs: 'Mañana, es decir, el martes.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-bijv',  dutch: 'bijv.',     spanish: 'por ejemplo (bijvoorbeeld)',              article: null, emoji: '💡', color: '#025dc7', exampleNl: 'Neem iets mee, bijv. fruit.', exampleEs: 'Trae algo, por ejemplo fruta.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-enz',   dutch: 'enz.',      spanish: 'etcétera (enzovoort)',                    article: null, emoji: '➕', color: '#4da3ff', exampleNl: 'Brood, kaas, melk enz.', exampleEs: 'Pan, queso, leche, etcétera.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-oa',    dutch: 'o.a.',      spanish: 'entre otros (onder andere)',              article: null, emoji: '📚', color: '#1D0084', exampleNl: 'Wij verkopen o.a. fietsen.', exampleEs: 'Vendemos, entre otras cosas, bicis.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-tm',    dutch: 't/m',       spanish: 'hasta … incluido (tot en met)',           article: null, emoji: '📅', color: '#025dc7', exampleNl: 'Open maandag t/m vrijdag.', exampleEs: 'Abierto de lunes a viernes (viernes incluido).', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-nvt',   dutch: 'n.v.t.',    spanish: 'no aplica (niet van toepassing)',         article: null, emoji: '🚫', color: '#4da3ff', exampleNl: 'Partner: n.v.t.', exampleEs: 'Pareja: no aplica.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-tav',   dutch: 't.a.v.',    spanish: 'a la atención de (ter attentie van)',     article: null, emoji: '✉️', color: '#1D0084', exampleNl: 'T.a.v. de heer Jansen.', exampleEs: 'A la atención del Sr. Jansen.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-ipv',   dutch: 'i.p.v.',    spanish: 'en lugar de (in plaats van)',             article: null, emoji: '🔄', color: '#025dc7', exampleNl: 'Dinsdag i.p.v. maandag.', exampleEs: 'El martes en lugar del lunes.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-miv',   dutch: 'm.i.v.',    spanish: 'a partir de (met ingang van)',            article: null, emoji: '🗓️', color: '#4da3ff', exampleNl: 'M.i.v. 1 januari.', exampleEs: 'A partir del 1 de enero.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-ca',    dutch: 'ca.',       spanish: 'aproximadamente (circa)',                 article: null, emoji: '≈', color: '#1D0084', exampleNl: 'Het duurt ca. twee uur.', exampleEs: 'Dura unas dos horas.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-incl',  dutch: 'incl.',     spanish: 'incluido (inclusief)',                    article: null, emoji: '✅', color: '#025dc7', exampleNl: '€ 100 incl. btw.', exampleEs: '100 € con IVA incluido.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-excl',  dutch: 'excl.',     spanish: 'sin incluir (exclusief)',                 article: null, emoji: '➖', color: '#4da3ff', exampleNl: '€ 100 excl. btw.', exampleEs: '100 € sin IVA.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-btw',   dutch: 'btw',       spanish: 'el IVA (belasting over de toegevoegde waarde)',   article: null, emoji: '🧾', color: '#1D0084', exampleNl: 'De prijs is incl. btw.', exampleEs: 'El precio es con IVA.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-bsn',   dutch: 'BSN',       spanish: 'tu número de ciudadano (burgerservicenummer)', article: null, emoji: '🪪', color: '#025dc7', exampleNl: 'Wat is uw BSN?', exampleEs: '¿Cuál es su número BSN?', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-ov',    dutch: 'OV',        spanish: 'el transporte público (openbaar vervoer)', article: null, emoji: '🚈', color: '#4da3ff', exampleNl: 'Ik reis met het OV.', exampleEs: 'Viajo en transporte público.', category: 'formulier', difficulty: 'A1' },
        { id: 'm2x4v-mvg',   dutch: 'm.v.g.',    spanish: 'saludos cordiales (met vriendelijke groet)', article: null, emoji: '🖊️', color: '#1D0084', exampleNl: 'M.v.g., Anna.', exampleEs: 'Saludos cordiales, Anna.', category: 'formeel', difficulty: 'A1' },
        { id: 'm2x4v-idd',   dutch: 'idd',       spanish: 'efectivamente, sí (inderdaad)',           article: null, emoji: '👍', color: '#025dc7', exampleNl: 'Idd, dat klopt!', exampleEs: 'Efectivamente, es correcto.', category: 'chat', difficulty: 'A1' },
        { id: 'm2x4v-ff',    dutch: 'ff',        spanish: 'un momentito (even)',                     article: null, emoji: '⏱️', color: '#4da3ff', exampleNl: 'Bel me ff.', exampleEs: 'Llámame un momento.', category: 'chat', difficulty: 'A1' },
        { id: 'm2x4v-mss',   dutch: 'mss',       spanish: 'quizá (misschien)',                       article: null, emoji: '🤔', color: '#1D0084', exampleNl: 'Mss kom ik later.', exampleEs: 'Quizá llegue más tarde.', category: 'chat', difficulty: 'A1' },
        { id: 'm2x4v-iig',   dutch: 'iig',       spanish: 'en cualquier caso (in ieder geval)',      article: null, emoji: '🙂', color: '#025dc7', exampleNl: 'Iig bedankt!', exampleEs: '¡En cualquier caso, gracias!', category: 'chat', difficulty: 'A1' },
        { id: 'm2x4v-grtjs', dutch: 'grtjs',     spanish: 'saludos (groetjes)',                      article: null, emoji: '👋', color: '#4da3ff', exampleNl: 'Tot morgen, grtjs!', exampleEs: 'Hasta mañana, ¡un saludo!', category: 'chat', difficulty: 'A1' },
        { id: 'm2x4v-zgan',  dutch: 'z.g.a.n.',  spanish: 'casi nuevo (zo goed als nieuw)',          article: null, emoji: '✨', color: '#1D0084', exampleNl: 'Fiets z.g.a.n. te koop.', exampleEs: 'Se vende bici casi nueva.', category: 'advertentie', difficulty: 'A1' },
        { id: 'm2x4v-notk',  dutch: 'n.o.t.k.',  spanish: 'precio a convenir (nader overeen te komen)', article: null, emoji: '💶', color: '#025dc7', exampleNl: 'Prijs n.o.t.k.', exampleEs: 'Precio a convenir.', category: 'advertentie', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm2x4f-1',  dutch: 'Gesloten i.v.m. vakantie.', spanish: 'Cerrado por vacaciones.' },
        { id: 'm2x4f-2',  dutch: 'Wij zijn open van maandag t/m vrijdag.', spanish: 'Abrimos de lunes a viernes, viernes incluido.' },
        { id: 'm2x4f-3',  dutch: 'Graag z.s.m. een reactie.', spanish: 'Se ruega respuesta lo antes posible.' },
        { id: 'm2x4f-4',  dutch: 'Wilt u het formulier invullen, a.u.b.?', spanish: '¿Puede rellenar el formulario, por favor?' },
        { id: 'm2x4f-5',  dutch: 'De huur is € 900 incl. gas, water en licht.', spanish: 'El alquiler son 900 € con gas, agua y luz incluidos.' },
        { id: 'm2x4f-6',  dutch: 'De prijs is excl. btw.', spanish: 'El precio es sin IVA.' },
        { id: 'm2x4f-7',  dutch: 'Heeft u uw BSN bij de hand?', spanish: '¿Tiene su número BSN a mano?' },
        { id: 'm2x4f-8',  dutch: 'M.i.v. 1 maart werk ik hier.', spanish: 'A partir del 1 de marzo trabajo aquí.' },
        { id: 'm2x4f-9',  dutch: 'Ik kom dinsdag i.p.v. maandag.', spanish: 'Voy el martes en lugar del lunes.' },
        { id: 'm2x4f-10', dutch: 'Met vriendelijke groet, Anna.', spanish: 'Saludos cordiales, Anna.' },
        { id: 'm2x4f-11', dutch: 'Kun je me ff bellen?', spanish: '¿Me puedes llamar un momento?' },
        { id: 'm2x4f-12', dutch: 'Idd, dat klopt!', spanish: 'Efectivamente, ¡es correcto!' },
        { id: 'm2x4f-13', dutch: 'Mss kom ik wat later, iig tot straks!', spanish: 'Quizá llegue algo más tarde, ¡en todo caso hasta luego!' },
        { id: 'm2x4f-14', dutch: 'Bank z.g.a.n., prijs n.o.t.k.', spanish: 'Sofá casi nuevo, precio a convenir.' },
        { id: 'm2x4f-15', dutch: 'Ik reis elke dag met het OV.', spanish: 'Viajo todos los días en transporte público.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm2x4e-1',  type: 'match_pairs', prompt: 'Une cada abreviatura formal con lo que significa', correctAnswer: 'ok', pairs: [
          { left: 'a.u.b.', right: 'por favor' },
          { left: 'z.s.m.', right: 'lo antes posible' },
          { left: 'i.v.m.', right: 'debido a' },
          { left: 'd.w.z.', right: 'es decir' },
        ] },
        { id: 'm2x4e-2',  type: 'match_pairs', prompt: 'Ahora las del chat', correctAnswer: 'ok', pairs: [
          { left: 'idd', right: 'efectivamente' },
          { left: 'ff', right: 'un momentito' },
          { left: 'mss', right: 'quizá' },
          { left: 'grtjs', right: 'saludos' },
        ] },
        { id: 'm2x4e-3',  type: 'multiple_choice', prompt: '"Open maandag t/m vrijdag". ¿Abren el viernes?', options: ['Sí, t/m incluye el último día', 'No, cierran el viernes', 'Solo por la mañana', 'Solo si es festivo'], correctAnswer: 'Sí, t/m incluye el último día', explanation: 'tot en met = hasta … incluido. Es la abreviatura que más malentendidos causa.' },
        { id: 'm2x4e-4',  type: 'multiple_choice', prompt: 'En un formulario pone "Partner: n.v.t.". ¿Qué significa?', options: ['No aplica en su caso', 'Debe rellenarlo obligatoriamente', 'Está pendiente', 'No lo sabemos'], correctAnswer: 'No aplica en su caso', explanation: 'niet van toepassing.' },
        { id: 'm2x4e-5',  type: 'multiple_choice', prompt: 'La casa cuesta "€ 900 incl.". ¿Qué quiere decir?', options: ['Con gastos incluidos', 'Sin gastos', 'Solo el primer mes', 'Con fianza aparte'], correctAnswer: 'Con gastos incluidos', explanation: 'inclusief. Lo contrario es excl. (exclusief).' },
        { id: 'm2x4e-6',  type: 'multiple_choice', prompt: '¿Qué es el BSN?', options: ['Tu número de ciudadano', 'Tu número de cuenta', 'El número del seguro del coche', 'El código postal'], correctAnswer: 'Tu número de ciudadano', explanation: 'Burgerservicenummer. Te lo piden en el médico, en el trabajo y en el ayuntamiento.' },
        { id: 'm2x4e-7',  type: 'multiple_choice', prompt: 'Un anuncio dice "bank z.g.a.n.". El sofá está…', options: ['casi nuevo', 'roto', 'usado y barato', 'reservado'], correctAnswer: 'casi nuevo', explanation: 'zo goed als nieuw.' },
        { id: 'm2x4e-8',  type: 'multiple_choice', prompt: 'Y si pone "prijs n.o.t.k."…', options: ['el precio se negocia', 'el precio es fijo', 'es gratis', 'incluye envío'], correctAnswer: 'el precio se negocia', explanation: 'nader overeen te komen = a convenir.' },
        { id: 'm2x4e-9',  type: 'fill_blank', prompt: 'Abreviatura de "met vriendelijke groet" (para firmar un correo): ___', correctAnswer: 'm.v.g.', hint: 'tres letras con puntos' },
        { id: 'm2x4e-10', type: 'fill_blank', prompt: 'Abreviatura de "bijvoorbeeld": ___', correctAnswer: 'bijv.', hint: 'no es b.v.b.' },
        { id: 'm2x4e-11', type: 'multiple_choice', prompt: '"Gesloten i.v.m. verbouwing" significa…', options: ['Cerrado por obras', 'Abierto durante las obras', 'Cerrado hasta nuevo aviso', 'Cerrado los domingos'], correctAnswer: 'Cerrado por obras', explanation: 'i.v.m. = in verband met, "por motivo de".' },
        { id: 'm2x4e-12', type: 'multiple_choice', prompt: '"M.i.v. 1 maart" quiere decir…', options: ['a partir del 1 de marzo', 'hasta el 1 de marzo', 'el 1 de marzo solamente', 'antes del 1 de marzo'], correctAnswer: 'a partir del 1 de marzo', explanation: 'met ingang van.' },
        { id: 'm2x4e-13', type: 'true_false', prompt: 'Las abreviaturas del chat (ff, mss, idd) también se usan en un correo de trabajo.', correctAnswer: 'falso', explanation: 'En el trabajo se escriben las palabras enteras. Las del chat quedan mal.' },
        { id: 'm2x4e-14', type: 'true_false', prompt: '"bijv." y "enz." se leen en voz alta como palabras completas: bijvoorbeeld y enzovoort.', correctAnswer: 'verdadero', explanation: 'Las de puntos sueltos (a-u-b, t-a-v) sí se deletrean.' },
        { id: 'm2x4e-15', type: 'odd_one_out', prompt: '¿Cuál NO es una abreviatura de chat?', options: ['ff', 'mss', 'idd', 't.a.v.'], correctAnswer: 't.a.v.', explanation: 't.a.v. (ter attentie van) es de cartas formales.' },
        { id: 'm2x4e-16', type: 'multiple_choice', prompt: 'Escribes a una empresa y no sabes el nombre de la persona. Empiezas con…', options: ['Geachte heer/mevrouw', 'Hoi!', 'Beste vriend', 'Lieve mevrouw'], correctAnswer: 'Geachte heer/mevrouw', explanation: 'Es la fórmula neutra cuando no tienes el nombre.' },
        { id: 'm2x4e-17', type: 'fill_blank', prompt: 'Wij zijn open van maandag ___ vrijdag. (hasta el viernes incluido)', correctAnswer: 't/m', hint: 'tot en met' },
        { id: 'm2x4e-18', type: 'multiple_choice', prompt: '"De prijs is € 100 excl. btw." Pagas…', options: ['más de 100 €', 'exactamente 100 €', 'menos de 100 €', 'nada hasta la entrega'], correctAnswer: 'más de 100 €', explanation: 'exclusief btw = el IVA se suma aparte.' },
      ],
    },
    { type: 'review' },
  ],
};

/**
 * Extra del módulo 4: escribir un correo.
 *
 * Está en Het werk porque los correos que de verdad cuestan son los del
 * trabajo y los del papeleo: avisar de que estás enfermo, pedir un día libre,
 * contestar a la gemeente.
 */
const m4_extra1: Lesson = {
  id: 'm4-extra-mail-schrijven',
  moduleId: 'het-werk',
  title: 'Extra | Een mail schrijven',
  subtitle: 'Correo formal e informal',
  order: 1,
  isExtra: true,
  learningObjective: 'Escribir un correo en neerlandés y elegir el tono correcto',
  estimatedMinutes: 25,
  blocks: [
    {
      type: 'summary',
      title: 'Een mail schrijven',
      intro: 'Un correo en neerlandés tiene siempre las mismas cuatro piezas. Si te aprendes las fórmulas de entrada y de salida, el resto es escribir frases normales de las que ya sabes.',
      objectives: [
        'Conocer la estructura: saludo, motivo, petición, despedida',
        'Elegir entre u (formal) y je (informal) sin dudar',
        'Tener listas las frases de un correo de trabajo',
      ],
      sections: [
        {
          heading: '🧱 Las cuatro piezas',
          items: [
            { nl: 'de aanhef', es: 'el saludo: Geachte… / Beste… / Hoi…' },
            { nl: 'de aanleiding', es: 'el motivo: por qué escribes' },
            { nl: 'de vraag', es: 'la petición: qué quieres que hagan' },
            { nl: 'de afsluiting', es: 'la despedida + tu nombre' },
          ],
        },
        {
          heading: '👔 Formal: cuando no hay confianza',
          body: 'Empresa, gemeente, médico, casero, alguien a quien no conoces. Se trata de **u** todo el rato.',
          items: [
            { nl: 'Geachte heer/mevrouw,', es: 'cuando NO sabes el nombre' },
            { nl: 'Geachte mevrouw De Vries,', es: 'cuando sí lo sabes' },
            { nl: 'Ik schrijf u naar aanleiding van…', es: 'Le escribo con motivo de…' },
            { nl: 'Zou u mij kunnen laten weten…?', es: '¿Podría indicarme…?' },
            { nl: 'Alvast bedankt voor uw reactie.', es: 'Gracias de antemano por su respuesta.' },
            { nl: 'Met vriendelijke groet,', es: 'Saludos cordiales,: la despedida estándar' },
          ],
        },
        {
          heading: '🙂 Informal: compañeros, amigos, el grupo del cole',
          body: 'Aquí se tutea (**je / jij**) y se escribe corto.',
          items: [
            { nl: 'Hoi Anna, / Hallo Tom,', es: 'Hola Anna, / Hola Tom,' },
            { nl: 'Hoe is het?', es: '¿Qué tal?' },
            { nl: 'Laat maar weten!', es: '¡Ya me dices!' },
            { nl: 'Groetjes, / Groet,', es: 'Un saludo, / Saludos,' },
            { nl: 'Tot snel!', es: '¡Hasta pronto!' },
          ],
        },
        {
          heading: '⚠️ Los tres errores típicos',
          body: '**1.** Escribir *Lieve* (querido/a) a tu jefe: eso es para la familia y la pareja. **2.** Mezclar *u* y *je* en el mismo correo: elige uno. **3.** Firmar solo con "Groetjes" un correo a la gemeente: ahí va **Met vriendelijke groet**.',
        },
        {
          heading: '🧰 Frases que sirven siempre',
          items: [
            { nl: 'In de bijlage vindt u…', es: 'Adjunto encontrará… (en el anexo)' },
            { nl: 'Ik hoor graag van u.', es: 'Quedo a la espera de su respuesta.' },
            { nl: 'Ik ben helaas ziek en kom vandaag niet werken.', es: 'Por desgracia estoy enfermo y hoy no voy a trabajar.' },
            { nl: 'Ik zou graag een vrije dag opnemen op 12 mei.', es: 'Me gustaría coger un día libre el 12 de mayo.' },
            { nl: 'Excuses voor het late antwoord.', es: 'Disculpe la respuesta tardía.' },
          ],
        },
      ],
      tip: 'Truco: **Geachte + Met vriendelijke groet** van juntos, y **Hoi + Groetjes** también. Si mezclas las parejas, se nota.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm4x1v-mail',      dutch: 'de mail',          spanish: 'el correo electrónico',  article: 'de',  emoji: '📧', color: '#1D0084', exampleNl: 'Ik stuur je een mail.', exampleEs: 'Te mando un correo.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-sturen',    dutch: 'sturen',           spanish: 'enviar',                 article: null,  emoji: '📤', color: '#025dc7', exampleNl: 'Ik stuur het vandaag.', exampleEs: 'Lo envío hoy.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-aanhef',    dutch: 'de aanhef',        spanish: 'el saludo (de una carta)', article: 'de', emoji: '👋', color: '#4da3ff', exampleNl: 'De aanhef is: Geachte mevrouw.', exampleEs: 'El saludo es: Estimada señora.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-geachte',   dutch: 'Geachte heer/mevrouw', spanish: 'Estimado señor / señora', article: null, emoji: '👔', color: '#1D0084', exampleNl: 'Geachte heer/mevrouw, ik schrijf u…', exampleEs: 'Estimado señor/señora, le escribo…', category: 'formeel', difficulty: 'A1' },
        { id: 'm4x1v-beste',     dutch: 'Beste',            spanish: 'Estimado/a (neutro)',    article: null,  emoji: '🙂', color: '#025dc7', exampleNl: 'Beste Anna,', exampleEs: 'Estimada Anna,', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-mvg',       dutch: 'Met vriendelijke groet', spanish: 'Saludos cordiales', article: null, emoji: '🖊️', color: '#4da3ff', exampleNl: 'Met vriendelijke groet, Anna.', exampleEs: 'Saludos cordiales, Anna.', category: 'formeel', difficulty: 'A1' },
        { id: 'm4x1v-groetjes',  dutch: 'Groetjes',         spanish: 'Un saludo (informal)',   article: null,  emoji: '👋', color: '#1D0084', exampleNl: 'Groetjes, Tom!', exampleEs: '¡Un saludo, Tom!', category: 'informeel', difficulty: 'A1' },
        { id: 'm4x1v-bijlage',   dutch: 'de bijlage',       spanish: 'el archivo adjunto',     article: 'de',  emoji: '📎', color: '#025dc7', exampleNl: 'In de bijlage vindt u de factuur.', exampleEs: 'Adjunto encontrará la factura.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-antwoord',  dutch: 'het antwoord',     spanish: 'la respuesta',           article: 'het', emoji: '💬', color: '#4da3ff', exampleNl: 'Bedankt voor uw antwoord.', exampleEs: 'Gracias por su respuesta.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-reageren',  dutch: 'reageren',         spanish: 'responder, contestar',   article: null,  emoji: '↩️', color: '#1D0084', exampleNl: 'Kunt u snel reageren?', exampleEs: '¿Puede contestar pronto?', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-vragen',    dutch: 'een vraag stellen', spanish: 'hacer una pregunta',    article: null,  emoji: '❓', color: '#025dc7', exampleNl: 'Ik wil een vraag stellen.', exampleEs: 'Quiero hacer una pregunta.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-afspraak',  dutch: 'de afspraak',      spanish: 'la cita',                article: 'de',  emoji: '📅', color: '#4da3ff', exampleNl: 'Ik wil een afspraak maken.', exampleEs: 'Quiero pedir cita.', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-verzetten', dutch: 'verzetten',        spanish: 'cambiar de fecha',       article: null,  emoji: '🔄', color: '#1D0084', exampleNl: 'Kunnen we de afspraak verzetten?', exampleEs: '¿Podemos cambiar la cita de día?', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-ziek',      dutch: 'ziek',             spanish: 'enfermo',                article: null,  emoji: '🤒', color: '#025dc7', exampleNl: 'Ik ben ziek.', exampleEs: 'Estoy enfermo.', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-ziekmelden', dutch: 'zich ziekmelden', spanish: 'avisar de que estás enfermo', article: null, emoji: '📞', color: '#4da3ff', exampleNl: 'Ik moet me ziekmelden.', exampleEs: 'Tengo que avisar de que estoy enfermo.', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-vrijedag',  dutch: 'een vrije dag',    spanish: 'un día libre',           article: null,  emoji: '🏖️', color: '#1D0084', exampleNl: 'Ik neem een vrije dag op.', exampleEs: 'Cojo un día libre.', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-verlof',    dutch: 'het verlof',       spanish: 'el permiso, las vacaciones', article: 'het', emoji: '🌴', color: '#025dc7', exampleNl: 'Ik vraag verlof aan.', exampleEs: 'Solicito vacaciones.', category: 'werk', difficulty: 'A1' },
        { id: 'm4x1v-excuses',   dutch: 'excuses',          spanish: 'disculpas',              article: null,  emoji: '🙏', color: '#4da3ff', exampleNl: 'Excuses voor het late antwoord.', exampleEs: 'Disculpas por la respuesta tardía.', category: 'mail', difficulty: 'A1' },
        { id: 'm4x1v-alvast',    dutch: 'alvast bedankt',   spanish: 'gracias de antemano',    article: null,  emoji: '🙌', color: '#1D0084', exampleNl: 'Alvast bedankt voor uw hulp.', exampleEs: 'Gracias de antemano por su ayuda.', category: 'formeel', difficulty: 'A1' },
        { id: 'm4x1v-doorgeven', dutch: 'doorgeven',        spanish: 'comunicar, hacer llegar', article: null, emoji: '📨', color: '#025dc7', exampleNl: 'Kunt u dit doorgeven aan uw collega?', exampleEs: '¿Puede comunicárselo a su compañero?', category: 'werk', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm4x1f-1',  dutch: 'Geachte heer/mevrouw,', spanish: 'Estimado señor / estimada señora,' },
        { id: 'm4x1f-2',  dutch: 'Ik schrijf u naar aanleiding van uw brief.', spanish: 'Le escribo con motivo de su carta.' },
        { id: 'm4x1f-3',  dutch: 'Zou u mij kunnen laten weten wanneer het kan?', spanish: '¿Podría indicarme cuándo es posible?' },
        { id: 'm4x1f-4',  dutch: 'In de bijlage vindt u het formulier.', spanish: 'Adjunto encontrará el formulario.' },
        { id: 'm4x1f-5',  dutch: 'Alvast bedankt voor uw reactie.', spanish: 'Gracias de antemano por su respuesta.' },
        { id: 'm4x1f-6',  dutch: 'Ik hoor graag van u.', spanish: 'Quedo a la espera de su respuesta.' },
        { id: 'm4x1f-7',  dutch: 'Met vriendelijke groet,', spanish: 'Saludos cordiales,' },
        { id: 'm4x1f-8',  dutch: 'Ik ben helaas ziek en kom vandaag niet werken.', spanish: 'Por desgracia estoy enfermo y hoy no voy a trabajar.' },
        { id: 'm4x1f-9',  dutch: 'Ik zou graag een vrije dag opnemen op 12 mei.', spanish: 'Me gustaría coger un día libre el 12 de mayo.' },
        { id: 'm4x1f-10', dutch: 'Kunnen we de afspraak verzetten naar volgende week?', spanish: '¿Podemos pasar la cita a la semana que viene?' },
        { id: 'm4x1f-11', dutch: 'Excuses voor het late antwoord.', spanish: 'Disculpe la respuesta tardía.' },
        { id: 'm4x1f-12', dutch: 'Hoi Anna, hoe is het?', spanish: 'Hola Anna, ¿qué tal?' },
        { id: 'm4x1f-13', dutch: 'Laat maar weten wat je ervan vindt.', spanish: 'Ya me dices qué te parece.' },
        { id: 'm4x1f-14', dutch: 'Groetjes, Tom', spanish: 'Un saludo, Tom' },
        { id: 'm4x1f-15', dutch: 'Tot snel!', spanish: '¡Hasta pronto!' },
      ],
    },
    {
      type: 'lezen',
      title: 'Een mail aan de gemeente',
      textNl: `Geachte heer/mevrouw,

Ik schrijf u naar aanleiding van uw brief van 3 maart over mijn inschrijving. In de brief staat dat er nog documenten ontbreken.

In de bijlage vindt u een kopie van mijn paspoort en mijn huurcontract. Mijn BSN staat ook op het formulier.

Zou u mij kunnen laten weten of dit voldoende is? Ik hoor graag van u, het liefst z.s.m., want ik moet mij m.i.v. 1 april inschrijven op mijn nieuwe adres.

Alvast bedankt voor uw reactie.

Met vriendelijke groet,
Carmen Ruiz`,
      textEs: `Estimado señor / estimada señora:

Le escribo con motivo de su carta del 3 de marzo sobre mi empadronamiento. En la carta pone que todavía faltan documentos.

Adjunto encontrará una copia de mi pasaporte y mi contrato de alquiler. Mi número BSN también está en el formulario.

¿Podría indicarme si esto es suficiente? Quedo a la espera de su respuesta, preferiblemente lo antes posible, porque tengo que empadronarme en mi nueva dirección a partir del 1 de abril.

Gracias de antemano por su respuesta.

Saludos cordiales,
Carmen Ruiz`,
      exercises: [
        { id: 'm4x1l-1', type: 'multiple_choice', prompt: '¿A quién escribe Carmen?', options: ['A la gemeente (el ayuntamiento)', 'A una amiga', 'A su jefe', 'A su casero'], correctAnswer: 'A la gemeente (el ayuntamiento)', explanation: 'Responde a una carta sobre su inschrijving (empadronamiento).' },
        { id: 'm4x1l-2', type: 'multiple_choice', prompt: '¿Por qué escribe?', options: ['Porque faltan documentos', 'Porque quiere una cita médica', 'Porque se muda de país', 'Porque quiere un día libre'], correctAnswer: 'Porque faltan documentos', explanation: '"…dat er nog documenten ontbreken".' },
        { id: 'm4x1l-3', type: 'multiple_choice', prompt: '¿Qué manda adjunto?', options: ['El pasaporte y el contrato de alquiler', 'Solo el pasaporte', 'Una factura', 'Un certificado médico'], correctAnswer: 'El pasaporte y el contrato de alquiler', explanation: '"In de bijlage vindt u een kopie van mijn paspoort en mijn huurcontract".' },
        { id: 'm4x1l-4', type: 'multiple_choice', prompt: '¿Desde cuándo tiene que estar empadronada en la nueva dirección?', options: ['Desde el 1 de abril', 'Desde el 3 de marzo', 'Desde el 1 de marzo', 'Desde el 12 de mayo'], correctAnswer: 'Desde el 1 de abril', explanation: 'm.i.v. 1 april = met ingang van, a partir del 1 de abril.' },
        { id: 'm4x1l-5', type: 'multiple_choice', prompt: '"z.s.m." en el correo significa…', options: ['lo antes posible', 'si es posible el sábado', 'sin coste', 'según acuerdo'], correctAnswer: 'lo antes posible', explanation: 'zo spoedig mogelijk.' },
        { id: 'm4x1l-6', type: 'true_false', prompt: 'Carmen trata de "u" a la persona que lee el correo.', correctAnswer: 'verdadero', explanation: 'Es un correo formal: "Zou u mij kunnen laten weten…".' },
        { id: 'm4x1l-7', type: 'multiple_choice', prompt: '¿Cómo se despide?', options: ['Met vriendelijke groet', 'Groetjes', 'Tot snel', 'Lieve groet'], correctAnswer: 'Met vriendelijke groet', explanation: 'La despedida que va con "Geachte".' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm4x1e-1',  type: 'multiple_choice', prompt: 'Escribes a una empresa y no sabes el nombre de la persona. Empiezas con…', options: ['Geachte heer/mevrouw,', 'Hoi!', 'Lieve mevrouw,', 'Beste vriend,'], correctAnswer: 'Geachte heer/mevrouw,', explanation: 'Es la fórmula neutra cuando no tienes el nombre.' },
        { id: 'm4x1e-2',  type: 'multiple_choice', prompt: 'Y si sabes que se llama mevrouw De Vries…', options: ['Geachte mevrouw De Vries,', 'Geachte mevrouw Anna,', 'Hoi mevrouw,', 'Lieve De Vries,'], correctAnswer: 'Geachte mevrouw De Vries,', explanation: 'Geachte + tratamiento + apellido.' },
        { id: 'm4x1e-3',  type: 'multiple_choice', prompt: '¿Cuál es la despedida estándar de un correo formal?', options: ['Met vriendelijke groet', 'Groetjes', 'Tot snel', 'Doei'], correctAnswer: 'Met vriendelijke groet', explanation: 'Se abrevia m.v.g. entre compañeros, pero mejor entera.' },
        { id: 'm4x1e-4',  type: 'multiple_choice', prompt: 'Le escribes a un compañero con el que te tuteas. ¿Cómo empiezas?', options: ['Hoi Tom,', 'Geachte heer Tom,', 'Geachte heer/mevrouw,', 'Hooggeachte Tom,'], correctAnswer: 'Hoi Tom,', explanation: 'Informal: Hoi/Hallo + nombre.' },
        { id: 'm4x1e-5',  type: 'true_false', prompt: 'En un mismo correo puedes mezclar "u" y "je" sin problema.', correctAnswer: 'falso', explanation: 'Elige un tono y mantenlo hasta el final.' },
        { id: 'm4x1e-6',  type: 'true_false', prompt: '"Lieve" (querido/a) sirve para escribir a tu jefe.', correctAnswer: 'falso', explanation: 'Lieve es para la familia, la pareja y los amigos muy cercanos.' },
        { id: 'm4x1e-7',  type: 'multiple_choice', prompt: '¿Qué significa "In de bijlage vindt u het formulier"?', options: ['Adjunto encontrará el formulario', 'Rellene el formulario en la oficina', 'El formulario está en la web', 'Le enviaremos el formulario por correo postal'], correctAnswer: 'Adjunto encontrará el formulario', explanation: 'De bijlage = el archivo adjunto.' },
        { id: 'm4x1e-8',  type: 'multiple_choice', prompt: 'Estás enfermo y avisas al trabajo. Escribes…', options: ['Ik ben helaas ziek en kom vandaag niet werken.', 'Ik wil een vrije dag opnemen.', 'Ik hoor graag van u.', 'Kunnen we de afspraak verzetten?'], correctAnswer: 'Ik ben helaas ziek en kom vandaag niet werken.', explanation: 'Eso es zich ziekmelden.' },
        { id: 'm4x1e-9',  type: 'multiple_choice', prompt: 'Quieres pedir un día libre el 12 de mayo. Escribes…', options: ['Ik zou graag een vrije dag opnemen op 12 mei.', 'Ik ben ziek op 12 mei.', 'Ik kom op 12 mei werken.', 'Ik verzet de afspraak naar 12 mei.'], correctAnswer: 'Ik zou graag een vrije dag opnemen op 12 mei.', explanation: '"Ik zou graag…" es la forma educada de pedir algo.' },
        { id: 'm4x1e-10', type: 'fill_blank', prompt: 'Alvast ___ voor uw reactie. (gracias)', correctAnswer: 'bedankt', hint: 'La misma palabra que usas para dar las gracias a secas' },
        { id: 'm4x1e-11', type: 'fill_blank', prompt: 'Ik ___ graag van u. (Quedo a la espera de su respuesta)', correctAnswer: 'hoor', hint: 'del verbo horen' },
        { id: 'm4x1e-12', type: 'fill_blank', prompt: 'Kunnen we de afspraak ___ naar volgende week? (cambiar de fecha)', correctAnswer: 'verzetten', hint: 'ver- + zetten' },
        { id: 'm4x1e-13', type: 'match_pairs', prompt: 'Une cada fórmula con su tono', correctAnswer: 'ok', pairs: [
          { left: 'Geachte heer/mevrouw', right: 'formal' },
          { left: 'Met vriendelijke groet', right: 'formal' },
          { left: 'Hoi Anna', right: 'informal' },
          { left: 'Groetjes', right: 'informal' },
        ] },
        { id: 'm4x1e-14', type: 'order_sentence', prompt: 'Ordena: "¿Podría indicarme cuándo es posible?"', options: ['Zou', 'u', 'mij', 'kunnen', 'laten', 'weten', 'wanneer', 'het', 'kan?'], correctAnswer: 'Zou u mij kunnen laten weten wanneer het kan?' },
        { id: 'm4x1e-15', type: 'order_sentence', prompt: 'Ordena: "Le escribo con motivo de su carta."', options: ['Ik', 'schrijf', 'u', 'naar', 'aanleiding', 'van', 'uw', 'brief'], correctAnswer: 'Ik schrijf u naar aanleiding van uw brief' },
        { id: 'm4x1e-16', type: 'odd_one_out', prompt: '¿Cuál NO pega en un correo formal?', options: ['Groetjes', 'Met vriendelijke groet', 'Alvast bedankt', 'Geachte mevrouw'], correctAnswer: 'Groetjes', explanation: 'Groetjes es para compañeros y amigos.' },
        { id: 'm4x1e-17', type: 'word_scramble', prompt: '¿Cómo se dice "el archivo adjunto"?', correctAnswer: 'bijlage', hint: 'lo que va enganchado al correo' },
        { id: 'm4x1e-18', type: 'multiple_choice', prompt: '¿Cuál es el orden correcto de un correo?', options: ['Saludo · motivo · petición · despedida', 'Petición · saludo · despedida · motivo', 'Motivo · despedida · saludo · petición', 'Despedida · saludo · motivo · petición'], correctAnswer: 'Saludo · motivo · petición · despedida', explanation: 'Aanhef, aanleiding, vraag, afsluiting.' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODULE 5: HOBBY'S & VRIJE TIJD
───────────────────────────────────────────────────────────────────────────── */

const m5_les1: Lesson = {
  id: 'm5-les-1-hobbys',
  moduleId: 'vrije-tijd',
  title: "Les 1 — Woordenschat | Hobby's & vrije tijd",
  subtitle: 'Vocabulario de hobbies y tiempo libre',
  order: 1,
  learningObjective: 'Contar qué haces en tu tiempo libre y contestar a "Wat doe je in het weekend?"',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: "Hobby's en vrije tijd",
      intro: 'En esta lección aprendes a contar qué haces cuando no trabajas: los deportes, los hobbies de casa y las actividades con otras personas. Y a contestar a las preguntas que te van a hacer seguro: qué haces, cada cuánto, con quién, dónde y por qué te gusta.',
      objectives: [
        'Conocer los nombres de hobbies y actividades de tiempo libre',
        'Contar qué haces en tu tiempo libre',
        'Responder a "Wat doe je in het weekend?" y "Wat doe je na het werk?"',
      ],
      sections: [
        {
          heading: '🛋️ Las palabras clave',
          body: 'Ojo con el plural: **de hobby → de hobby\'s**, con apóstrofo, porque termina en vocal.',
          items: [
            { nl: "de hobby → de hobby's", es: 'el pasatiempo, la afición' },
            { nl: 'vrij', es: 'libre' },
            { nl: 'de tijd', es: 'el tiempo' },
            { nl: 'de vrije tijd', es: 'el tiempo libre' },
            { nl: 'Wat doe je in je vrije tijd?', es: '¿Qué haces en tu tiempo libre?' },
          ],
        },
        {
          heading: '🏃 En movimiento',
          body: 'Con **ik** el verbo pierde la terminación **-en**: sporten → **ik sport**. Si se queda una consonante doble al final, se escribe una sola: rennen → **ik ren**.',
          items: [
            { nl: 'sporten · ik sport', es: 'hacer deporte' },
            { nl: 'fietsen · ik fiets', es: 'ir en bici' },
            { nl: 'wandelen · ik wandel', es: 'caminar, pasear' },
            { nl: 'rennen · ik ren', es: 'correr' },
            { nl: 'hiken · ik hike', es: 'hacer senderismo' },
          ],
        },
        {
          heading: '⚽ Deportes con balón: dos maneras',
          body: 'Las dos formas son correctas. Elige la que te salga.',
          items: [
            { nl: 'voetballen = voetbal spelen', es: 'jugar al fútbol' },
            { nl: 'tennissen = tennis spelen', es: 'jugar al tenis' },
            { nl: 'golfen = golf spelen', es: 'jugar al golf' },
            { nl: 'basketballen = basketbal spelen', es: 'jugar al baloncesto' },
          ],
        },
        {
          heading: '🧩 Del sustantivo al verbo',
          body: 'Muchos verbos de hobbies se forman con el sustantivo **+ -en**.',
          items: [
            { nl: 'de fitness → fitnessen', es: 'hacer fitness' },
            { nl: 'de puzzel → puzzelen', es: 'hacer puzles' },
            { nl: 'de game → gamen', es: 'jugar a videojuegos' },
          ],
        },
        {
          heading: '⚠️ Las excepciones: varias palabras',
          body: 'No todo se convierte en un verbo. Estas actividades se dicen con una **combinación** de palabras.',
          items: [
            { nl: 'naar de sportschool gaan', es: 'ir al gimnasio' },
            { nl: "video's maken", es: 'hacer vídeos' },
            { nl: 'vogels spotten', es: 'observar aves' },
            { nl: 'stenen verzamelen', es: 'coleccionar piedras' },
          ],
        },
        {
          heading: '🎨 Más cosas que hace la gente',
          items: [
            { nl: 'Ik werk in de tuin.', es: 'Trabajo en el jardín.' },
            { nl: 'Ik ga winkelen.', es: 'Voy de compras.' },
            { nl: 'Ik speel padel.', es: 'Juego al pádel.' },
            { nl: 'Ik teken.', es: 'Dibujo.' },
            { nl: 'Ik schrijf in mijn dagboek.', es: 'Escribo en mi diario.' },
            { nl: 'Ik bezoek musea.', es: 'Visito museos. (musea = plural de museum)' },
            { nl: 'Ik zing in een koor.', es: 'Canto en un coro.' },
            { nl: 'Ik ben vrijwilliger.', es: 'Soy voluntario/a.' },
          ],
        },
        {
          heading: '🗣️ Cuéntalo: el verbo va segundo',
          body: 'Si la frase empieza por otra cosa (un momento, un sitio), el verbo sigue en la **segunda posición** y **ik** va detrás: **In mijn vrije tijd wandel ik graag.**',
          items: [
            { nl: 'In mijn vrije tijd wandel ik graag buiten.', es: 'En mi tiempo libre me gusta pasear al aire libre.' },
            { nl: "'s Avonds lees ik vaak een boek.", es: 'Por la noche leo a menudo un libro.' },
            { nl: 'Hoe vaak doe je dat?', es: '¿Con qué frecuencia lo haces?' },
            { nl: 'Met wie doe je dat?', es: '¿Con quién lo haces?' },
            { nl: 'Waar doe je dat?', es: '¿Dónde lo haces?' },
            { nl: 'Waarom vind je dat leuk?', es: '¿Por qué te gusta?' },
          ],
        },
      ],
      tip: 'Para contestar sin bloquearte, usa siempre el mismo esquema: qué haces, cada cuánto, con quién y dónde. **Ik ga sporten. Drie keer per week, alleen, in de sportschool.**',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l1v-hobby', dutch: 'de hobby', spanish: 'el pasatiempo, la afición', article: 'de', emoji: '🎨', color: '#1D0084', exampleNl: "Ik heb veel hobby's.", exampleEs: 'Tengo muchos hobbies.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l1v-vrijetijd', dutch: 'de vrije tijd', spanish: 'el tiempo libre', article: 'de', emoji: '🛋️', color: '#025dc7', exampleNl: 'Wat doe je in je vrije tijd?', exampleEs: '¿Qué haces en tu tiempo libre?', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l1v-sporten', dutch: 'sporten', spanish: 'hacer deporte', article: null, emoji: '🤸', color: '#4da3ff', exampleNl: 'Ik sport drie keer per week.', exampleEs: 'Hago deporte tres veces por semana.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-fietsen', dutch: 'fietsen', spanish: 'ir en bici', article: null, emoji: '🚴', color: '#1D0084', exampleNl: 'Op zondag fiets ik met mijn vrienden.', exampleEs: 'Los domingos voy en bici con mis amigos.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-wandelen', dutch: 'wandelen', spanish: 'caminar, pasear', article: null, emoji: '🚶', color: '#025dc7', exampleNl: 'In mijn vrije tijd wandel ik graag buiten.', exampleEs: 'En mi tiempo libre me gusta pasear al aire libre.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-rennen', dutch: 'rennen', spanish: 'correr', article: null, emoji: '🏃', color: '#4da3ff', exampleNl: 'Ik ren elke ochtend in het park.', exampleEs: 'Corro todas las mañanas en el parque.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-hiken', dutch: 'hiken', spanish: 'hacer senderismo', article: null, emoji: '🥾', color: '#1D0084', exampleNl: 'In de zomer hike ik in de bergen.', exampleEs: 'En verano hago senderismo en la montaña.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-voetballen', dutch: 'voetballen', spanish: 'jugar al fútbol', article: null, emoji: '⚽', color: '#025dc7', exampleNl: 'Op zaterdag voetbal ik met mijn vrienden.', exampleEs: 'Los sábados juego al fútbol con mis amigos.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-tennissen', dutch: 'tennissen', spanish: 'jugar al tenis', article: null, emoji: '🎾', color: '#4da3ff', exampleNl: 'Mijn vader speelt elke week tennis.', exampleEs: 'Mi padre juega al tenis todas las semanas.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-golfen', dutch: 'golfen', spanish: 'jugar al golf', article: null, emoji: '⛳', color: '#1D0084', exampleNl: 'Mijn opa golft op vrijdag.', exampleEs: 'Mi abuelo juega al golf los viernes.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-basketballen', dutch: 'basketballen', spanish: 'jugar al baloncesto', article: null, emoji: '🏀', color: '#025dc7', exampleNl: 'Na school basketballen de kinderen.', exampleEs: 'Después del colegio los niños juegan al baloncesto.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-padel', dutch: 'padel spelen', spanish: 'jugar al pádel', article: null, emoji: '🏓', color: '#4da3ff', exampleNl: 'Ik speel padel met mijn zus.', exampleEs: 'Juego al pádel con mi hermana.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-sportschool', dutch: 'naar de sportschool gaan', spanish: 'ir al gimnasio', article: null, emoji: '🏋️', color: '#1D0084', exampleNl: 'Na het werk ga ik naar de sportschool.', exampleEs: 'Después del trabajo voy al gimnasio.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-fitnessen', dutch: 'fitnessen', spanish: 'hacer fitness', article: null, emoji: '💪', color: '#025dc7', exampleNl: 'Ik fitness twee keer per week.', exampleEs: 'Hago fitness dos veces por semana.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l1v-puzzelen', dutch: 'puzzelen', spanish: 'hacer puzles', article: null, emoji: '🧩', color: '#4da3ff', exampleNl: 'Mijn oma puzzelt elke avond.', exampleEs: 'Mi abuela hace puzles todas las noches.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-gamen', dutch: 'gamen', spanish: 'jugar a videojuegos', article: null, emoji: '🎮', color: '#1D0084', exampleNl: 'Na school game ik soms op mijn computer.', exampleEs: 'Después del colegio a veces juego en el ordenador.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-tekenen', dutch: 'tekenen', spanish: 'dibujar', article: null, emoji: '✏️', color: '#025dc7', exampleNl: 'Op woensdag teken ik in het park.', exampleEs: 'Los miércoles dibujo en el parque.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-koken', dutch: 'koken', spanish: 'cocinar', article: null, emoji: '🍳', color: '#4da3ff', exampleNl: 'Als ik honger heb, kook ik iets lekkers.', exampleEs: 'Cuando tengo hambre, cocino algo rico.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-lezen', dutch: 'lezen', spanish: 'leer', article: null, emoji: '📖', color: '#1D0084', exampleNl: "'s Avonds lees ik vaak een boek.", exampleEs: 'Por la noche leo a menudo un libro.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-muziek', dutch: 'naar muziek luisteren', spanish: 'escuchar música', article: null, emoji: '🎧', color: '#025dc7', exampleNl: 'Als ik wil ontspannen, luister ik naar muziek.', exampleEs: 'Cuando quiero relajarme, escucho música.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-winkelen', dutch: 'winkelen', spanish: 'ir de compras', article: null, emoji: '🛍️', color: '#4da3ff', exampleNl: 'Op zaterdag ga ik winkelen in de stad.', exampleEs: 'Los sábados me voy de compras al centro.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-tuin', dutch: 'in de tuin werken', spanish: 'trabajar en el jardín', article: null, emoji: '🌱', color: '#1D0084', exampleNl: 'In het voorjaar werk ik veel in de tuin.', exampleEs: 'En primavera trabajo mucho en el jardín.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-videos', dutch: "video's maken", spanish: 'hacer vídeos', article: null, emoji: '🎥', color: '#025dc7', exampleNl: "Mijn dochter maakt video's over koken.", exampleEs: 'Mi hija hace vídeos de cocina.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-vogels', dutch: 'vogels spotten', spanish: 'observar aves', article: null, emoji: '🐦', color: '#4da3ff', exampleNl: 'Op zondag gaat mijn buurman vogels spotten.', exampleEs: 'Los domingos mi vecino va a observar aves.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-stenen', dutch: 'stenen verzamelen', spanish: 'coleccionar piedras', article: null, emoji: '🪨', color: '#1D0084', exampleNl: 'Mijn zoon verzamelt stenen op het strand.', exampleEs: 'Mi hijo colecciona piedras en la playa.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-dagboek', dutch: 'het dagboek', spanish: 'el diario', article: 'het', emoji: '📓', color: '#025dc7', exampleNl: 'Ik schrijf elke avond in mijn dagboek.', exampleEs: 'Escribo todas las noches en mi diario.', category: 'thuis', difficulty: 'A1' },
        { id: 'm5l1v-museum', dutch: 'het museum', spanish: 'el museo (plural: musea)', article: 'het', emoji: '🖼️', color: '#4da3ff', exampleNl: 'In het weekend bezoek ik graag musea.', exampleEs: 'El fin de semana me gusta visitar museos.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-koor', dutch: 'het koor', spanish: 'el coro', article: 'het', emoji: '🎤', color: '#1D0084', exampleNl: 'Ik zing in een koor.', exampleEs: 'Canto en un coro.', category: 'buiten', difficulty: 'A1' },
        { id: 'm5l1v-vrijwilliger', dutch: 'de vrijwilliger', spanish: 'el voluntario, la voluntaria', article: 'de', emoji: '🤝', color: '#025dc7', exampleNl: 'Mijn moeder is vrijwilliger in het ziekenhuis.', exampleEs: 'Mi madre es voluntaria en el hospital.', category: 'buiten', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l1f-1', dutch: 'Wat doe je in je vrije tijd?', spanish: '¿Qué haces en tu tiempo libre?' },
        { id: 'm5l1f-2', dutch: 'Wat doe je in het weekend?', spanish: '¿Qué haces el fin de semana?' },
        { id: 'm5l1f-3', dutch: 'Wat doe je na het werk?', spanish: '¿Qué haces después del trabajo?' },
        { id: 'm5l1f-4', dutch: 'In mijn vrije tijd wandel ik graag.', spanish: 'En mi tiempo libre me gusta pasear.' },
        { id: 'm5l1f-5', dutch: 'Ik sport drie keer per week.', spanish: 'Hago deporte tres veces por semana.' },
        { id: 'm5l1f-6', dutch: 'Op zaterdag voetbal ik met mijn vrienden.', spanish: 'Los sábados juego al fútbol con mis amigos.' },
        { id: 'm5l1f-7', dutch: 'Na het werk ga ik naar de sportschool.', spanish: 'Después del trabajo voy al gimnasio.' },
        { id: 'm5l1f-8', dutch: "'s Avonds lees ik vaak een boek.", spanish: 'Por la noche leo a menudo un libro.' },
        { id: 'm5l1f-9', dutch: 'Ik zing in een koor.', spanish: 'Canto en un coro.' },
        { id: 'm5l1f-10', dutch: 'Ik ben vrijwilliger.', spanish: 'Soy voluntario.' },
        { id: 'm5l1f-11', dutch: 'Hoe vaak doe je dat?', spanish: '¿Con qué frecuencia lo haces?' },
        { id: 'm5l1f-12', dutch: 'Met wie doe je dat?', spanish: '¿Con quién lo haces?' },
        { id: 'm5l1f-13', dutch: 'Waar doe je dat?', spanish: '¿Dónde lo haces?' },
        { id: 'm5l1f-14', dutch: 'Waarom vind je dat leuk?', spanish: '¿Por qué te gusta?' },
        { id: 'm5l1f-15', dutch: 'Ik ga alleen, in mijn eentje.', spanish: 'Voy solo, por mi cuenta.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Het programma van het buurthuis',
      textNl: `Buurthuis De Linde

Buurthuis De Linde in Utrecht heeft deze herfst zes activiteiten voor de buurt. Iedereen mag meedoen.

Wandelen
Op zaterdag wandelt een groep door het park. De wandeling begint om negen uur bij de ingang van het buurthuis en duurt twee uur. Wandelen is gratis.

Zingen
Het koor zingt elke dinsdagavond van half acht tot half tien. Ervaring is niet nodig. Een maand zingen kost tien euro.

Tekenen
Op woensdagmiddag kun je van twee tot vier uur tekenen. Papier en potloden liggen klaar. Een les kost vijf euro.

Gamen
Op vrijdag gamen jongeren van twaalf tot achttien jaar in de grote zaal. Volwassenen mogen niet meedoen.

Padel
Het buurthuis heeft geen padelbaan. Daarom fietst de groep op zondag samen naar de sportschool. Daar speelt de groep van tien tot twaalf uur. Een uur padel kost acht euro per persoon.

Vrijwilligers gezocht
Het buurthuis zoekt nog vrijwilligers voor de koffie en de thee. Wil je helpen? Kom dan op maandag langs.`,
      textEs: `Centro vecinal De Linde

El centro vecinal De Linde de Utrecht tiene este otoño seis actividades para el barrio. Puede participar todo el mundo.

Pasear
Los sábados un grupo pasea por el parque. El paseo empieza a las nueve en la entrada del centro y dura dos horas. Pasear es gratis.

Cantar
El coro canta todos los martes por la noche de siete y media a nueve y media. No hace falta experiencia. Un mes de coro cuesta diez euros.

Dibujar
Los miércoles por la tarde puedes dibujar de dos a cuatro. El papel y los lápices ya están preparados. Una clase cuesta cinco euros.

Videojuegos
Los viernes los jóvenes de doce a dieciocho años juegan a videojuegos en la sala grande. Los adultos no pueden participar.

Pádel
El centro vecinal no tiene pista de pádel. Por eso el grupo va los domingos en bici al gimnasio. Allí el grupo juega de diez a doce. Una hora de pádel cuesta ocho euros por persona.

Se buscan voluntarios
El centro vecinal todavía busca voluntarios para el café y el té. ¿Quieres ayudar? Pásate entonces el lunes.`,
      exercises: [
        { id: 'm5l1lz-1', type: 'multiple_choice', prompt: '¿Qué día es el paseo por el parque?', options: ['El sábado', 'El domingo', 'El martes', 'El miércoles'], correctAnswer: 'El sábado', explanation: '"Op zaterdag wandelt een groep door het park."' },
        { id: 'm5l1lz-2', type: 'multiple_choice', prompt: '¿A qué hora empieza el paseo?', options: ['A las nueve', 'A las diez', 'A las siete y media', 'A las dos'], correctAnswer: 'A las nueve', explanation: '"De wandeling begint om negen uur."' },
        { id: 'm5l1lz-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta un mes de coro?', options: ['Diez euros', 'Cinco euros', 'Ocho euros', 'Nada, es gratis'], correctAnswer: 'Diez euros', explanation: '"Een maand zingen kost tien euro." Lo gratis es el paseo.' },
        { id: 'm5l1lz-4', type: 'true_false', prompt: 'El centro vecinal tiene su propia pista de pádel.', correctAnswer: 'falso', explanation: '"Het buurthuis heeft geen padelbaan." Por eso van en bici al gimnasio.' },
        { id: 'm5l1lz-5', type: 'multiple_choice', prompt: '¿Quién puede jugar a videojuegos el viernes?', options: ['Los jóvenes de 12 a 18 años', 'Todo el mundo', 'Solo los adultos', 'Los voluntarios'], correctAnswer: 'Los jóvenes de 12 a 18 años', explanation: '"Jongeren van twaalf tot achttien jaar. Volwassenen mogen niet meedoen."' },
        { id: 'm5l1lz-6', type: 'multiple_choice', prompt: '¿Cómo va el grupo de pádel al gimnasio?', options: ['En bici', 'En autobús', 'Andando', 'En coche'], correctAnswer: 'En bici', explanation: '"De groep fietst op zondag samen naar de sportschool."' },
        { id: 'm5l1lz-7', type: 'fill_blank', prompt: 'Het koor ___ elke dinsdagavond. (zingen)', correctAnswer: 'zingt', hint: '"het koor" es una sola cosa: como hij/zij', explanation: 'Con hij, zij o una cosa en singular: raíz + t. Het koor zingt.' },
        { id: 'm5l1lz-8', type: 'multiple_choice', prompt: '¿Para qué busca voluntarios el centro?', options: ['Para el café y el té', 'Para el coro', 'Para el paseo', 'Para limpiar la sala'], correctAnswer: 'Para el café y el té', explanation: '"vrijwilligers voor de koffie en de thee".' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d1',
        title: 'Gesprek – Wat doe jij dit weekend?',
        context: 'Es viernes por la tarde. David y su compañera Sara recogen sus cosas en el trabajo y hablan de sus planes para el fin de semana.',
        lines: [
          { id: 'm5d1-1', speaker: 'Sara', dutch: 'Hé David, wat doe jij dit weekend?', spanish: 'Oye David, ¿qué haces este fin de semana?' },
          { id: 'm5d1-2', speaker: 'David', dutch: 'Zaterdag ga ik met Anna fietsen. We fietsen samen naar Haarlem.', spanish: 'El sábado voy en bici con Anna. Vamos juntos en bici hasta Haarlem.' },
          { id: 'm5d1-3', speaker: 'Sara', dutch: 'Naar Haarlem? Dat is ver!', spanish: '¿Hasta Haarlem? ¡Eso está lejos!' },
          { id: 'm5d1-4', speaker: 'David', dutch: 'Het is vijfentwintig kilometer. En jij? Wat doe jij in je vrije tijd?', spanish: 'Son veinticinco kilómetros. ¿Y tú? ¿Qué haces en tu tiempo libre?' },
          { id: 'm5d1-5', speaker: 'Sara', dutch: 'Ik zing in een koor, op dinsdag en op zondag.', spanish: 'Canto en un coro, los martes y los domingos.' },
          { id: 'm5d1-6', speaker: 'David', dutch: 'Wat leuk! Zing je al lang?', spanish: '¡Qué bien! ¿Llevas mucho tiempo cantando?' },
          { id: 'm5d1-7', speaker: 'Sara', dutch: 'Al drie jaar. En op zaterdag speel ik padel met mijn zus.', spanish: 'Ya tres años. Y los sábados juego al pádel con mi hermana.' },
          { id: 'm5d1-8', speaker: 'David', dutch: 'Ik sport bijna nooit. Ik game veel, vooral in de winter.', spanish: 'Yo casi nunca hago deporte. Juego mucho a videojuegos, sobre todo en invierno.' },
          { id: 'm5d1-9', speaker: 'Sara', dutch: 'Gamen is ook een hobby, hoor!', spanish: '¡Jugar a videojuegos también es un hobby, eh!' },
          { id: 'm5d1-10', speaker: 'David', dutch: 'Dat is waar. Maar op zondag ga ik ook wandelen in het bos.', spanish: 'Es verdad. Pero el domingo también voy a pasear por el bosque.' },
          { id: 'm5d1-11', speaker: 'Sara', dutch: 'Fijn weekend, David. Tot maandag!', spanish: 'Buen fin de semana, David. ¡Hasta el lunes!' },
        ],
      },
      exercises: [
        { id: 'm5d1q-1', type: 'multiple_choice', prompt: '¿Qué hace David el sábado?', options: ['Va en bici con Anna hasta Haarlem', 'Juega al pádel con Sara', 'Canta en un coro', 'Se queda en casa jugando'], correctAnswer: 'Va en bici con Anna hasta Haarlem', explanation: '"Zaterdag ga ik met Anna fietsen. We fietsen samen naar Haarlem."' },
        { id: 'm5d1q-2', type: 'multiple_choice', prompt: '¿Cuántos kilómetros hay hasta Haarlem?', options: ['25', '52', '15', '35'], correctAnswer: '25', explanation: '"vijfentwintig kilometer": primero la unidad (vijf), luego la decena (twintig).' },
        { id: 'm5d1q-3', type: 'multiple_choice', prompt: '¿Qué días canta Sara en el coro?', options: ['El martes y el domingo', 'El sábado y el domingo', 'Solo el martes', 'El lunes y el jueves'], correctAnswer: 'El martes y el domingo', explanation: '"op dinsdag en op zondag".' },
        { id: 'm5d1q-4', type: 'multiple_choice', prompt: '¿Cuánto tiempo lleva Sara cantando?', options: ['Tres años', 'Tres meses', 'Trece años', 'Un año'], correctAnswer: 'Tres años', explanation: '"Al drie jaar."' },
        { id: 'm5d1q-5', type: 'multiple_choice', prompt: '¿Con quién juega Sara al pádel?', options: ['Con su hermana', 'Con David', 'Con su madre', 'Con el coro'], correctAnswer: 'Con su hermana', explanation: '"met mijn zus".' },
        { id: 'm5d1q-6', type: 'true_false', prompt: 'David hace mucho deporte.', correctAnswer: 'falso', explanation: '"Ik sport bijna nooit" = casi nunca hago deporte.' },
        { id: 'm5d1q-7', type: 'multiple_choice', prompt: '¿Qué hace David el domingo?', options: ['Pasea por el bosque', 'Juega al fútbol', 'Va al gimnasio', 'Visita un museo'], correctAnswer: 'Pasea por el bosque', explanation: '"op zondag ga ik ook wandelen in het bos".' },
        { id: 'm5d1q-8', type: 'fill_blank', prompt: 'Ik ___ in een koor. (zingen)', correctAnswer: 'zing', hint: 'con ik, el verbo pierde la terminación', explanation: 'Ik zing: la raíz del verbo, sin -en.' },
      ],
    },
    {
      // Spreken: los hobbies se dibujan bien, así que la mayoría van de oído
      // al dibujo. Cada ronda, cuatro dibujos distintos y del mismo tipo.
      type: 'spreken',
      title: 'Wat doe je in je vrije tijd?',
      intro: 'Escucha la palabra y toca el dibujo. Al final, tres situaciones: elige lo que dirías.',
      exercises: [
        { id: 'm5l1sp-1', type: 'listen_choose_image', prompt: 'fietsen (ir en bici)', promptNl: 'fietsen', options: ['fietsen', 'wandelen', 'rennen', 'hiken'], optionImages: ['🚴', '🚶', '🏃', '🥾'], correctAnswer: 'fietsen' },
        { id: 'm5l1sp-2', type: 'listen_choose_image', prompt: 'tennissen (jugar al tenis)', promptNl: 'tennissen', options: ['tennissen', 'voetballen', 'basketballen', 'golfen'], optionImages: ['🎾', '⚽', '🏀', '⛳'], correctAnswer: 'tennissen' },
        { id: 'm5l1sp-3', type: 'listen_choose_image', prompt: 'tekenen (dibujar)', promptNl: 'tekenen', options: ['tekenen', 'lezen', 'koken', 'gamen'], optionImages: ['✏️', '📖', '🍳', '🎮'], correctAnswer: 'tekenen' },
        { id: 'm5l1sp-4', type: 'listen_choose_image', prompt: 'puzzelen (hacer puzles)', promptNl: 'puzzelen', options: ['puzzelen', 'gamen', 'winkelen', 'tekenen'], optionImages: ['🧩', '🎮', '🛍️', '✏️'], correctAnswer: 'puzzelen' },
        { id: 'm5l1sp-5', type: 'listen_choose_image', prompt: 'naar muziek luisteren (escuchar música)', promptNl: 'naar muziek luisteren', options: ['naar muziek luisteren', 'in een koor zingen', 'lezen', 'koken'], optionImages: ['🎧', '🎤', '📖', '🍳'], correctAnswer: 'naar muziek luisteren' },
        { id: 'm5l1sp-6', type: 'listen_choose_image', prompt: 'rennen (correr)', promptNl: 'rennen', options: ['rennen', 'wandelen', 'fietsen', 'golfen'], optionImages: ['🏃', '🚶', '🚴', '⛳'], correctAnswer: 'rennen' },
        { id: 'm5l1sp-7', type: 'listen_choose_image', prompt: 'vogels spotten (observar aves)', promptNl: 'vogels spotten', options: ['vogels spotten', 'stenen verzamelen', "video's maken", 'in de tuin werken'], optionImages: ['🐦', '🪨', '🎥', '🌱'], correctAnswer: 'vogels spotten' },
        { id: 'm5l1sp-8', type: 'listen_choose_image', prompt: 'winkelen (ir de compras)', promptNl: 'winkelen', options: ['winkelen', 'koken', 'tekenen', 'lezen'], optionImages: ['🛍️', '🍳', '✏️', '📖'], correctAnswer: 'winkelen' },
        { id: 'm5l1sp-9', type: 'listen_choose_image', prompt: 'basketballen (jugar al baloncesto)', promptNl: 'basketballen', options: ['basketballen', 'voetballen', 'padel spelen', 'golfen'], optionImages: ['🏀', '⚽', '🏓', '⛳'], correctAnswer: 'basketballen' },
        { id: 'm5l1sp-10', type: 'listen_choose_image', prompt: 'hiken (hacer senderismo)', promptNl: 'hiken', options: ['hiken', 'wandelen', 'fietsen', 'rennen'], optionImages: ['🥾', '🚶', '🚴', '🏃'], correctAnswer: 'hiken' },
        { id: 'm5l1sp-11', type: 'spreken_choose', promptNl: 'Je collega vraagt wat je in je vrije tijd doet. Je wandelt graag.', prompt: 'Un compañero te pregunta qué haces en tu tiempo libre. A ti te gusta pasear.', options: ['In mijn vrije tijd wandel ik graag.', 'In mijn vrije tijd werk ik graag.', 'In mijn vrije tijd kook ik graag.'], correctAnswer: 'In mijn vrije tijd wandel ik graag.', explanation: 'Wandelen = pasear. Y el verbo va segundo: In mijn vrije tijd WANDEL ik graag.' },
        { id: 'm5l1sp-12', type: 'spreken_choose', promptNl: 'Hoe vaak ga je naar de sportschool? Je gaat drie keer per week.', prompt: 'Te preguntan cada cuánto vas al gimnasio. Vas tres veces por semana.', options: ['Drie keer per week.', 'Dertien keer per week.', 'Drie keer per maand.'], correctAnswer: 'Drie keer per week.', explanation: 'Drie = tres, dertien = trece. Per week = por semana, per maand = al mes.' },
        { id: 'm5l1sp-13', type: 'spreken_choose', promptNl: 'Je wilt weten wat je buurvrouw in het weekend doet.', prompt: 'Quieres saber qué hace tu vecina el fin de semana.', options: ['Wat doe je in het weekend?', 'Wat doe je na het werk?', 'Waar woon je?'], correctAnswer: 'Wat doe je in het weekend?', explanation: 'In het weekend = el fin de semana. Na het werk = después del trabajo.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l1e-1', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "vogels spotten"', options: ['observar aves', 'coleccionar piedras', 'hacer vídeos', 'trabajar en el jardín'], correctAnswer: 'observar aves' },
        { id: 'm5l1e-2', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "stenen verzamelen"', options: ['coleccionar piedras', 'observar aves', 'ir de compras', 'hacer puzles'], correctAnswer: 'coleccionar piedras' },
        { id: 'm5l1e-3', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik wandel graag in het park"', options: ['Me', 'gusta', 'pasear', 'en', 'el', 'parque', 'correr', 'jardín'], correctAnswer: 'Me gusta pasear en el parque' },
        { id: 'm5l1e-4', type: 'listen_translate', prompt: 'Escucha y traduce: "Hij speelt op zaterdag voetbal"', options: ['Él', 'juega', 'al', 'fútbol', 'los', 'sábados', 'tenis', 'domingos'], correctAnswer: 'Él juega al fútbol los sábados' },
        { id: 'm5l1e-5', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij zingen in een koor"', options: ['Nosotros', 'cantamos', 'en', 'un', 'coro', 'bailamos', 'equipo'], correctAnswer: 'Nosotros cantamos en un coro' },
        { id: 'm5l1e-6', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn zus is vrijwilliger"', options: ['Mi', 'hermana', 'es', 'voluntaria', 'hermano', 'profesora'], correctAnswer: 'Mi hermana es voluntaria' },
        { id: 'm5l1e-7', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik ga niet vaak naar de sportschool"', options: ['No', 'voy', 'a', 'menudo', 'al', 'gimnasio', 'siempre', 'parque'], correctAnswer: 'No voy a menudo al gimnasio' },
        { id: 'm5l1e-8', type: 'multiple_choice', prompt: '¿Cuál es el plural de "de hobby"?', options: ["de hobby's", 'de hobbies', 'de hobbys', 'de hobbyen'], correctAnswer: "de hobby's", explanation: 'Termina en vocal, así que el plural lleva apóstrofo: hobby\'s.' },
        { id: 'm5l1e-9', type: 'fill_blank', prompt: 'Ik ___ elke ochtend in het park. (rennen)', correctAnswer: 'ren', hint: 'con ik, el verbo pierde -en; y una consonante doble al final se queda en una', explanation: 'rennen → ik ren. Al final de la palabra nunca se escribe una consonante doble.' },
        { id: 'm5l1e-10', type: 'fill_blank', prompt: 'Op zondag ___ ik met mijn vrienden. (fietsen)', correctAnswer: 'fiets', hint: 'ik + la raíz del verbo' },
        { id: 'm5l1e-11', type: 'fill_blank', prompt: 'In mijn vrije tijd ___ ik graag buiten. (wandelen)', correctAnswer: 'wandel', hint: 'el verbo va en segunda posición, conjugado con ik', explanation: 'In mijn vrije tijd WANDEL ik: la frase empieza por otra cosa, así que ik va detrás del verbo.' },
        { id: 'm5l1e-12', type: 'fill_blank', prompt: "'s Avonds ___ ik vaak een boek. (lezen)", correctAnswer: 'lees', hint: 'con ik; ojo, la vocal suena larga', explanation: 'lezen → ik lees. Para que la e siga sonando larga, se escribe doble.' },
        { id: 'm5l1e-13', type: 'fill_blank', prompt: 'Als ik honger heb, ___ ik iets lekkers. (koken)', correctAnswer: 'kook', hint: 'con ik; ojo, la vocal suena larga', explanation: 'koken → ik kook.' },
        { id: 'm5l1e-14', type: 'fill_blank', prompt: 'Na het werk ___ ik soms op mijn computer. (gamen)', correctAnswer: 'game', hint: 'con ik, quita la terminación del verbo', explanation: 'gamen → ik game. Se escribe como en inglés y se pronuncia igual.' },
        { id: 'm5l1e-15', type: 'multiple_choice', prompt: '"Voetballen" y "voetbal spelen"…', options: ['significan lo mismo', '"voetballen" es ver el fútbol en la tele', 'solo "voetballen" es correcto', 'solo "voetbal spelen" es correcto'], correctAnswer: 'significan lo mismo', explanation: 'Con los deportes de balón valen las dos formas: tennissen = tennis spelen, golfen = golf spelen.' },
        { id: 'm5l1e-16', type: 'multiple_choice', prompt: '¿Cuál de estas actividades NO se puede decir con un solo verbo?', options: ['naar de sportschool gaan', 'fitnessen', 'puzzelen', 'gamen'], correctAnswer: 'naar de sportschool gaan', explanation: 'Fitnessen, puzzelen y gamen salen del sustantivo + -en. Ir al gimnasio es una combinación de palabras.' },
        { id: 'm5l1e-17', type: 'odd_one_out', prompt: '¿Cuál no es un deporte?', options: ['puzzelen', 'voetballen', 'tennissen', 'golfen'], correctAnswer: 'puzzelen', explanation: 'Puzzelen = hacer puzles, en casa y sentado.' },
        { id: 'm5l1e-18', type: 'odd_one_out', prompt: '¿Cuál no se juega con una pelota?', options: ['hiken', 'basketballen', 'voetballen', 'tennissen'], correctAnswer: 'hiken', explanation: 'Hiken = hacer senderismo.' },
        { id: 'm5l1e-19', type: 'match_pairs', prompt: 'Une cada actividad con su traducción', correctAnswer: '', pairs: [
          { left: 'wandelen', right: 'pasear' },
          { left: 'rennen', right: 'correr' },
          { left: 'hiken', right: 'hacer senderismo' },
          { left: 'tekenen', right: 'dibujar' },
          { left: 'zingen', right: 'cantar' },
        ] },
        { id: 'm5l1e-20', type: 'match_pairs', prompt: 'Une cada frase con su traducción', correctAnswer: '', pairs: [
          { left: 'ik werk in de tuin', right: 'trabajo en el jardín' },
          { left: 'ik ga winkelen', right: 'voy de compras' },
          { left: 'ik bezoek musea', right: 'visito museos' },
          { left: 'ik ben vrijwilliger', right: 'soy voluntario' },
          { left: 'ik schrijf in mijn dagboek', right: 'escribo en mi diario' },
        ] },
        { id: 'm5l1e-21', type: 'emoji_choice', prompt: '¿Qué emoji representa "puzzelen"?', options: ['🧩', '🎮', '✏️', '📖'], correctAnswer: '🧩' },
        { id: 'm5l1e-22', type: 'emoji_choice', prompt: '¿Qué emoji representa "in de tuin werken"?', options: ['🌱', '🛍️', '🐦', '🎥'], correctAnswer: '🌱' },
        { id: 'm5l1e-23', type: 'emoji_choice', prompt: '¿Qué emoji representa "naar muziek luisteren"?', options: ['🎧', '🎤', '📓', '🎮'], correctAnswer: '🎧', explanation: '🎤 sería zingen (cantar).' },
        { id: 'm5l1e-24', type: 'letter_dash', prompt: 'Completa: "el voluntario"', correctAnswer: 'vrijwilliger', hint: 'de …' },
        { id: 'm5l1e-25', type: 'letter_dash', prompt: 'Completa: "el diario (donde escribes)"', correctAnswer: 'dagboek', hint: 'het …' },
        { id: 'm5l1e-26', type: 'word_scramble', prompt: '¿Cómo se dice "coleccionar"?', correctAnswer: 'verzamelen', hint: 'stenen ___ = coleccionar piedras' },
        { id: 'm5l1e-27', type: 'word_scramble', prompt: '¿Cómo se dice "hacer deporte"?', correctAnswer: 'sporten', hint: 'lo que haces en la sportschool' },
        { id: 'm5l1e-28', type: 'order_sentence', prompt: 'Ordena: "En mi tiempo libre me gusta pasear."', options: ['In', 'mijn', 'vrije', 'tijd', 'wandel', 'ik', 'graag'], correctAnswer: 'In mijn vrije tijd wandel ik graag' },
        { id: 'm5l1e-29', type: 'order_sentence', prompt: 'Ordena: "¿Qué haces el fin de semana?"', options: ['Wat', 'doe', 'je', 'in', 'het', 'weekend'], correctAnswer: 'Wat doe je in het weekend' },
        { id: 'm5l1e-30', type: 'order_sentence', prompt: 'Ordena: "Los sábados juego al fútbol con mis amigos."', options: ['Op', 'zaterdag', 'voetbal', 'ik', 'met', 'mijn', 'vrienden'], correctAnswer: 'Op zaterdag voetbal ik met mijn vrienden' },
        { id: 'm5l1e-31', type: 'write_answer', prompt: 'Escribe en neerlandés: "Hago deporte tres veces por semana"', correctAnswer: 'Ik sport drie keer per week', alsoAccept: ['Ik sport 3 keer per week', 'Drie keer per week sport ik'], hint: '"por semana" = per week' },
        { id: 'm5l1e-32', type: 'write_answer', prompt: 'Escribe en neerlandés: "¿Qué haces en tu tiempo libre?"', correctAnswer: 'Wat doe je in je vrije tijd', alsoAccept: ['Wat doe jij in je vrije tijd', 'Wat doe jij in jouw vrije tijd', 'Wat doe je in jouw vrije tijd'], hint: 'empieza por la palabra de "qué"' },
        { id: 'm5l1e-33', type: 'true_false', prompt: 'En "In mijn vrije tijd wandel ik graag", el verbo va al final de la frase.', correctAnswer: 'falso', explanation: 'El verbo conjugado va SEGUNDO. Como la frase empieza por "In mijn vrije tijd", ik va detrás del verbo.' },
        { id: 'm5l1e-34', type: 'true_false', prompt: '"Musea" es el plural de "museum".', correctAnswer: 'verdadero', explanation: 'Het museum → de musea. Ik bezoek graag musea.' },
        { id: 'm5l1e-35', type: 'multiple_choice', prompt: '¿Qué pregunta significa "¿Con quién lo haces?"?', options: ['Met wie doe je dat?', 'Waar doe je dat?', 'Hoe vaak doe je dat?', 'Waarom vind je dat leuk?'], correctAnswer: 'Met wie doe je dat?', explanation: 'Met wie = con quién. Waar = dónde. Hoe vaak = cada cuánto. Waarom = por qué.' },
        { id: 'm5l1e-36', type: 'multiple_choice', prompt: 'Te preguntan "Hoe vaak doe je dat?". ¿Qué respuesta encaja?', options: ['Drie keer per week.', 'In de sportschool.', 'Met mijn zus.', 'Omdat het leuk is.'], correctAnswer: 'Drie keer per week.', explanation: 'Hoe vaak pregunta cada cuánto: drie keer per week = tres veces por semana.' },
      ],
    },
    { type: 'review' },
  ],
};

const m5_les2: Lesson = {
  id: 'm5-les-2-meervoud',
  moduleId: 'vrije-tijd',
  title: 'Les 2 — Meervoud',
  subtitle: 'El plural: -en, -s y \'s',
  order: 2,
  learningObjective: 'Pasar cualquier palabra del singular al plural',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Van enkelvoud naar meervoud',
      intro: 'Del singular al plural. En neerlandés hay dos terminaciones principales, **-en** y **-s**, y unas pocas reglas para saber cuál toca y qué le pasa a la palabra al añadirla.',
      objectives: [
        'Saber cómo se forma el plural en neerlandés',
        'Reconocer y formar las variantes principales: -en, -s y \'s',
        'Formar frases cortas sobre hobbies con los plurales',
      ],
      sections: [
        {
          heading: '🔑 Dos opciones',
          body: 'La mayoría de las palabras hacen el plural con **-en**; otras, con **-s**. Y en plural el artículo **siempre es de**, también con las palabras de het.',
          items: [
            { nl: 'het boek → de boeken', es: 'el libro → los libros' },
            { nl: 'de film → de films', es: 'la película → las películas' },
            { nl: 'het huis → de huizen', es: 'la casa → las casas' },
          ],
        },
        {
          heading: '📚 + -en: la opción más frecuente',
          body: 'La ortografía cambia para que la vocal **siga sonando igual**. Vocal breve → se dobla la consonante. Vocal larga escrita con dos letras → cae una.',
          items: [
            { nl: 'boek → boeken · fiets → fietsen', es: 'normal: sin cambios' },
            { nl: 'bal → ballen · mes → messen', es: 'vocal breve: se dobla la consonante' },
            { nl: 'boot → boten · sloot → sloten', es: 'vocal larga: cae una vocal' },
          ],
        },
        {
          heading: '✉️ Cambio de letra: f → v y s → z',
          body: 'Solo cambia la letra del final. La v y la z suenan más suaves.',
          items: [
            { nl: 'brief → brieven · tarief → tarieven', es: 'f → v' },
            { nl: 'huis → huizen · kluis → kluizen', es: 's → z' },
          ],
        },
        {
          heading: '🎵 + -s: ¿qué palabras la llevan?',
          items: [
            { nl: 'kopje → kopjes · liedje → liedjes · rondje → rondjes', es: 'diminutivos en -je: siempre -s' },
            { nl: 'koerier → koeriers · sommelier → sommeliers', es: 'personas en -ier' },
            { nl: 'secretaresse → secretaresses · verpleegster → verpleegsters', es: 'femeninos en -e y -ster' },
            { nl: 'broer → broers · kok → koks', es: 'algunos masculinos' },
            { nl: 'film → films · computer → computers', es: 'palabras de otros idiomas' },
            { nl: 'tafel → tafels · komkommer → komkommers · bezem → bezems', es: 'terminadas en -el, -en, -er, -em' },
          ],
        },
        {
          heading: '📷 Termina en vocal → \'s',
          body: 'Si la palabra termina en **a, i, o, u, y** o **é**, el plural lleva apóstrofo.',
          items: [
            { nl: "hobby → hobby's", es: 'el hobby → los hobbies' },
            { nl: "foto → foto's", es: 'la foto → las fotos' },
            { nl: "taxi → taxi's", es: 'el taxi → los taxis' },
            { nl: "video → video's", es: 'el vídeo → los vídeos' },
          ],
        },
        {
          heading: '⚠️ Irregulares: hay que memorizarlos',
          items: [
            { nl: 'dag → dagen · weg → wegen · slot → sloten', es: 'la vocal se alarga' },
            { nl: 'lid → leden · stad → steden', es: 'la vocal cambia' },
            { nl: 'kind → kinderen · ei → eieren', es: 'plural en -eren' },
          ],
        },
      ],
      tip: 'Antes de escribir el plural, **di la palabra en voz alta**. Si la vocal es corta (bal), la consonante se dobla para que siga corta: ballen. Si es larga (boot), basta una vocal: boten.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l2v-boek', dutch: 'het boek, de boeken', spanish: 'el libro, los libros', article: 'het', emoji: '📚', color: '#1D0084', exampleNl: 'Ik lees veel boeken.', exampleEs: 'Leo muchos libros.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-film', dutch: 'de film, de films', spanish: 'la película, las películas', article: 'de', emoji: '🎬', color: '#025dc7', exampleNl: 'In mijn vrije tijd kijk ik veel films.', exampleEs: 'En mi tiempo libre veo muchas películas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-fiets', dutch: 'de fiets, de fietsen', spanish: 'la bici, las bicis', article: 'de', emoji: '🚲', color: '#4da3ff', exampleNl: 'Wij hebben drie fietsen.', exampleEs: 'Tenemos tres bicis.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-bal', dutch: 'de bal, de ballen', spanish: 'la pelota, las pelotas', article: 'de', emoji: '⚽', color: '#1D0084', exampleNl: 'De kinderen spelen met twee ballen.', exampleEs: 'Los niños juegan con dos pelotas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-boot', dutch: 'de boot, de boten', spanish: 'el barco, los barcos', article: 'de', emoji: '⛵', color: '#025dc7', exampleNl: 'In de zomer varen er veel boten op het meer.', exampleEs: 'En verano navegan muchos barcos por el lago.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-brief', dutch: 'de brief, de brieven', spanish: 'la carta, las cartas', article: 'de', emoji: '✉️', color: '#4da3ff', exampleNl: 'Mijn oma schrijft nog brieven.', exampleEs: 'Mi abuela todavía escribe cartas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-huis', dutch: 'het huis, de huizen', spanish: 'la casa, las casas', article: 'het', emoji: '🏠', color: '#1D0084', exampleNl: 'In deze straat staan oude huizen.', exampleEs: 'En esta calle hay casas antiguas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-vraag', dutch: 'de vraag, de vragen', spanish: 'la pregunta, las preguntas', article: 'de', emoji: '❓', color: '#025dc7', exampleNl: 'Heb je nog vragen?', exampleEs: '¿Tienes más preguntas?', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-tekening', dutch: 'de tekening, de tekeningen', spanish: 'el dibujo, los dibujos', article: 'de', emoji: '🖍️', color: '#4da3ff', exampleNl: 'Mijn dochter maakt mooie tekeningen.', exampleEs: 'Mi hija hace dibujos bonitos.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-activiteit', dutch: 'de activiteit, de activiteiten', spanish: 'la actividad, las actividades', article: 'de', emoji: '📅', color: '#1D0084', exampleNl: 'Het buurthuis heeft leuke activiteiten.', exampleEs: 'El centro vecinal tiene actividades divertidas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-wandeling', dutch: 'de wandeling, de wandelingen', spanish: 'el paseo, los paseos', article: 'de', emoji: '🌲', color: '#025dc7', exampleNl: 'Ik maak lange wandelingen in het bos.', exampleEs: 'Doy paseos largos por el bosque.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-puzzel', dutch: 'de puzzel, de puzzels', spanish: 'el puzle, los puzles', article: 'de', emoji: '🧩', color: '#4da3ff', exampleNl: 'Mijn opa maakt graag puzzels.', exampleEs: 'A mi abuelo le gusta hacer puzles.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-liedje', dutch: 'het liedje, de liedjes', spanish: 'la canción, las canciones', article: 'het', emoji: '🎵', color: '#1D0084', exampleNl: 'In het koor zingen we Nederlandse liedjes.', exampleEs: 'En el coro cantamos canciones neerlandesas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-spelletje', dutch: 'het spelletje, de spelletjes', spanish: 'el juego, los juegos', article: 'het', emoji: '🎲', color: '#025dc7', exampleNl: 'Mijn kinderen spelen graag spelletjes.', exampleEs: 'A mis hijos les gusta jugar a juegos.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-computer', dutch: 'de computer, de computers', spanish: 'el ordenador, los ordenadores', article: 'de', emoji: '💻', color: '#4da3ff', exampleNl: 'In de bibliotheek staan acht computers.', exampleEs: 'En la biblioteca hay ocho ordenadores.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-foto', dutch: "de foto, de foto's", spanish: 'la foto, las fotos', article: 'de', emoji: '📷', color: '#1D0084', exampleNl: "Ik maak vaak leuke foto's.", exampleEs: 'A menudo hago fotos bonitas.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-video', dutch: "de video, de video's", spanish: 'el vídeo, los vídeos', article: 'de', emoji: '🎥', color: '#025dc7', exampleNl: "We maken samen kleine video's.", exampleEs: 'Hacemos juntos vídeos pequeños.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-dag', dutch: 'de dag, de dagen', spanish: 'el día, los días', article: 'de', emoji: '☀️', color: '#4da3ff', exampleNl: 'Ik sport drie dagen per week.', exampleEs: 'Hago deporte tres días por semana.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-stad', dutch: 'de stad, de steden', spanish: 'la ciudad, las ciudades', article: 'de', emoji: '🏙️', color: '#1D0084', exampleNl: 'Amsterdam en Utrecht zijn grote steden.', exampleEs: 'Ámsterdam y Utrecht son ciudades grandes.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-kind', dutch: 'het kind, de kinderen', spanish: 'el niño, los niños', article: 'het', emoji: '🧒', color: '#025dc7', exampleNl: 'De kinderen spelen in het park.', exampleEs: 'Los niños juegan en el parque.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-ei', dutch: 'het ei, de eieren', spanish: 'el huevo, los huevos', article: 'het', emoji: '🥚', color: '#4da3ff', exampleNl: 'Ik koop zes eieren.', exampleEs: 'Compro seis huevos.', category: 'meervoud', difficulty: 'A1' },
        { id: 'm5l2v-lid', dutch: 'het lid, de leden', spanish: 'el socio, los socios (de un club)', article: 'het', emoji: '🪪', color: '#1D0084', exampleNl: 'Het koor heeft veertig leden.', exampleEs: 'El coro tiene cuarenta miembros.', category: 'meervoud', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l2f-1', dutch: 'In mijn vrije tijd kijk ik veel films.', spanish: 'En mi tiempo libre veo muchas películas.' },
        { id: 'm5l2f-2', dutch: 'Mijn kinderen spelen graag spelletjes.', spanish: 'A mis hijos les gusta jugar a juegos.' },
        { id: 'm5l2f-3', dutch: "Ik maak vaak leuke foto's.", spanish: 'A menudo hago fotos bonitas.' },
        { id: 'm5l2f-4', dutch: "We maken samen kleine video's.", spanish: 'Hacemos juntos vídeos pequeños.' },
        { id: 'm5l2f-5', dutch: "'s Avonds luister ik naar podcasts.", spanish: 'Por la noche escucho pódcast.' },
        { id: 'm5l2f-6', dutch: 'Ik maak lange wandelingen in het bos.', spanish: 'Doy paseos largos por el bosque.' },
        { id: 'm5l2f-7', dutch: 'Wij hebben drie fietsen.', spanish: 'Tenemos tres bicis.' },
        { id: 'm5l2f-8', dutch: 'In de stad zijn veel musea.', spanish: 'En la ciudad hay muchos museos.' },
        { id: 'm5l2f-9', dutch: 'Hoeveel boeken lees je per jaar?', spanish: '¿Cuántos libros lees al año?' },
        { id: 'm5l2f-10', dutch: 'Het koor heeft veertig leden.', spanish: 'El coro tiene cuarenta miembros.' },
        { id: 'm5l2f-11', dutch: 'Ik koop zes eieren.', spanish: 'Compro seis huevos.' },
        { id: 'm5l2f-12', dutch: 'Heb je nog vragen?', spanish: '¿Tienes más preguntas?' },
      ],
    },
    {
      type: 'lezen',
      title: 'De bibliotheek van Zwolle',
      textNl: `De bibliotheek van Zwolle

In de bibliotheek van Zwolle staan meer dan honderdduizend boeken. Maar je kunt er nog veel meer lenen.

Boeken en tijdschriften
Met een pasje leen je tien boeken tegelijk. Je mag de boeken drie weken houden. Tijdschriften mag je maar een week houden.

Films en spellen
De bibliotheek heeft ook films en bordspellen. Een film leen je voor een week. Een bordspel mag je twee weken houden.

Voor kinderen
Kinderen tot achttien jaar betalen niets. Op woensdagmiddag leest een vrijwilliger verhalen voor aan kleine kinderen.

Computers
Op de eerste verdieping staan acht computers. Je mag een uur per dag gratis een computer gebruiken.

Prijs en openingstijden
Een pasje voor volwassenen kost zesenveertig euro per jaar. De bibliotheek is open van dinsdag tot en met zaterdag, van tien tot vijf uur. Op zondag en maandag is de bibliotheek dicht.`,
      textEs: `La biblioteca de Zwolle

En la biblioteca de Zwolle hay más de cien mil libros. Pero allí puedes tomar prestadas muchas más cosas.

Libros y revistas
Con un carné te llevas diez libros a la vez. Puedes quedarte los libros tres semanas. Las revistas solo puedes quedártelas una semana.

Películas y juegos
La biblioteca también tiene películas y juegos de mesa. Una película te la llevas una semana. Un juego de mesa puedes quedártelo dos semanas.

Para niños
Los menores de dieciocho años no pagan nada. Los miércoles por la tarde un voluntario lee cuentos a los niños pequeños.

Ordenadores
En el primer piso hay ocho ordenadores. Puedes usar gratis un ordenador una hora al día.

Precio y horario
Un carné para adultos cuesta cuarenta y seis euros al año. La biblioteca abre de martes a sábado, de diez a cinco. Los domingos y los lunes está cerrada.`,
      exercises: [
        { id: 'm5l2lz-1', type: 'multiple_choice', prompt: '¿Cuántos libros puedes llevarte a la vez?', options: ['Diez', 'Tres', 'Ocho', 'Dos'], correctAnswer: 'Diez', explanation: '"Met een pasje leen je tien boeken tegelijk."' },
        { id: 'm5l2lz-2', type: 'multiple_choice', prompt: '¿Cuánto tiempo puedes quedarte un libro?', options: ['Tres semanas', 'Una semana', 'Dos semanas', 'Un mes'], correctAnswer: 'Tres semanas', explanation: '"Je mag de boeken drie weken houden." Una semana es para las revistas y las películas.' },
        { id: 'm5l2lz-3', type: 'multiple_choice', prompt: '¿Cuánto paga un niño de diez años por el carné?', options: ['Nada', 'Cuarenta y seis euros', 'Diez euros', 'Un euro al mes'], correctAnswer: 'Nada', explanation: '"Kinderen tot achttien jaar betalen niets."' },
        { id: 'm5l2lz-4', type: 'true_false', prompt: 'La biblioteca abre los lunes.', correctAnswer: 'falso', explanation: '"Op zondag en maandag is de bibliotheek dicht."' },
        { id: 'm5l2lz-5', type: 'multiple_choice', prompt: '¿Cuántos ordenadores hay en el primer piso?', options: ['Ocho', 'Dieciocho', 'Diez', 'Cuatro'], correctAnswer: 'Ocho', explanation: '"Op de eerste verdieping staan acht computers."' },
        { id: 'm5l2lz-6', type: 'multiple_choice', prompt: '¿Cuánto cuesta al año el carné para adultos?', options: ['46 euros', '64 euros', '16 euros', '40 euros'], correctAnswer: '46 euros', explanation: '"zesenveertig euro": primero zes (6), luego veertig (40).' },
        { id: 'm5l2lz-7', type: 'multiple_choice', prompt: '¿Qué hace un voluntario los miércoles por la tarde?', options: ['Lee cuentos a niños pequeños', 'Enseña a usar el ordenador', 'Presta juegos de mesa', 'Hace el café'], correctAnswer: 'Lee cuentos a niños pequeños', explanation: '"leest een vrijwilliger verhalen voor aan kleine kinderen".' },
        { id: 'm5l2lz-8', type: 'fill_blank', prompt: 'In de bibliotheek staan meer dan honderdduizend ___. (boek)', correctAnswer: 'boeken', hint: 'el plural normal, sin cambios en la palabra', explanation: 'het boek → de boeken.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d2',
        title: 'Gesprek – Wat verkopen we op de rommelmarkt?',
        context: 'El sábado hay un mercadillo en el parque. Anna y David miran qué cosas de casa pueden vender.',
        lines: [
          { id: 'm5d2-1', speaker: 'Anna', dutch: 'David, zaterdag is de rommelmarkt in het park. Wat verkopen we?', spanish: 'David, el sábado es el mercadillo del parque. ¿Qué vendemos?' },
          { id: 'm5d2-2', speaker: 'David', dutch: 'Ik heb nog veel boeken. Wel dertig, denk ik.', spanish: 'Todavía tengo muchos libros. Unos treinta, creo.' },
          { id: 'm5d2-3', speaker: 'Anna', dutch: 'Dertig boeken! Hoeveel kost een boek dan?', spanish: '¡Treinta libros! ¿Y cuánto cuesta cada libro?' },
          { id: 'm5d2-4', speaker: 'David', dutch: 'Een euro per boek. En ik heb ook vier puzzels en twee spellen.', spanish: 'Un euro por libro. Y también tengo cuatro puzles y dos juegos.' },
          { id: 'm5d2-5', speaker: 'Anna', dutch: 'Ik verkoop mijn oude fiets. Ik heb nu twee fietsen, en dat is te veel.', spanish: 'Yo vendo mi bici vieja. Ahora tengo dos bicis, y son demasiadas.' },
          { id: 'm5d2-6', speaker: 'David', dutch: "Goed idee. En je cd's? Luister je daar nog naar?", spanish: 'Buena idea. ¿Y tus CD? ¿Todavía los escuchas?' },
          { id: 'm5d2-7', speaker: 'Anna', dutch: 'Nee, ik luister alleen nog naar muziek op mijn telefoon.', spanish: 'No, ahora solo escucho música en el móvil.' },
          { id: 'm5d2-8', speaker: 'David', dutch: "Hoeveel cd's heb je?", spanish: '¿Cuántos CD tienes?' },
          { id: 'm5d2-9', speaker: 'Anna', dutch: 'Ongeveer vijftig. Twee dozen vol.', spanish: 'Unos cincuenta. Dos cajas llenas.' },
          { id: 'm5d2-10', speaker: 'David', dutch: 'Dan hebben we drie dozen en een fiets. We hebben een auto nodig!', spanish: 'Entonces tenemos tres cajas y una bici. ¡Necesitamos un coche!' },
          { id: 'm5d2-11', speaker: 'Anna', dutch: 'Of twee bakfietsen. Dat is echt Nederlands.', spanish: 'O dos bicis de carga. Eso es muy neerlandés.' },
        ],
      },
      exercises: [
        { id: 'm5d2q-1', type: 'multiple_choice', prompt: '¿Cuándo es el mercadillo?', options: ['El sábado', 'El domingo', 'Hoy', 'El viernes'], correctAnswer: 'El sábado', explanation: '"zaterdag is de rommelmarkt in het park".' },
        { id: 'm5d2q-2', type: 'multiple_choice', prompt: '¿Cuántos libros tiene David?', options: ['Unos treinta', 'Unos trece', 'Cuatro', 'Cincuenta'], correctAnswer: 'Unos treinta', explanation: '"Wel dertig, denk ik."' },
        { id: 'm5d2q-3', type: 'multiple_choice', prompt: '¿Cuánto quiere cobrar David por cada libro?', options: ['Un euro', 'Dos euros', 'Cincuenta céntimos', 'Cinco euros'], correctAnswer: 'Un euro', explanation: '"Een euro per boek."' },
        { id: 'm5d2q-4', type: 'multiple_choice', prompt: '¿Qué vende Anna?', options: ['Su bici vieja y sus CD', 'Sus libros', 'Sus puzles', 'Su coche'], correctAnswer: 'Su bici vieja y sus CD', explanation: '"Ik verkoop mijn oude fiets" y tiene dos cajas de CD que ya no escucha.' },
        { id: 'm5d2q-5', type: 'true_false', prompt: 'Anna todavía escucha sus CD.', correctAnswer: 'falso', explanation: '"Ik luister alleen nog naar muziek op mijn telefoon."' },
        { id: 'm5d2q-6', type: 'multiple_choice', prompt: '¿Cuántos CD tiene Anna?', options: ['Unos cincuenta', 'Unos quince', 'Dos', 'Cien'], correctAnswer: 'Unos cincuenta', explanation: '"Ongeveer vijftig."' },
        { id: 'm5d2q-7', type: 'multiple_choice', prompt: '¿Cómo se escribe el plural de "cd"?', options: ["cd's", 'cds', 'cden', 'cd-en'], correctAnswer: "cd's", explanation: 'Cd es una abreviatura y suena terminada en vocal (cé-dé): plural con apóstrofo, como foto\'s.' },
        { id: 'm5d2q-8', type: 'fill_blank', prompt: 'Ik heb nu twee ___. (fiets)', correctAnswer: 'fietsen', hint: 'plural normal, sin cambios en la palabra', explanation: 'de fiets → de fietsen.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l2e-1', type: 'listen_and_choose', prompt: 'Escucha: ¿es singular o plural? "de boten"', options: ['plural', 'singular'], correctAnswer: 'plural', explanation: 'Boten es el plural de boot: cae una o, pero la vocal sigue sonando larga.' },
        { id: 'm5l2e-2', type: 'listen_and_choose', prompt: 'Escucha: ¿es singular o plural? "het huis"', options: ['singular', 'plural'], correctAnswer: 'singular', explanation: 'Con het siempre es singular. El plural es de huizen.' },
        { id: 'm5l2e-3', type: 'listen_and_choose', prompt: 'Escucha: ¿es singular o plural? "de steden"', options: ['plural', 'singular'], correctAnswer: 'plural', explanation: 'De stad → de steden: la vocal cambia.' },
        { id: 'm5l2e-4', type: 'listen_translate', prompt: 'Escucha y traduce: "De kinderen lezen boeken"', options: ['Los', 'niños', 'leen', 'libros', 'El', 'niño', 'lee', 'libro'], correctAnswer: 'Los niños leen libros' },
        { id: 'm5l2e-5', type: 'listen_translate', prompt: 'Escucha y traduce: "Wij hebben twee fietsen"', options: ['Nosotros', 'tenemos', 'dos', 'bicis', 'bici', 'tres', 'coches'], correctAnswer: 'Nosotros tenemos dos bicis' },
        { id: 'm5l2e-6', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik maak veel foto\'s"', options: ['Hago', 'muchas', 'fotos', 'pocas', 'foto', 'vídeos'], correctAnswer: 'Hago muchas fotos' },
        { id: 'm5l2e-7', type: 'listen_translate', prompt: 'Escucha y traduce: "In de stad zijn veel musea"', options: ['En', 'la', 'ciudad', 'hay', 'muchos', 'museos', 'museo', 'parques'], correctAnswer: 'En la ciudad hay muchos museos' },
        { id: 'm5l2e-8', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik koop zes eieren"', options: ['Compro', 'seis', 'huevos', 'diez', 'huevo', 'Vendo'], correctAnswer: 'Compro seis huevos' },
        { id: 'm5l2e-9', type: 'fill_blank', prompt: 'het gewicht → de ___', correctAnswer: 'gewichten', hint: 'plural normal: la palabra no cambia', explanation: 'het gewicht → de gewichten. En plural, siempre de.' },
        { id: 'm5l2e-10', type: 'fill_blank', prompt: 'de vraag → de ___', correctAnswer: 'vragen', hint: 'la vocal es larga: ¿hace falta escribirla doble en el plural?', explanation: 'vraag → vragen. Vra-gen: la sílaba termina en vocal y ya suena larga con una sola a.' },
        { id: 'm5l2e-11', type: 'fill_blank', prompt: 'de oefening → de ___', correctAnswer: 'oefeningen', hint: 'las palabras en -ing hacen el plural normal', explanation: 'oefening → oefeningen, como tekening → tekeningen.' },
        { id: 'm5l2e-12', type: 'fill_blank', prompt: 'de tuin → de ___', correctAnswer: 'tuinen', hint: 'plural normal' },
        { id: 'm5l2e-13', type: 'fill_blank', prompt: 'het project → de ___', correctAnswer: 'projecten', hint: 'plural normal; fíjate en el artículo del plural', explanation: 'het project → de projecten.' },
        { id: 'm5l2e-14', type: 'fill_blank', prompt: 'het huis → de ___', correctAnswer: 'huizen', hint: 'la última letra cambia', explanation: 's → z: huis → huizen.' },
        { id: 'm5l2e-15', type: 'fill_blank', prompt: 'In mijn vrije tijd kijk ik veel ___. (film)', correctAnswer: 'films', hint: 'palabra de otro idioma', explanation: 'film → films, como computer → computers.' },
        { id: 'm5l2e-16', type: 'fill_blank', prompt: 'Mijn kinderen spelen graag ___. (spelletje)', correctAnswer: 'spelletjes', hint: 'termina en -je', explanation: '¿Termina en -je? Siempre -s: spelletje → spelletjes.' },
        { id: 'm5l2e-17', type: 'fill_blank', prompt: 'Ik maak vaak leuke ___. (foto)', correctAnswer: "foto's", alsoAccept: ['foto’s'], hint: 'termina en vocal', explanation: "Termina en vocal → 's: foto → foto's." },
        { id: 'm5l2e-18', type: 'fill_blank', prompt: "'s Avonds luister ik naar verschillende ___. (podcast)", correctAnswer: 'podcasts', hint: 'palabra de otro idioma' },
        { id: 'm5l2e-19', type: 'multiple_choice', prompt: '¿Cuál es el plural de "de bal"?', options: ['ballen', 'balen', 'bals', "bal's"], correctAnswer: 'ballen', explanation: 'Vocal breve → se dobla la consonante para que siga breve: bal → ballen.' },
        { id: 'm5l2e-20', type: 'multiple_choice', prompt: '¿Cuál es el plural de "de boot"?', options: ['boten', 'booten', 'boots', 'botten'], correctAnswer: 'boten', explanation: 'Vocal larga → cae una vocal: boot → boten. Con "botten" la o sonaría corta.' },
        { id: 'm5l2e-21', type: 'multiple_choice', prompt: '¿Cuál es el plural de "de brief"?', options: ['brieven', 'briefen', 'briefs', 'brieffen'], correctAnswer: 'brieven', explanation: 'f → v: brief → brieven.' },
        { id: 'm5l2e-22', type: 'multiple_choice', prompt: '¿Cuál es el plural de "het kind"?', options: ['kinderen', 'kinden', 'kinds', 'kinders'], correctAnswer: 'kinderen', explanation: 'Irregular en -eren, como ei → eieren.' },
        { id: 'm5l2e-23', type: 'multiple_choice', prompt: '¿Qué artículo lleva el plural de "het huis"?', options: ['de', 'het', 'een', 'ninguno'], correctAnswer: 'de', explanation: 'En plural el artículo siempre es de: de huizen.' },
        { id: 'm5l2e-24', type: 'odd_one_out', prompt: '¿Cuál NO hace el plural con -s?', options: ['boek', 'liedje', 'computer', 'tafel'], correctAnswer: 'boek', explanation: 'boek → boeken. Liedjes, computers y tafels llevan -s.' },
        { id: 'm5l2e-25', type: 'odd_one_out', prompt: '¿Cuál hace el plural con apóstrofo?', options: ['taxi', 'film', 'broer', 'kok'], correctAnswer: 'taxi', explanation: "Termina en vocal: taxi → taxi's. Las otras: films, broers, koks." },
        { id: 'm5l2e-26', type: 'match_pairs', prompt: 'Une cada palabra con su plural', correctAnswer: '', pairs: [
          { left: 'dag', right: 'dagen' },
          { left: 'stad', right: 'steden' },
          { left: 'ei', right: 'eieren' },
          { left: 'lid', right: 'leden' },
          { left: 'huis', right: 'huizen' },
        ] },
        { id: 'm5l2e-27', type: 'true_false', prompt: 'Si una palabra termina en -je, el plural lleva siempre -s: kopje → kopjes.', correctAnswer: 'verdadero', explanation: 'Liedje → liedjes, rondje → rondjes, spelletje → spelletjes.' },
        { id: 'm5l2e-28', type: 'true_false', prompt: 'El plural de "het boek" es "het boeken".', correctAnswer: 'falso', explanation: 'En plural el artículo es siempre de: de boeken.' },
        { id: 'm5l2e-29', type: 'true_false', prompt: 'En "muren" se escribe una sola u, pero suena igual que en "muur".', correctAnswer: 'verdadero', explanation: 'Mu-ren: la sílaba termina en u, así que suena larga con una sola letra. Lo verás también en la lección 6.' },
        { id: 'm5l2e-30', type: 'write_answer', prompt: 'Escribe el plural de "de wandeling"', correctAnswer: 'wandelingen', alsoAccept: ['de wandelingen'], hint: 'como tekening y oefening' },
        { id: 'm5l2e-31', type: 'write_answer', prompt: 'Escribe el plural de "de puzzel"', correctAnswer: 'puzzels', alsoAccept: ['de puzzels'], hint: 'termina en -el' },
        { id: 'm5l2e-32', type: 'order_sentence', prompt: 'Ordena: "Veo muchas películas."', options: ['Ik', 'kijk', 'veel', 'films'], correctAnswer: 'Ik kijk veel films' },
        { id: 'm5l2e-33', type: 'order_sentence', prompt: 'Ordena: "Hacemos juntos vídeos pequeños."', options: ['We', 'maken', 'samen', 'kleine', "video's"], correctAnswer: "We maken samen kleine video's" },
        { id: 'm5l2e-34', type: 'order_sentence', prompt: 'Ordena: "Doy paseos largos por el bosque."', options: ['Ik', 'maak', 'lange', 'wandelingen', 'in', 'het', 'bos'], correctAnswer: 'Ik maak lange wandelingen in het bos' },
        { id: 'm5l2e-35', type: 'word_scramble', prompt: '¿Cómo se dice "los dibujos"?', correctAnswer: 'tekeningen', hint: 'el plural de una palabra en -ing' },
        { id: 'm5l2e-36', type: 'letter_dash', prompt: 'Completa: "las ciudades"', correctAnswer: 'steden', hint: 'de … (la vocal cambia)' },
        { id: 'm5l2e-37', type: 'letter_dash', prompt: 'Completa: "los huevos"', correctAnswer: 'eieren', hint: 'de …' },
        { id: 'm5l2e-38', type: 'emoji_choice', prompt: '¿Qué emoji representa "de boten"?', options: ['⛵', '🚲', '🏠', '✉️'], correctAnswer: '⛵' },
        { id: 'm5l2e-39', type: 'emoji_choice', prompt: '¿Qué emoji representa "de liedjes"?', options: ['🎵', '🎲', '📚', '🧩'], correctAnswer: '🎵' },
      ],
    },
    { type: 'review' },
  ],
};

const m5_les3: Lesson = {
  id: 'm5-les-3-dit-dat-deze-die',
  moduleId: 'vrije-tijd',
  title: 'Les 3 — Dit, dat, deze, die',
  subtitle: 'Los demostrativos: este, ese, estos, esos',
  order: 3,
  learningObjective: 'Señalar personas, cosas y lugares con dit, deze, dat y die',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Aanwijzende voornaamwoorden',
      intro: 'Los demostrativos sirven para señalar: **este** libro, **esa** bici, **estos** museos. Para elegir bien solo tienes que hacerte dos preguntas: ¿está cerca o lejos? y ¿es una palabra de **de** o de **het**?',
      objectives: [
        'Conocer la diferencia entre dit, deze, dat y die',
        'Saber que dit/dat van con palabras de het y deze/die con palabras de de',
        'Señalar personas, cosas y lugares con los demostrativos',
      ],
      sections: [
        {
          heading: '👇 Pregunta 1: ¿cerca o lejos?',
          body: 'Si lo puedes tocar, está cerca: **dit / deze**. Si lo señalas a distancia: **dat / die**.',
          items: [
            { nl: 'dit boek', es: 'este libro (cerca)' },
            { nl: 'deze boeken', es: 'estos libros (cerca)' },
            { nl: 'dat boek', es: 'ese libro (lejos)' },
            { nl: 'die boeken', es: 'esos libros (lejos)' },
          ],
        },
        {
          heading: '🔤 Pregunta 2: ¿de o het?',
          body: 'Truco: **het** tiene una **t**, y **dit** y **dat** también. **De** no tiene t, y **deze** y **die** tampoco. En plural todas las palabras son de **de**, así que en plural siempre **deze / die**.',
          items: [
            { nl: 'de hobby → deze hobby · die hobby', es: 'palabra de de' },
            { nl: 'het park → dit park · dat park', es: 'palabra de het' },
            { nl: 'de parken → deze parken · die parken', es: 'plural: siempre deze / die' },
          ],
        },
        {
          heading: '🚫 El demostrativo sustituye al artículo',
          body: 'Nunca van los dos juntos: ~~het dit park~~ → **dit park**.',
          items: [
            { nl: 'het park → dit park / dat park', es: 'este parque / ese parque' },
            { nl: 'de sportschool → deze sportschool / die sportschool', es: 'este gimnasio / ese gimnasio' },
            { nl: 'de sportscholen → deze sportscholen / die sportscholen', es: 'estos gimnasios / esos gimnasios' },
          ],
        },
        {
          heading: '📍 + hier · + daar',
          body: 'Para dejar todavía más claro el sitio, se añade **hier** (aquí) o **daar** (allí) detrás de la palabra.',
          items: [
            { nl: 'Dit park hier is fijn om te sporten.', es: 'Este parque de aquí es bueno para hacer deporte.' },
            { nl: 'Die bibliotheek daar is fijn om te studeren.', es: 'Esa biblioteca de allí es buena para estudiar.' },
          ],
        },
        {
          heading: '👀 Ojo: «Dit is…» para presentar',
          body: 'Cuando presentas algo o a alguien con **is** o **zijn**, se dice siempre **dit** o **dat**, también con palabras de de y con plurales. Ya lo usaste en el módulo 2.',
          items: [
            { nl: 'Dit is mijn moeder.', es: 'Esta es mi madre.' },
            { nl: 'Dat zijn mijn kinderen.', es: 'Esos son mis hijos.' },
          ],
        },
      ],
      tip: '¿Dudas del artículo? Búscalo en **woordenlijst.org**: te dice si una palabra es de de o de het, y así sabes si toca deze o dit.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l3v-dit', dutch: 'dit', spanish: 'este, esta (cerca, palabra de het)', article: null, emoji: '👇', color: '#1D0084', exampleNl: 'Dit park is mooi.', exampleEs: 'Este parque es bonito.', category: 'aanwijzend', difficulty: 'A1' },
        { id: 'm5l3v-deze', dutch: 'deze', spanish: 'este, esta, estos, estas (cerca, palabra de de y plural)', article: null, emoji: '🫴', color: '#025dc7', exampleNl: 'Deze fiets is duur.', exampleEs: 'Esta bici es cara.', category: 'aanwijzend', difficulty: 'A1' },
        { id: 'm5l3v-dat', dutch: 'dat', spanish: 'ese, esa, aquel, aquella (lejos, palabra de het)', article: null, emoji: '👉', color: '#4da3ff', exampleNl: 'Dat boek is niet meer te koop.', exampleEs: 'Ese libro ya no está a la venta.', category: 'aanwijzend', difficulty: 'A1' },
        { id: 'm5l3v-die', dutch: 'die', spanish: 'ese, esa, esos, esas (lejos, palabra de de y plural)', article: null, emoji: '☝️', color: '#1D0084', exampleNl: 'Die camera is nieuw.', exampleEs: 'Esa cámara es nueva.', category: 'aanwijzend', difficulty: 'A1' },
        { id: 'm5l3v-hier', dutch: 'hier', spanish: 'aquí, acá', article: null, emoji: '📍', color: '#025dc7', exampleNl: 'Dit park hier is fijn om te sporten.', exampleEs: 'Este parque de aquí es bueno para hacer deporte.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-daar', dutch: 'daar', spanish: 'allí, allá, ahí', article: null, emoji: '🏞️', color: '#4da3ff', exampleNl: 'Die bibliotheek daar is fijn om te studeren.', exampleEs: 'Esa biblioteca de allí es buena para estudiar.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-dichtbij', dutch: 'dichtbij', spanish: 'cerca', article: null, emoji: '🤏', color: '#1D0084', exampleNl: 'De sportschool is dichtbij.', exampleEs: 'El gimnasio está cerca.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-ver', dutch: 'ver', spanish: 'lejos', article: null, emoji: '🔭', color: '#025dc7', exampleNl: 'Het museum is ver.', exampleEs: 'El museo está lejos.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-park', dutch: 'het park', spanish: 'el parque', article: 'het', emoji: '🌳', color: '#4da3ff', exampleNl: 'Mijn kinderen spelen vaak in dat park.', exampleEs: 'Mis hijos juegan a menudo en ese parque.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-pad', dutch: 'het pad', spanish: 'el camino, el sendero', article: 'het', emoji: '🛤️', color: '#1D0084', exampleNl: 'Dit pad is goed om te rennen.', exampleEs: 'Este camino es bueno para correr.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-bibliotheek', dutch: 'de bibliotheek', spanish: 'la biblioteca', article: 'de', emoji: '🏛️', color: '#025dc7', exampleNl: 'Ik leen boeken in de bibliotheek.', exampleEs: 'Saco libros de la biblioteca.', category: 'plaats', difficulty: 'A1' },
        { id: 'm5l3v-tent', dutch: 'de tent', spanish: 'la tienda de campaña', article: 'de', emoji: '⛺', color: '#4da3ff', exampleNl: 'Ik slaap vaak in deze tent.', exampleEs: 'Duermo a menudo en esta tienda de campaña.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l3v-spel', dutch: 'het spel', spanish: 'el juego', article: 'het', emoji: '🎲', color: '#1D0084', exampleNl: 'Dit spel is van mij.', exampleEs: 'Este juego es mío.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l3v-bordspel', dutch: 'het bordspel', spanish: 'el juego de mesa', article: 'het', emoji: '♟️', color: '#025dc7', exampleNl: 'Dat bordspel is superleuk.', exampleEs: 'Ese juego de mesa es superdivertido.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l3v-camera', dutch: 'de camera', spanish: 'la cámara', article: 'de', emoji: '📸', color: '#4da3ff', exampleNl: 'Die camera is nieuw.', exampleEs: 'Esa cámara es nueva.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l3v-training', dutch: 'de training', spanish: 'el entrenamiento', article: 'de', emoji: '⏱️', color: '#1D0084', exampleNl: 'Die training is te zwaar.', exampleEs: 'Ese entrenamiento es demasiado duro.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l3v-wandelroute', dutch: 'de wandelroute', spanish: 'la ruta a pie, la ruta de senderismo', article: 'de', emoji: '🧭', color: '#025dc7', exampleNl: 'Deze wandelroute is vijf kilometer lang.', exampleEs: 'Esta ruta a pie tiene cinco kilómetros.', category: 'sport', difficulty: 'A1' },
        { id: 'm5l3v-podcast', dutch: 'de podcast', spanish: 'el pódcast', article: 'de', emoji: '🎙️', color: '#4da3ff', exampleNl: "'s Avonds luister ik naar deze podcast.", exampleEs: 'Por la noche escucho este pódcast.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l3v-rugzak', dutch: 'de rugzak', spanish: 'la mochila', article: 'de', emoji: '🎒', color: '#1D0084', exampleNl: 'Deze rugzak is voor hiken.', exampleEs: 'Esta mochila es para hacer senderismo.', category: 'vrije tijd', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l3f-1', dutch: 'Dit park hier is fijn om te sporten.', spanish: 'Este parque de aquí es bueno para hacer deporte.' },
        { id: 'm5l3f-2', dutch: 'Die bibliotheek daar is fijn om te studeren.', spanish: 'Esa biblioteca de allí es buena para estudiar.' },
        { id: 'm5l3f-3', dutch: 'Deze fiets is duur.', spanish: 'Esta bici es cara.' },
        { id: 'm5l3f-4', dutch: 'Dat boek is niet meer te koop.', spanish: 'Ese libro ya no está a la venta.' },
        { id: 'm5l3f-5', dutch: 'Ik vind dit museum interessant.', spanish: 'Este museo me parece interesante.' },
        { id: 'm5l3f-6', dutch: 'Mijn kinderen spelen vaak in dat park.', spanish: 'Mis hijos juegan a menudo en ese parque.' },
        { id: 'm5l3f-7', dutch: 'Deze puzzel is moeilijk.', spanish: 'Este puzle es difícil.' },
        { id: 'm5l3f-8', dutch: "Die foto's zijn mooi.", spanish: 'Esas fotos son bonitas.' },
        { id: 'm5l3f-9', dutch: 'Wie is die man?', spanish: '¿Quién es ese hombre?' },
        { id: 'm5l3f-10', dutch: 'Wat kost deze rugzak?', spanish: '¿Cuánto cuesta esta mochila?' },
        { id: 'm5l3f-11', dutch: 'Ik neem deze.', spanish: 'Me quedo con este. (en una tienda)' },
        { id: 'm5l3f-12', dutch: 'Dit is mijn hobby.', spanish: 'Este es mi hobby.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Een wandeling door het Westerpark',
      textNl: `Wandelroute: rondje Westerpark

Deze wandelroute in Amsterdam is vijf kilometer lang. Je loopt hem in ongeveer een uur. De route is ook goed te doen met een kinderwagen.

Start
De route begint bij het café aan de ingang van het park. Dit café is elke dag open vanaf acht uur.

De vijver
Na tien minuten zie je links een grote vijver. Dit is een goede plek om vogels te spotten. Zwemmen in deze vijver mag niet.

Het pad langs het water
Daarna loop je over een smal pad langs het water. Dit pad is in de herfst vaak nat. Neem dus goede schoenen mee.

De speeltuin
Na drie kilometer kom je bij een speeltuin. Die speeltuin is gratis en open tot acht uur 's avonds. Er zijn ook toiletten.

Terug
Het laatste stuk gaat door een rustige straat. Die straat brengt je weer bij het café aan de ingang.`,
      textEs: `Ruta a pie: vuelta al Westerpark

Esta ruta a pie por Ámsterdam tiene cinco kilómetros. Se hace en una hora más o menos. La ruta se puede hacer también con un carrito de bebé.

Salida
La ruta empieza en el café de la entrada del parque. Este café abre todos los días desde las ocho.

El estanque
A los diez minutos ves a la izquierda un estanque grande. Este es un buen sitio para observar aves. En este estanque no se puede nadar.

El camino junto al agua
Después vas por un camino estrecho junto al agua. En otoño este camino suele estar mojado. Así que llévate buen calzado.

El parque infantil
A los tres kilómetros llegas a un parque infantil. Ese parque infantil es gratis y abre hasta las ocho de la tarde. También hay baños.

Vuelta
El último tramo va por una calle tranquila. Esa calle te lleva otra vez al café de la entrada.`,
      exercises: [
        { id: 'm5l3lz-1', type: 'multiple_choice', prompt: '¿Cuánto mide la ruta?', options: ['Cinco kilómetros', 'Tres kilómetros', 'Ocho kilómetros', 'Diez kilómetros'], correctAnswer: 'Cinco kilómetros', explanation: '"Deze wandelroute is vijf kilometer lang."' },
        { id: 'm5l3lz-2', type: 'multiple_choice', prompt: '¿Cuánto se tarda más o menos?', options: ['Una hora', 'Diez minutos', 'Dos horas', 'Media hora'], correctAnswer: 'Una hora', explanation: '"Je loopt hem in ongeveer een uur."' },
        { id: 'm5l3lz-3', type: 'multiple_choice', prompt: '¿Desde qué hora abre el café de la entrada?', options: ['Desde las ocho', 'Desde las diez', 'Desde las nueve', 'Desde las siete'], correctAnswer: 'Desde las ocho', explanation: '"Dit café is elke dag open vanaf acht uur."' },
        { id: 'm5l3lz-4', type: 'true_false', prompt: 'Se puede nadar en el estanque.', correctAnswer: 'falso', explanation: '"Zwemmen in deze vijver mag niet."' },
        { id: 'm5l3lz-5', type: 'multiple_choice', prompt: '¿Para qué es bueno el sitio del estanque?', options: ['Para observar aves', 'Para nadar', 'Para hacer un pícnic', 'Para jugar al fútbol'], correctAnswer: 'Para observar aves', explanation: '"Dit is een goede plek om vogels te spotten."' },
        { id: 'm5l3lz-6', type: 'multiple_choice', prompt: '¿Qué te recomienda el texto para el camino junto al agua?', options: ['Llevar buen calzado', 'Ir en bici', 'Ir por la mañana', 'Llevar agua'], correctAnswer: 'Llevar buen calzado', explanation: '"Dit pad is in de herfst vaak nat. Neem dus goede schoenen mee."' },
        { id: 'm5l3lz-7', type: 'multiple_choice', prompt: '¿Hasta qué hora abre el parque infantil?', options: ['Hasta las ocho de la tarde', 'Hasta las ocho de la mañana', 'Hasta las tres', 'Toda la noche'], correctAnswer: 'Hasta las ocho de la tarde', explanation: '"open tot acht uur \'s avonds".' },
        { id: 'm5l3lz-8', type: 'fill_blank', prompt: '___ pad is in de herfst vaak nat. (het pad, cerca)', correctAnswer: 'Dit', hint: 'palabra de het, y está cerca', explanation: 'Het pad → dit pad (cerca) o dat pad (lejos).' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d3',
        title: 'Gesprek – Deze of die?',
        context: 'Anna y David quieren hacer senderismo este verano. En una tienda de deportes buscan una tienda de campaña.',
        lines: [
          { id: 'm5d3-1', speaker: 'Verkoper', dutch: 'Goedemiddag, kan ik jullie helpen?', spanish: 'Buenas tardes, ¿puedo ayudaros?' },
          { id: 'm5d3-2', speaker: 'Anna', dutch: 'Ja, graag. We zoeken een tent voor twee personen.', spanish: 'Sí, por favor. Buscamos una tienda de campaña para dos personas.' },
          { id: 'm5d3-3', speaker: 'Verkoper', dutch: 'Deze tent hier is voor twee personen. Hij kost negentig euro.', spanish: 'Esta tienda de aquí es para dos personas. Cuesta noventa euros.' },
          { id: 'm5d3-4', speaker: 'David', dutch: 'En die tent daar, bij het raam?', spanish: '¿Y esa tienda de allí, junto a la ventana?' },
          { id: 'm5d3-5', speaker: 'Verkoper', dutch: 'Die is voor vier personen. Die kost honderdtwintig euro.', spanish: 'Esa es para cuatro personas. Cuesta ciento veinte euros.' },
          { id: 'm5d3-6', speaker: 'Anna', dutch: 'Dat is te veel. We nemen deze.', spanish: 'Eso es demasiado. Nos quedamos con esta.' },
          { id: 'm5d3-7', speaker: 'David', dutch: 'Hebben jullie ook rugzakken?', spanish: '¿Tenéis también mochilas?' },
          { id: 'm5d3-8', speaker: 'Verkoper', dutch: 'Ja, die staan achter in de winkel.', spanish: 'Sí, están al fondo de la tienda.' },
          { id: 'm5d3-9', speaker: 'David', dutch: 'Kijk, Anna, deze rugzak is mooi. Wat kost hij?', spanish: 'Mira, Anna, esta mochila es bonita. ¿Cuánto cuesta?' },
          { id: 'm5d3-10', speaker: 'Verkoper', dutch: 'Die kost vijfenveertig euro.', spanish: 'Esa cuesta cuarenta y cinco euros.' },
          { id: 'm5d3-11', speaker: 'Anna', dutch: 'David, je hebt thuis al drie rugzakken!', spanish: '¡David, ya tienes tres mochilas en casa!' },
          { id: 'm5d3-12', speaker: 'David', dutch: 'Ja, maar deze is speciaal voor hiken.', spanish: 'Sí, pero esta es especial para hacer senderismo.' },
        ],
      },
      exercises: [
        { id: 'm5d3q-1', type: 'multiple_choice', prompt: '¿Qué buscan Anna y David?', options: ['Una tienda de campaña para dos', 'Una mochila para Anna', 'Unas botas de montaña', 'Una tienda de campaña para cuatro'], correctAnswer: 'Una tienda de campaña para dos', explanation: '"We zoeken een tent voor twee personen."' },
        { id: 'm5d3q-2', type: 'multiple_choice', prompt: '¿Cuánto cuesta la tienda que está junto al vendedor?', options: ['90 euros', '120 euros', '45 euros', '19 euros'], correctAnswer: '90 euros', explanation: '"Deze tent hier… Hij kost negentig euro."' },
        { id: 'm5d3q-3', type: 'multiple_choice', prompt: '¿Para cuántas personas es la tienda de la ventana?', options: ['Cuatro', 'Dos', 'Tres', 'Seis'], correctAnswer: 'Cuatro', explanation: '"Die is voor vier personen."' },
        { id: 'm5d3q-4', type: 'multiple_choice', prompt: '¿Qué tienda compran?', options: ['La de dos personas', 'La de cuatro personas', 'Las dos', 'Ninguna'], correctAnswer: 'La de dos personas', explanation: '"Dat is te veel. We nemen deze": la que tienen cerca, la de 90 euros.' },
        { id: 'm5d3q-5', type: 'multiple_choice', prompt: '¿Dónde están las mochilas?', options: ['Al fondo de la tienda', 'Junto a la ventana', 'En la caja', 'En otra tienda'], correctAnswer: 'Al fondo de la tienda', explanation: '"die staan achter in de winkel".' },
        { id: 'm5d3q-6', type: 'multiple_choice', prompt: '¿Cuánto cuesta la mochila?', options: ['45 euros', '54 euros', '90 euros', '15 euros'], correctAnswer: '45 euros', explanation: '"vijfenveertig": primero vijf (5), luego veertig (40).' },
        { id: 'm5d3q-7', type: 'true_false', prompt: 'David no tiene ninguna mochila en casa.', correctAnswer: 'falso', explanation: '"je hebt thuis al drie rugzakken" = ya tienes tres mochilas en casa.' },
        { id: 'm5d3q-8', type: 'multiple_choice', prompt: 'El vendedor dice "Die kost vijfenveertig euro" de la mochila que tiene David en la mano. ¿Por qué usa "die" y no "deze"?', options: ['Porque para el vendedor la mochila está lejos', 'Porque rugzak es una palabra de het', 'Porque es plural', 'Porque es más cara'], correctAnswer: 'Porque para el vendedor la mochila está lejos', explanation: 'Para David está cerca (deze rugzak); para el vendedor, a distancia (die). Cerca o lejos depende de quién habla.' },
      ],
    },
    {
      // Spreken: elegir de oído el demostrativo según la situación. Las
      // opciones falsas son los errores de verdad: el de cerca/lejos y el de
      // de/het (deze park, dat fiets).
      type: 'spreken',
      title: 'Dit, dat, deze of die?',
      intro: 'Lee o escucha la situación y elige lo que dirías. Piensa en las dos preguntas: ¿cerca o lejos? ¿de o het?',
      exercises: [
        { id: 'm5l3sp-1', type: 'spreken_choose', promptNl: 'Je hebt een boek in je hand. Het boek is interessant.', prompt: 'Tienes un libro en la mano y dices que es interesante.', options: ['Dit boek is interessant.', 'Dat boek is interessant.', 'Deze boek is interessant.'], correctAnswer: 'Dit boek is interessant.', explanation: 'Het boek, y lo tienes en la mano: dit.' },
        { id: 'm5l3sp-2', type: 'spreken_choose', promptNl: 'Aan de andere kant van de straat staat een mooie fiets.', prompt: 'Al otro lado de la calle hay una bici bonita. Lo comentas.', options: ['Die fiets is mooi.', 'Deze fiets is mooi.', 'Dat fiets is mooi.'], correctAnswer: 'Die fiets is mooi.', explanation: 'De fiets, y está lejos: die. "Dat fiets" no existe: fiets es de de.' },
        { id: 'm5l3sp-3', type: 'spreken_choose', promptNl: 'Je wijst naar een park in de verte.', prompt: 'Señalas un parque a lo lejos y dices que es grande.', options: ['Dat park is groot.', 'Die park is groot.', 'Dit park is groot.'], correctAnswer: 'Dat park is groot.', explanation: 'Het park, y está lejos: dat.' },
        { id: 'm5l3sp-4', type: 'spreken_choose', promptNl: 'Je staat in de sportschool. Je vindt hem duur.', prompt: 'Estás dentro del gimnasio y comentas que es caro.', options: ['Deze sportschool is duur.', 'Dit sportschool is duur.', 'Dat sportschool is duur.'], correctAnswer: 'Deze sportschool is duur.', explanation: 'De sportschool, y estás en ella: deze.' },
        { id: 'm5l3sp-5', type: 'spreken_choose', promptNl: "Je laat foto's zien op je telefoon.", prompt: 'Enseñas unas fotos en tu móvil y dices que son de tus vacaciones.', options: ["Deze foto's zijn van mijn vakantie.", "Dit foto's zijn van mijn vakantie.", "Dat foto's zijn van mijn vakantie."], correctAnswer: "Deze foto's zijn van mijn vakantie.", explanation: 'Plural y cerca: deze. En plural nunca dit ni dat.' },
        { id: 'm5l3sp-6', type: 'spreken_choose', promptNl: 'Achter in de zaal staat een man. Je kent hem niet.', prompt: 'Al fondo de la sala hay un hombre que no conoces. Preguntas quién es.', options: ['Wie is die man?', 'Wie is dat man?', 'Wie is dit man?'], correctAnswer: 'Wie is die man?', explanation: 'De man, y está lejos: die.' },
        { id: 'm5l3sp-7', type: 'spreken_choose', promptNl: 'In de winkel heb je een rugzak in je hand. Je wilt hem kopen.', prompt: 'En la tienda tienes una mochila en la mano y quieres comprarla.', options: ['Ik neem deze.', 'Ik neem die.', 'Ik neem dat.'], correctAnswer: 'Ik neem deze.', explanation: 'De rugzak, y la tienes tú: deze.' },
        { id: 'm5l3sp-8', type: 'spreken_choose', promptNl: 'Je vriend heeft een nieuw spel in zijn hand.', prompt: 'Tu amigo tiene un juego en la mano y le preguntas si es nuevo.', options: ['Is dat spel nieuw?', 'Is die spel nieuw?', 'Is deze spel nieuw?'], correctAnswer: 'Is dat spel nieuw?', explanation: 'Het spel, y lo tiene él, no tú: dat. Lo de cerca o lejos se mide desde quien habla.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l3e-1', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "dichtbij"', options: ['cerca', 'lejos', 'aquí', 'allí'], correctAnswer: 'cerca' },
        { id: 'm5l3e-2', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "daar"', options: ['allí', 'aquí', 'cerca', 'lejos'], correctAnswer: 'allí' },
        { id: 'm5l3e-3', type: 'listen_translate', prompt: 'Escucha y traduce: "Dit park is mooi"', options: ['Este', 'Ese', 'parque', 'es', 'bonito', 'grande', 'Esta'], correctAnswer: 'Este parque es bonito' },
        { id: 'm5l3e-4', type: 'listen_translate', prompt: 'Escucha y traduce: "Die fiets is duur"', options: ['Esa', 'Esta', 'bici', 'es', 'cara', 'barata', 'Ese'], correctAnswer: 'Esa bici es cara' },
        { id: 'm5l3e-5', type: 'listen_translate', prompt: 'Escucha y traduce: "Deze boeken zijn van mij"', options: ['Estos', 'Esos', 'libros', 'son', 'míos', 'tuyos', 'libro'], correctAnswer: 'Estos libros son míos' },
        { id: 'm5l3e-6', type: 'listen_translate', prompt: 'Escucha y traduce: "Dat museum is interessant"', options: ['Ese', 'Este', 'museo', 'es', 'interesante', 'aburrido', 'parque'], correctAnswer: 'Ese museo es interesante' },
        { id: 'm5l3e-7', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik woon in die straat"', options: ['Vivo', 'en', 'esa', 'esta', 'calle', 'casa', 'Trabajo'], correctAnswer: 'Vivo en esa calle' },
        { id: 'm5l3e-8', type: 'fill_blank', prompt: '___ spel is van mij. (het spel, cerca)', correctAnswer: 'Dit', hint: 'palabra de het, cerca' },
        { id: 'm5l3e-9', type: 'fill_blank', prompt: '___ fiets is duur. (de fiets, cerca)', correctAnswer: 'Deze', hint: 'palabra de de, cerca' },
        { id: 'm5l3e-10', type: 'fill_blank', prompt: 'Ik vind ___ museum interessant. (het museum, cerca)', correctAnswer: 'dit', hint: 'palabra de het, cerca' },
        { id: 'm5l3e-11', type: 'fill_blank', prompt: 'Ik slaap vaak in ___ tent. (de tent, cerca)', correctAnswer: 'deze', hint: 'palabra de de, cerca' },
        { id: 'm5l3e-12', type: 'fill_blank', prompt: '___ camera is nieuw. (de camera, lejos)', correctAnswer: 'Die', hint: 'palabra de de, lejos' },
        { id: 'm5l3e-13', type: 'fill_blank', prompt: '___ bordspel is superleuk. (het bordspel, lejos)', correctAnswer: 'Dat', hint: 'palabra de het, lejos' },
        { id: 'm5l3e-14', type: 'fill_blank', prompt: '___ training is te zwaar. (de training, lejos)', correctAnswer: 'Die', hint: 'palabra de de, lejos' },
        { id: 'm5l3e-15', type: 'multiple_choice', prompt: 'Mijn kinderen spelen vaak in ___ park.', options: ['dat', 'die', 'deze'], correctAnswer: 'dat', explanation: 'Het park: dit o dat. De las tres, solo cabe dat.' },
        { id: 'm5l3e-16', type: 'multiple_choice', prompt: "'s Avonds luister ik naar ___ podcast.", options: ['deze', 'dit', 'dat'], correctAnswer: 'deze', explanation: 'De podcast: deze o die. De las tres, solo cabe deze.' },
        { id: 'm5l3e-17', type: 'multiple_choice', prompt: 'In de vakantie lees ik ___ comics.', options: ['deze', 'dit', 'dat'], correctAnswer: 'deze', explanation: 'Comics es plural: siempre deze o die.' },
        { id: 'm5l3e-18', type: 'multiple_choice', prompt: "Kijk! ___ foto's zijn van mijn vakantie.", options: ['Die', 'Dat', 'Dit'], correctAnswer: 'Die', explanation: "Foto's es plural: deze o die. De las tres, solo cabe die." },
        { id: 'm5l3e-19', type: 'multiple_choice', prompt: 'Is ___ film spannend?', options: ['die', 'dat', 'dit'], correctAnswer: 'die', explanation: 'De film: deze o die. De las tres, solo cabe die.' },
        { id: 'm5l3e-20', type: 'true_false', prompt: 'Con las palabras de het se usa dit o dat.', correctAnswer: 'verdadero', explanation: 'Het tiene una t, y dit y dat también: het park → dit park, dat park.' },
        { id: 'm5l3e-21', type: 'true_false', prompt: 'En plural, las palabras de het van con dit: "dit boeken".', correctAnswer: 'falso', explanation: 'En plural todas las palabras son de de: deze boeken, die boeken.' },
        { id: 'm5l3e-22', type: 'true_false', prompt: '"Het dit park" es correcto.', correctAnswer: 'falso', explanation: 'El demostrativo sustituye al artículo: dit park, sin het.' },
        { id: 'm5l3e-23', type: 'odd_one_out', prompt: '¿Cuál va con dit / dat? (las otras van con deze / die)', options: ['park', 'fiets', 'tent', 'puzzel'], correctAnswer: 'park', explanation: 'Het park. Las otras son de de: de fiets, de tent, de puzzel.' },
        { id: 'm5l3e-24', type: 'odd_one_out', prompt: '¿Cuál va con deze / die? (las otras van con dit / dat)', options: ['camera', 'boek', 'spel', 'museum'], correctAnswer: 'camera', explanation: 'De camera. Las otras son de het: het boek, het spel, het museum.' },
        { id: 'm5l3e-25', type: 'match_pairs', prompt: 'Une cada demostrativo con su traducción', correctAnswer: '', pairs: [
          { left: 'dit boek', right: 'este libro' },
          { left: 'dat boek', right: 'ese libro' },
          { left: 'deze boeken', right: 'estos libros' },
          { left: 'die boeken', right: 'esos libros' },
          { left: 'hier', right: 'aquí' },
        ] },
        { id: 'm5l3e-26', type: 'order_sentence', prompt: 'Ordena: "Este parque de aquí es bueno para hacer deporte."', options: ['Dit', 'park', 'hier', 'is', 'fijn', 'om', 'te', 'sporten'], correctAnswer: 'Dit park hier is fijn om te sporten' },
        { id: 'm5l3e-27', type: 'order_sentence', prompt: 'Ordena: "Esa biblioteca de allí es buena para estudiar."', options: ['Die', 'bibliotheek', 'daar', 'is', 'fijn', 'om', 'te', 'studeren'], correctAnswer: 'Die bibliotheek daar is fijn om te studeren' },
        { id: 'm5l3e-28', type: 'write_answer', prompt: 'Escribe en neerlandés: "Esta bici es cara"', correctAnswer: 'Deze fiets is duur', hint: 'de fiets, y está cerca' },
        { id: 'm5l3e-29', type: 'write_answer', prompt: 'Escribe en neerlandés: "Ese libro es interesante"', correctAnswer: 'Dat boek is interessant', hint: 'het boek, y está lejos' },
        { id: 'm5l3e-30', type: 'emoji_choice', prompt: '¿Qué emoji representa "de tent"?', options: ['⛺', '🏠', '🎒', '⛵'], correctAnswer: '⛺' },
        { id: 'm5l3e-31', type: 'emoji_choice', prompt: '¿Qué emoji representa "het bordspel"?', options: ['♟️', '🧩', '🎮', '📸'], correctAnswer: '♟️' },
        { id: 'm5l3e-32', type: 'letter_dash', prompt: 'Completa: "cerca"', correctAnswer: 'dichtbij', hint: 'lo contrario de ver' },
        { id: 'm5l3e-33', type: 'letter_dash', prompt: 'Completa: "la biblioteca"', correctAnswer: 'bibliotheek', hint: 'de …' },
        { id: 'm5l3e-34', type: 'word_scramble', prompt: '¿Cómo se dice "la ruta a pie"?', correctAnswer: 'wandelroute', hint: 'wandelen + route' },
      ],
    },
    { type: 'review' },
  ],
};

const m5_les4: Lesson = {
  id: 'm5-les-4-bijvoeglijk',
  moduleId: 'vrije-tijd',
  title: 'Les 4 — Bijvoeglijke naamwoorden',
  subtitle: 'Los adjetivos: con -e, sin -e y con -en',
  order: 4,
  learningObjective: 'Describir tus hobbies con adjetivos: een leuke film, een groot museum',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Bijvoeglijke naamwoorden',
      intro: 'Un adjetivo dice algo de un sustantivo: cómo es o cómo está. En neerlandés lo difícil no es la palabra, es **la -e del final**: unas veces la lleva y otras no. Con dos reglas lo tienes.',
      objectives: [
        'Saber qué son los adjetivos y dónde se colocan',
        'Saber cuándo el adjetivo añade una -e y cuándo no',
        'Saber cuándo el adjetivo termina en -en (los materiales)',
        'Describir hobbies y tiempo libre con adjetivos',
      ],
      sections: [
        {
          heading: '🔤 Qué es y dónde va',
          body: '**bijvoeglijk naamwoord** = adjetivo · **zelfstandig naamwoord** = sustantivo. El adjetivo va **delante** del sustantivo o **detrás de is / zijn**. Detrás de is / zijn **nunca lleva -e**.',
          items: [
            { nl: 'een moeilijke oefening · de oefening is moeilijk', es: 'un ejercicio difícil · el ejercicio es difícil' },
            { nl: 'een groot museum · het museum is groot', es: 'un museo grande · el museo es grande' },
            { nl: 'de leuke film · de films zijn leuk', es: 'la película divertida · las películas son divertidas' },
            { nl: 'het groene park · het park is groen', es: 'el parque verde · el parque es verde' },
          ],
        },
        {
          heading: '✅ Delante del sustantivo: casi siempre -e',
          body: 'Con **de**, con **het** y en plural, el adjetivo de delante lleva **-e**.',
          items: [
            { nl: 'de leuke activiteit', es: 'la actividad divertida' },
            { nl: 'het nieuwe project', es: 'el proyecto nuevo' },
            { nl: 'de mooie tekeningen', es: 'los dibujos bonitos' },
          ],
        },
        {
          heading: '🅰️ Regla A: sin -e con «een» + palabra de het',
          body: 'La única vez que el adjetivo de delante **no** lleva -e: la palabra es de **het** y delante va **een**.',
          items: [
            { nl: 'het grote museum → een groot museum', es: 'un museo grande' },
            { nl: 'het groene park → een groen park', es: 'un parque verde' },
            { nl: 'het lieve huisdier → een lief huisdier', es: 'una mascota cariñosa' },
            { nl: 'de leuke film → een leuke film', es: 'con de, siempre -e: una película divertida' },
          ],
        },
        {
          heading: '🅱️ Regla B: materiales con -en',
          body: 'Si el adjetivo dice **de qué está hecho** algo, termina en **-en**. Excepción: los materiales nuevos (plastic, suède, aluminium, nylon) no cambian.',
          items: [
            { nl: 'een medaille van goud → een gouden medaille', es: 'una medalla de oro' },
            { nl: 'een tafel van hout → een houten tafel', es: 'una mesa de madera' },
            { nl: 'een muur van steen → een stenen muur', es: 'un muro de piedra' },
            { nl: 'een bal van leer → een leren bal', es: 'un balón de cuero' },
            { nl: 'een plastic tas · een nylon tent', es: 'una bolsa de plástico · una tienda de nailon' },
          ],
        },
        {
          heading: '✏️ La -e cambia la ortografía',
          body: 'Son las mismas reglas que en el plural (lección 2): la vocal tiene que **seguir sonando igual**.',
          items: [
            { nl: 'groot → grote', es: 'vocal larga: cae una vocal' },
            { nl: 'dik → dikke', es: 'vocal breve: se dobla la consonante' },
            { nl: 'lief → lieve · vies → vieze', es: 'f → v · s → z' },
          ],
        },
        {
          heading: '↔️ Los contrarios',
          body: 'Muchos son palabras distintas. Otros se forman con **on-** delante.',
          items: [
            { nl: 'mooi – lelijk · leuk – saai', es: 'bonito – feo · divertido – aburrido' },
            { nl: 'warm – koud · vroeg – laat', es: 'caliente – frío · temprano – tarde' },
            { nl: 'groot – klein · licht – zwaar', es: 'grande – pequeño · ligero – pesado' },
            { nl: 'nieuw – oud · hoog – laag', es: 'nuevo – viejo · alto – bajo' },
            { nl: 'makkelijk – moeilijk · druk – rustig', es: 'fácil – difícil · concurrido – tranquilo' },
            { nl: 'vol – leeg · blij – verdrietig', es: 'lleno – vacío · contento – triste' },
            { nl: 'sterk – zwak · positief – negatief', es: 'fuerte – débil · positivo – negativo' },
            { nl: 'interessant – oninteressant · vriendelijk – onvriendelijk', es: 'interesante – poco interesante · amable – poco amable' },
          ],
        },
      ],
      tip: 'Para saber si va la -e, mira lo que hay delante del sustantivo. ¿Hay **een** y la palabra es de **het**? Sin -e. ¿Cualquier otra cosa? Con -e. ¿Va detrás de is? Sin -e.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l4v-leuk', dutch: 'leuk', spanish: 'divertido, agradable', article: null, emoji: '😄', color: '#1D0084', exampleNl: 'Fietsen is een leuke hobby.', exampleEs: 'Montar en bici es un hobby divertido.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-saai', dutch: 'saai', spanish: 'aburrido', article: null, emoji: '🥱', color: '#025dc7', exampleNl: 'Die film is saai.', exampleEs: 'Esa película es aburrida.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-mooi', dutch: 'mooi', spanish: 'bonito', article: null, emoji: '🌸', color: '#4da3ff', exampleNl: 'Mijn dochter maakt een mooie tekening.', exampleEs: 'Mi hija hace un dibujo bonito.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-lelijk', dutch: 'lelijk', spanish: 'feo', article: null, emoji: '🙈', color: '#1D0084', exampleNl: 'Ik vind die trui lelijk.', exampleEs: 'Ese jersey me parece feo.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-groot', dutch: 'groot', spanish: 'grande', article: null, emoji: '🐘', color: '#025dc7', exampleNl: 'Het Rijksmuseum is een groot museum.', exampleEs: 'El Rijksmuseum es un museo grande.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-klein', dutch: 'klein', spanish: 'pequeño', article: null, emoji: '🐭', color: '#4da3ff', exampleNl: 'We wonen in een klein huis.', exampleEs: 'Vivimos en una casa pequeña.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-warm', dutch: 'warm', spanish: 'caliente, cálido', article: null, emoji: '🔥', color: '#1D0084', exampleNl: 'Het water in het zwembad is warm.', exampleEs: 'El agua de la piscina está templada.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-koud', dutch: 'koud', spanish: 'frío', article: null, emoji: '❄️', color: '#025dc7', exampleNl: 'In januari is het koud buiten.', exampleEs: 'En enero hace frío fuera.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-zwaar', dutch: 'zwaar', spanish: 'pesado, duro', article: null, emoji: '⚓', color: '#4da3ff', exampleNl: 'Hij tilt het zware gewicht.', exampleEs: 'Levanta la pesa pesada.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-licht', dutch: 'licht', spanish: 'ligero', article: null, emoji: '🪶', color: '#1D0084', exampleNl: 'Deze tent is heel licht.', exampleEs: 'Esta tienda de campaña es muy ligera.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-nieuw', dutch: 'nieuw', spanish: 'nuevo', article: null, emoji: '✨', color: '#025dc7', exampleNl: 'De nieuwe bioscoop heeft een fijn café.', exampleEs: 'El cine nuevo tiene una cafetería agradable.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-oud', dutch: 'oud', spanish: 'viejo, antiguo', article: null, emoji: '🏚️', color: '#4da3ff', exampleNl: 'Mijn opa heeft een oude fiets.', exampleEs: 'Mi abuelo tiene una bici vieja.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-makkelijk', dutch: 'makkelijk', spanish: 'fácil', article: null, emoji: '✅', color: '#1D0084', exampleNl: 'Deze puzzel is makkelijk.', exampleEs: 'Este puzle es fácil.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-moeilijk', dutch: 'moeilijk', spanish: 'difícil', article: null, emoji: '🧠', color: '#025dc7', exampleNl: 'Dat is een moeilijke oefening.', exampleEs: 'Ese es un ejercicio difícil.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-druk', dutch: 'druk', spanish: 'concurrido, ocupado', article: null, emoji: '👥', color: '#4da3ff', exampleNl: 'Om zes uur is de sportschool druk.', exampleEs: 'A las seis el gimnasio está lleno de gente.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-rustig', dutch: 'rustig', spanish: 'tranquilo', article: null, emoji: '🧘', color: '#1D0084', exampleNl: 'We wonen in een rustige straat.', exampleEs: 'Vivimos en una calle tranquila.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-vol', dutch: 'vol', spanish: 'lleno', article: null, emoji: '🥛', color: '#025dc7', exampleNl: 'De bioscoop is helemaal vol.', exampleEs: 'El cine está completamente lleno.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-leeg', dutch: 'leeg', spanish: 'vacío', article: null, emoji: '🫙', color: '#4da3ff', exampleNl: 'Om negen uur is het zwembad leeg.', exampleEs: 'A las nueve la piscina está vacía.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-vroeg', dutch: 'vroeg', spanish: 'temprano', article: null, emoji: '🌅', color: '#1D0084', exampleNl: 'Op zaterdag sta ik vroeg op.', exampleEs: 'Los sábados me levanto temprano.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-laat', dutch: 'laat', spanish: 'tarde', article: null, emoji: '🌙', color: '#025dc7', exampleNl: 'De film begint laat.', exampleEs: 'La película empieza tarde.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-blij', dutch: 'blij', spanish: 'contento', article: null, emoji: '😊', color: '#4da3ff', exampleNl: 'Ik ben blij met mijn nieuwe fiets.', exampleEs: 'Estoy contento con mi bici nueva.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-verdrietig', dutch: 'verdrietig', spanish: 'triste', article: null, emoji: '😢', color: '#1D0084', exampleNl: 'Het is een verdrietige film.', exampleEs: 'Es una película triste.', category: 'adjectief', difficulty: 'A1' },
        { id: 'm5l4v-gouden', dutch: 'gouden', spanish: 'de oro', article: null, emoji: '🥇', color: '#025dc7', exampleNl: 'Zij wint een gouden medaille.', exampleEs: 'Ella gana una medalla de oro.', category: 'materiaal', difficulty: 'A1' },
        { id: 'm5l4v-houten', dutch: 'houten', spanish: 'de madera', article: null, emoji: '🪵', color: '#4da3ff', exampleNl: 'We eten aan een houten tafel.', exampleEs: 'Comemos en una mesa de madera.', category: 'materiaal', difficulty: 'A1' },
        { id: 'm5l4v-stenen', dutch: 'stenen', spanish: 'de piedra', article: null, emoji: '🧱', color: '#1D0084', exampleNl: 'Om de tuin staat een stenen muur.', exampleEs: 'Alrededor del jardín hay un muro de piedra.', category: 'materiaal', difficulty: 'A1' },
        { id: 'm5l4v-leren', dutch: 'leren', spanish: 'de cuero (se escribe igual que leren, aprender)', article: null, emoji: '👞', color: '#025dc7', exampleNl: 'Mijn opa heeft een oude leren bal.', exampleEs: 'Mi abuelo tiene un balón de cuero viejo.', category: 'materiaal', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l4f-1', dutch: 'Het is een leuke film.', spanish: 'Es una película divertida.' },
        { id: 'm5l4f-2', dutch: 'Het Rijksmuseum is een groot museum.', spanish: 'El Rijksmuseum es un museo grande.' },
        { id: 'm5l4f-3', dutch: 'Het museum is groot.', spanish: 'El museo es grande.' },
        { id: 'm5l4f-4', dutch: 'Fietsen is een leuke hobby.', spanish: 'Montar en bici es un hobby divertido.' },
        { id: 'm5l4f-5', dutch: 'Schaatsen op ijs is een bijzondere ervaring.', spanish: 'Patinar sobre hielo es una experiencia especial.' },
        { id: 'm5l4f-6', dutch: 'De nieuwe bioscoop heeft een fijn café.', spanish: 'El cine nuevo tiene una cafetería agradable.' },
        { id: 'm5l4f-7', dutch: 'De grote sportschool is dichtbij het moderne winkelcentrum.', spanish: 'El gimnasio grande está cerca del centro comercial moderno.' },
        { id: 'm5l4f-8', dutch: 'We eten aan een houten tafel.', spanish: 'Comemos en una mesa de madera.' },
        { id: 'm5l4f-9', dutch: 'Zij wint een gouden medaille.', spanish: 'Ella gana una medalla de oro.' },
        { id: 'm5l4f-10', dutch: 'Ik heb een lief huisdier.', spanish: 'Tengo una mascota cariñosa.' },
        { id: 'm5l4f-11', dutch: 'Deze oefening is niet moeilijk.', spanish: 'Este ejercicio no es difícil.' },
        { id: 'm5l4f-12', dutch: 'Om zes uur is de sportschool erg druk.', spanish: 'A las seis el gimnasio está lleno de gente.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Tweedehands te koop',
      textNl: `Tweedehands te koop in Leiden

Houten tafel
Een mooie houten tafel voor zes personen. De tafel is twee meter lang en tien jaar oud. De prijs is tachtig euro. Je kunt de tafel op zaterdag ophalen.

Kinderfiets
Een kleine rode fiets voor kinderen van vier tot zes jaar. De fiets is bijna nieuw, want onze zoon is er te groot voor. De prijs is vijfenvijftig euro.

Tent
Een groene tent voor vier personen. De tent is licht, maar hij heeft een klein gat. Daarom kost hij maar twintig euro.

Leren voetbal
Een oude leren voetbal van mijn opa. Je kunt er niet meer mee spelen, maar hij staat heel mooi in de kast. De prijs is vijftien euro.

Kast
Een grote, zware kast. De kast is gratis, maar je moet hem zelf ophalen. We wonen op de derde verdieping en er is geen lift.`,
      textEs: `Cosas de segunda mano en venta en Leiden

Mesa de madera
Una mesa de madera bonita para seis personas. La mesa mide dos metros y tiene diez años. El precio es de ochenta euros. Puedes recoger la mesa el sábado.

Bici de niño
Una bici pequeña y roja para niños de cuatro a seis años. La bici está casi nueva, porque a nuestro hijo ya se le ha quedado pequeña. El precio es de cincuenta y cinco euros.

Tienda de campaña
Una tienda de campaña verde para cuatro personas. La tienda es ligera, pero tiene un agujero pequeño. Por eso solo cuesta veinte euros.

Balón de cuero
Un balón de fútbol de cuero, viejo, de mi abuelo. Ya no se puede jugar con él, pero queda muy bonito en el armario. El precio es de quince euros.

Armario
Un armario grande y pesado. El armario es gratis, pero tienes que venir a buscarlo tú. Vivimos en el tercer piso y no hay ascensor.`,
      exercises: [
        { id: 'm5l4lz-1', type: 'multiple_choice', prompt: '¿Cuánto cuesta la mesa de madera?', options: ['80 euros', '18 euros', '55 euros', '20 euros'], correctAnswer: '80 euros', explanation: '"De prijs is tachtig euro."' },
        { id: 'm5l4lz-2', type: 'multiple_choice', prompt: '¿Cuántos años tiene la mesa?', options: ['Diez', 'Dos', 'Seis', 'Cuatro'], correctAnswer: 'Diez', explanation: '"tien jaar oud". Dos son los metros que mide y seis, las personas.' },
        { id: 'm5l4lz-3', type: 'multiple_choice', prompt: '¿Para qué edad es la bici?', options: ['De 4 a 6 años', 'De 6 a 10 años', 'Para adultos', 'De 2 a 4 años'], correctAnswer: 'De 4 a 6 años', explanation: '"voor kinderen van vier tot zes jaar".' },
        { id: 'm5l4lz-4', type: 'true_false', prompt: 'La bici de niño está muy usada.', correctAnswer: 'falso', explanation: '"De fiets is bijna nieuw" = está casi nueva.' },
        { id: 'm5l4lz-5', type: 'multiple_choice', prompt: '¿Por qué es tan barata la tienda de campaña?', options: ['Porque tiene un agujero pequeño', 'Porque es muy vieja', 'Porque es pesada', 'Porque es para dos personas'], correctAnswer: 'Porque tiene un agujero pequeño', explanation: '"maar hij heeft een klein gat. Daarom kost hij maar twintig euro."' },
        { id: 'm5l4lz-6', type: 'multiple_choice', prompt: '¿Qué cosa no cuesta nada?', options: ['El armario', 'La tienda de campaña', 'El balón', 'La mesa'], correctAnswer: 'El armario', explanation: '"De kast is gratis".' },
        { id: 'm5l4lz-7', type: 'multiple_choice', prompt: '¿Qué problema tiene recoger el armario?', options: ['Es un tercer piso sin ascensor', 'Solo se puede el sábado', 'Está en otra ciudad', 'Es muy caro'], correctAnswer: 'Es un tercer piso sin ascensor', explanation: '"op de derde verdieping en er is geen lift".' },
        { id: 'm5l4lz-8', type: 'fill_blank', prompt: 'Een oude ___ voetbal. (leer)', correctAnswer: 'leren', hint: 'el adjetivo dice de qué está hecho', explanation: 'Material → -en: een leren bal.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d4',
        title: 'Gesprek – Een proefles in de sportschool',
        context: 'David quiere apuntarse a un gimnasio nuevo. Una empleada le enseña el gimnasio antes de su clase de prueba.',
        lines: [
          { id: 'm5d4-1', speaker: 'Medewerker', dutch: 'Welkom bij Sportschool Fit! Is dit je eerste keer hier?', spanish: '¡Bienvenido a Sportschool Fit! ¿Es tu primera vez aquí?' },
          { id: 'm5d4-2', speaker: 'David', dutch: 'Ja, ik wil graag een proefles doen.', spanish: 'Sí, me gustaría hacer una clase de prueba.' },
          { id: 'm5d4-3', speaker: 'Medewerker', dutch: 'Leuk! Dit is de grote zaal. Hier staan de zware gewichten.', spanish: '¡Genial! Esta es la sala grande. Aquí están las pesas pesadas.' },
          { id: 'm5d4-4', speaker: 'David', dutch: 'Die zijn wel heel zwaar. Hebben jullie ook lichte gewichten?', spanish: 'Esas sí que pesan mucho. ¿Tenéis también pesas ligeras?' },
          { id: 'm5d4-5', speaker: 'Medewerker', dutch: 'Natuurlijk. Die liggen daar, bij het grote raam.', spanish: 'Claro. Están allí, junto a la ventana grande.' },
          { id: 'm5d4-6', speaker: 'David', dutch: 'En wat is daar, achter die deur?', spanish: '¿Y qué hay allí, detrás de esa puerta?' },
          { id: 'm5d4-7', speaker: 'Medewerker', dutch: 'Dat is de kleine zaal. Daar hebben we yogales. Het is een rustige les, heel fijn na het werk.', spanish: 'Esa es la sala pequeña. Allí tenemos clase de yoga. Es una clase tranquila, muy agradable después del trabajo.' },
          { id: 'm5d4-8', speaker: 'David', dutch: "Is de sportschool 's avonds druk?", spanish: '¿Hay mucha gente en el gimnasio por la noche?' },
          { id: 'm5d4-9', speaker: 'Medewerker', dutch: 'Om zes uur is het erg druk. Na negen uur is het rustig.', spanish: 'A las seis hay muchísima gente. Después de las nueve está tranquilo.' },
          { id: 'm5d4-10', speaker: 'David', dutch: 'En hoe duur is een abonnement?', spanish: '¿Y cuánto cuesta una cuota?' },
          { id: 'm5d4-11', speaker: 'Medewerker', dutch: 'Een maand kost dertig euro. En je krijgt een gratis handdoek.', spanish: 'Un mes cuesta treinta euros. Y te llevas una toalla gratis.' },
          { id: 'm5d4-12', speaker: 'David', dutch: 'Een gratis handdoek? Dan word ik lid!', spanish: '¿Una toalla gratis? ¡Entonces me apunto!' },
        ],
      },
      exercises: [
        { id: 'm5d4q-1', type: 'multiple_choice', prompt: '¿Qué quiere hacer David hoy?', options: ['Una clase de prueba', 'Una clase de yoga', 'Comprar pesas', 'Darse de baja'], correctAnswer: 'Una clase de prueba', explanation: '"ik wil graag een proefles doen".' },
        { id: 'm5d4q-2', type: 'multiple_choice', prompt: '¿Dónde están las pesas ligeras?', options: ['Junto a la ventana grande', 'En la sala pequeña', 'Detrás de la puerta', 'En la entrada'], correctAnswer: 'Junto a la ventana grande', explanation: '"Die liggen daar, bij het grote raam."' },
        { id: 'm5d4q-3', type: 'multiple_choice', prompt: '¿Qué hay en la sala pequeña?', options: ['Clase de yoga', 'Las pesas pesadas', 'Una cafetería', 'Las duchas'], correctAnswer: 'Clase de yoga', explanation: '"Daar hebben we yogales."' },
        { id: 'm5d4q-4', type: 'multiple_choice', prompt: '¿A qué hora hay más gente en el gimnasio?', options: ['A las seis', 'Después de las nueve', 'Por la mañana', 'A mediodía'], correctAnswer: 'A las seis', explanation: '"Om zes uur is het erg druk."' },
        { id: 'm5d4q-5', type: 'multiple_choice', prompt: '¿Cuánto cuesta un mes?', options: ['30 euros', '13 euros', '40 euros', '9 euros'], correctAnswer: '30 euros', explanation: '"Een maand kost dertig euro."' },
        { id: 'm5d4q-6', type: 'multiple_choice', prompt: '¿Qué le regalan al apuntarse?', options: ['Una toalla', 'Una botella de agua', 'Una clase de yoga', 'Un mes gratis'], correctAnswer: 'Una toalla', explanation: '"je krijgt een gratis handdoek".' },
        { id: 'm5d4q-7', type: 'true_false', prompt: 'La clase de yoga es una clase muy intensa.', correctAnswer: 'falso', explanation: '"Het is een rustige les" = es una clase tranquila.' },
        { id: 'm5d4q-8', type: 'fill_blank', prompt: 'Hier staan de ___ gewichten. (zwaar)', correctAnswer: 'zware', hint: 'delante del sustantivo, con de', explanation: 'De gewichten (plural) → zware, con -e. Y zwaar pierde una a: zwa-re.' },
      ],
    },
    {
      // Spreken: de oído al dibujo con los contrarios (cada ronda con cuatro
      // dibujos distintos), y tres situaciones donde la -e se oye.
      type: 'spreken',
      title: 'Hoe is het?',
      intro: 'Escucha el adjetivo y toca el dibujo. Al final, tres frases: elige la que suena bien.',
      exercises: [
        { id: 'm5l4sp-1', type: 'listen_choose_image', prompt: 'koud (frío)', promptNl: 'koud', options: ['koud', 'warm', 'blij', 'verdrietig'], optionImages: ['❄️', '🔥', '😊', '😢'], correctAnswer: 'koud' },
        { id: 'm5l4sp-2', type: 'listen_choose_image', prompt: 'verdrietig (triste)', promptNl: 'verdrietig', options: ['verdrietig', 'blij', 'koud', 'oud'], optionImages: ['😢', '😊', '❄️', '🏚️'], correctAnswer: 'verdrietig' },
        { id: 'm5l4sp-3', type: 'listen_choose_image', prompt: 'zwaar (pesado)', promptNl: 'zwaar', options: ['zwaar', 'licht', 'groot', 'klein'], optionImages: ['⚓', '🪶', '🐘', '🐭'], correctAnswer: 'zwaar' },
        { id: 'm5l4sp-4', type: 'listen_choose_image', prompt: 'klein (pequeño)', promptNl: 'klein', options: ['klein', 'groot', 'nieuw', 'laat'], optionImages: ['🐭', '🐘', '✨', '🌙'], correctAnswer: 'klein' },
        { id: 'm5l4sp-5', type: 'listen_choose_image', prompt: 'vroeg (temprano)', promptNl: 'vroeg', options: ['vroeg', 'laat', 'warm', 'druk'], optionImages: ['🌅', '🌙', '🔥', '👥'], correctAnswer: 'vroeg' },
        { id: 'm5l4sp-6', type: 'listen_choose_image', prompt: 'rustig (tranquilo)', promptNl: 'rustig', options: ['rustig', 'druk', 'saai', 'vol'], optionImages: ['🧘', '👥', '🥱', '🥛'], correctAnswer: 'rustig' },
        { id: 'm5l4sp-7', type: 'listen_choose_image', prompt: 'leeg (vacío)', promptNl: 'leeg', options: ['leeg', 'vol', 'licht', 'mooi'], optionImages: ['🫙', '🥛', '🪶', '🌸'], correctAnswer: 'leeg' },
        { id: 'm5l4sp-8', type: 'listen_choose_image', prompt: 'houten (de madera)', promptNl: 'houten', options: ['houten', 'gouden', 'stenen', 'leren'], optionImages: ['🪵', '🥇', '🧱', '👞'], correctAnswer: 'houten' },
        { id: 'm5l4sp-9', type: 'spreken_choose', promptNl: 'Je vertelt over een film. Hij is leuk.', prompt: 'Le cuentas a alguien que es una película divertida.', options: ['Het is een leuke film.', 'Het is een leuk film.', 'Het is een leuken film.'], correctAnswer: 'Het is een leuke film.', explanation: 'De film es de de: delante del sustantivo, siempre -e.' },
        { id: 'm5l4sp-10', type: 'spreken_choose', promptNl: 'Je raadt je vriend het Rijksmuseum aan.', prompt: 'Le recomiendas a un amigo el Rijksmuseum: es un museo grande.', options: ['Het is een groot museum.', 'Het is een grote museum.', 'Het is een groten museum.'], correctAnswer: 'Het is een groot museum.', explanation: 'Het museum + een: sin -e. Es la única excepción.' },
        { id: 'm5l4sp-11', type: 'spreken_choose', promptNl: 'Je tafel is van hout.', prompt: 'Cuentas que tu mesa es de madera.', options: ['Ik heb een houten tafel.', 'Ik heb een hout tafel.', 'Ik heb een houte tafel.'], correctAnswer: 'Ik heb een houten tafel.', explanation: 'Material → -en: houten.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l4e-1', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "saai"', options: ['aburrido', 'divertido', 'triste', 'tranquilo'], correctAnswer: 'aburrido' },
        { id: 'm5l4e-2', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "druk"', options: ['concurrido', 'tranquilo', 'lento', 'pesado'], correctAnswer: 'concurrido' },
        { id: 'm5l4e-3', type: 'listen_translate', prompt: 'Escucha y traduce: "Het is een leuke film"', options: ['Es', 'una', 'película', 'divertida', 'aburrida', 'un', 'libro'], correctAnswer: 'Es una película divertida' },
        { id: 'm5l4e-4', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik heb een houten tafel"', options: ['Tengo', 'una', 'mesa', 'de', 'madera', 'piedra', 'silla'], correctAnswer: 'Tengo una mesa de madera' },
        { id: 'm5l4e-5', type: 'listen_translate', prompt: 'Escucha y traduce: "Het museum is groot"', options: ['El', 'museo', 'es', 'grande', 'pequeño', 'parque'], correctAnswer: 'El museo es grande' },
        { id: 'm5l4e-6', type: 'listen_translate', prompt: 'Escucha y traduce: "Deze oefening is moeilijk"', options: ['Este', 'ejercicio', 'es', 'difícil', 'fácil', 'Ese', 'Esta'], correctAnswer: 'Este ejercicio es difícil' },
        { id: 'm5l4e-7', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn oma is altijd blij"', options: ['Mi', 'abuela', 'siempre', 'está', 'contenta', 'triste', 'abuelo'], correctAnswer: 'Mi abuela siempre está contenta', alsoAccept: ['Mi abuela está siempre contenta'] },
        { id: 'm5l4e-8', type: 'fill_blank', prompt: 'het ___ gewicht (zwaar)', correctAnswer: 'zware', hint: 'con het delante, el adjetivo lleva -e; ojo con la vocal', explanation: 'zwaar → zware: cae una a, como en el plural.' },
        { id: 'm5l4e-9', type: 'fill_blank', prompt: 'de ___ vraag (interessant)', correctAnswer: 'interessante', hint: 'con de delante' },
        { id: 'm5l4e-10', type: 'fill_blank', prompt: 'de ___ tekening (mooi)', correctAnswer: 'mooie', hint: 'con de delante' },
        { id: 'm5l4e-11', type: 'fill_blank', prompt: 'de ___ tuin (groen)', correctAnswer: 'groene', hint: 'con de delante' },
        { id: 'm5l4e-12', type: 'fill_blank', prompt: 'het ___ huis (hout)', correctAnswer: 'houten', hint: 'el adjetivo dice de qué está hecho', explanation: 'Material → -en: het houten huis.' },
        { id: 'm5l4e-13', type: 'fill_blank', prompt: 'het ___ project (nieuw)', correctAnswer: 'nieuwe', hint: 'con het delante (sin een)' },
        { id: 'm5l4e-14', type: 'fill_blank', prompt: 'een ___ museum (groot)', correctAnswer: 'groot', hint: 'het museum, con een delante', explanation: 'Regla A: palabra de het + een → sin -e.' },
        { id: 'm5l4e-15', type: 'fill_blank', prompt: 'een ___ park (groen)', correctAnswer: 'groen', hint: 'het park, con een delante' },
        { id: 'm5l4e-16', type: 'fill_blank', prompt: 'een ___ huisdier (lief)', correctAnswer: 'lief', hint: 'het huisdier, con een delante' },
        { id: 'm5l4e-17', type: 'fill_blank', prompt: 'een ___ film (leuk)', correctAnswer: 'leuke', hint: 'de film: ¿es de de o de het?', explanation: 'La regla A solo vale con palabras de het. De film → een leuke film.' },
        { id: 'm5l4e-18', type: 'fill_blank', prompt: 'De nieuwe bioscoop heeft een ___ café. (fijn)', correctAnswer: 'fijn', hint: 'het café, con een delante', explanation: 'Het café + een → sin -e: een fijn café.' },
        { id: 'm5l4e-19', type: 'fill_blank', prompt: 'De grote sportschool is dichtbij het ___ winkelcentrum. (modern)', correctAnswer: 'moderne', hint: 'con het delante, sin een', explanation: 'Con het (y sin een) sí lleva -e: het moderne winkelcentrum.' },
        { id: 'm5l4e-20', type: 'fill_blank', prompt: 'Schaatsen op ijs is een ___ ervaring. (bijzonder)', correctAnswer: 'bijzondere', hint: 'de ervaring, con een delante' },
        { id: 'm5l4e-21', type: 'fill_blank', prompt: 'Het museum is ___. (groot)', correctAnswer: 'groot', hint: 'el adjetivo va detrás de is', explanation: 'Detrás de is / zijn, nunca -e.' },
        { id: 'm5l4e-22', type: 'multiple_choice', prompt: '¿Cuál es correcta?', options: ['een groot museum', 'een grote museum', 'een groten museum', 'een groots museum'], correctAnswer: 'een groot museum', explanation: 'Het museum + een → sin -e.' },
        { id: 'm5l4e-23', type: 'multiple_choice', prompt: '"Una medalla de oro" se dice…', options: ['een gouden medaille', 'een goud medaille', 'een goude medaille', 'een gouds medaille'], correctAnswer: 'een gouden medaille', explanation: 'Material → -en: gouden.' },
        { id: 'm5l4e-24', type: 'multiple_choice', prompt: '¿Cuál de estos materiales NO añade -en?', options: ['plastic', 'hout', 'goud', 'steen'], correctAnswer: 'plastic', explanation: 'Los materiales nuevos no cambian: een plastic tas. Los otros: houten, gouden, stenen.' },
        { id: 'm5l4e-25', type: 'multiple_choice', prompt: 'Lo contrario de "druk" es…', options: ['rustig', 'saai', 'leeg', 'laat'], correctAnswer: 'rustig', explanation: 'Druk (con mucha gente) – rustig (tranquilo).' },
        { id: 'm5l4e-26', type: 'multiple_choice', prompt: 'Lo contrario de "makkelijk" es…', options: ['moeilijk', 'zwaar', 'lelijk', 'zwak'], correctAnswer: 'moeilijk' },
        { id: 'm5l4e-27', type: 'match_pairs', prompt: 'Une cada adjetivo con su contrario', correctAnswer: '', pairs: [
          { left: 'warm', right: 'koud' },
          { left: 'vroeg', right: 'laat' },
          { left: 'vol', right: 'leeg' },
          { left: 'sterk', right: 'zwak' },
          { left: 'blij', right: 'verdrietig' },
        ] },
        { id: 'm5l4e-28', type: 'match_pairs', prompt: 'Une cada adjetivo con su traducción', correctAnswer: '', pairs: [
          { left: 'mooi', right: 'bonito' },
          { left: 'saai', right: 'aburrido' },
          { left: 'nieuw', right: 'nuevo' },
          { left: 'licht', right: 'ligero' },
          { left: 'klein', right: 'pequeño' },
        ] },
        { id: 'm5l4e-29', type: 'odd_one_out', prompt: '¿Cuál NO dice de qué está hecho algo?', options: ['groene', 'houten', 'gouden', 'stenen'], correctAnswer: 'groene', explanation: 'Groene es un color. Las otras son materiales: madera, oro, piedra.' },
        { id: 'm5l4e-30', type: 'true_false', prompt: 'Detrás de "is" el adjetivo no lleva -e: "De film is leuk".', correctAnswer: 'verdadero' },
        { id: 'm5l4e-31', type: 'true_false', prompt: '"Een groen park" debería llevar -e: "een groene park".', correctAnswer: 'falso', explanation: 'Het park + een: sin -e. Es la regla A.' },
        { id: 'm5l4e-32', type: 'order_sentence', prompt: 'Ordena: "Montar en bici es un hobby divertido."', options: ['Fietsen', 'is', 'een', 'leuke', 'hobby'], correctAnswer: 'Fietsen is een leuke hobby' },
        { id: 'm5l4e-33', type: 'order_sentence', prompt: 'Ordena: "El cine nuevo tiene una cafetería agradable."', options: ['De', 'nieuwe', 'bioscoop', 'heeft', 'een', 'fijn', 'café'], correctAnswer: 'De nieuwe bioscoop heeft een fijn café' },
        { id: 'm5l4e-34', type: 'write_answer', prompt: 'Escribe en neerlandés: "un museo grande"', correctAnswer: 'een groot museum', hint: 'het museum' },
        { id: 'm5l4e-35', type: 'write_answer', prompt: 'Escribe en neerlandés: "una mesa de madera"', correctAnswer: 'een houten tafel', hint: 'material → -en' },
        { id: 'm5l4e-36', type: 'emoji_choice', prompt: '¿Qué emoji representa "een gouden medaille"?', options: ['🥇', '🪵', '🧱', '👞'], correctAnswer: '🥇' },
        { id: 'm5l4e-37', type: 'emoji_choice', prompt: '¿Qué emoji representa "koud"?', options: ['❄️', '🔥', '🌅', '🌙'], correctAnswer: '❄️' },
        { id: 'm5l4e-38', type: 'letter_dash', prompt: 'Completa: "triste"', correctAnswer: 'verdrietig', hint: 'lo contrario de blij' },
        { id: 'm5l4e-39', type: 'word_scramble', prompt: '¿Cómo se dice "fácil"?', correctAnswer: 'makkelijk', hint: 'lo contrario de moeilijk' },
      ],
    },
    { type: 'review' },
  ],
};

const m5_les5: Lesson = {
  id: 'm5-les-5-vergelijken',
  moduleId: 'vrije-tijd',
  title: 'Les 5 — Trappen van vergelijking',
  subtitle: 'Comparar: net zo … als, -er dan, het -st',
  order: 5,
  learningObjective: 'Comparar tus hobbies: net zo leuk als, leuker dan, het leukst',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Trappen van vergelijking',
      intro: 'Los grados del adjetivo sirven para comparar: **tan** bonito **como**, **más** bonito **que**, **el más** bonito. En neerlandés casi siempre basta con añadir **-er** o **-st** al adjetivo.',
      objectives: [
        'Conocer los grados de comparación: igualdad, superioridad e inferioridad',
        'Saber formar el superlativo',
        'Formar frases cortas de comparación sobre hobbies y tiempo libre',
      ],
      sections: [
        {
          heading: '🪜 Los tres grados',
          items: [
            { nl: 'groot', es: 'grande (la forma base)' },
            { nl: 'groter', es: 'más grande' },
            { nl: 'het grootst', es: 'el más grande' },
            { nl: 'De groene appel is groter dan de rode appel.', es: 'La manzana verde es más grande que la roja.' },
          ],
        },
        {
          heading: '🟰 Igualdad: net zo … als',
          body: '**net zo + adjetivo + als** = tan … como. Aquí el adjetivo **no cambia**.',
          items: [
            { nl: 'Dit park is net zo mooi als dat park.', es: 'Este parque es tan bonito como ese parque.' },
            { nl: 'Padel is net zo leuk als tennis.', es: 'El pádel es tan divertido como el tenis.' },
          ],
        },
        {
          heading: '⬆️ Más … que: -er dan',
          body: '**adjetivo + -er + dan**. La ortografía cambia como en el plural: groot → **groter**, sportief → **sportiever**. Si el adjetivo termina en **-r**, se añade **-der**: duur → **duurder**. Si cuesta pronunciarlo, el superlativo se hace con **meest**: logisch, logischer, het meest logisch.',
          items: [
            { nl: 'Dit park is mooier dan dat park.', es: 'Este parque es más bonito que ese parque.' },
            { nl: 'Deze sportschool is groter dan die sportschool.', es: 'Este gimnasio es más grande que ese gimnasio.' },
            { nl: 'Uit eten gaan is duurder dan naar de bioscoop gaan.', es: 'Salir a comer es más caro que ir al cine.' },
          ],
        },
        {
          heading: '⬇️ Menos … que: minder … dan',
          items: [
            { nl: 'Wandelen is minder zwaar dan rennen.', es: 'Caminar es menos duro que correr.' },
          ],
        },
        {
          heading: '🏆 El superlativo: het … -st',
          body: 'Solo, detrás de is: **het mooist**. Delante del sustantivo lleva **-e**: **het mooiste park**, **de grootste auto**. Con palabras largas se usa **meest**: het meest interessant.',
          items: [
            { nl: 'Dit park is het mooist.', es: 'Este parque es el más bonito.' },
            { nl: 'Het is het mooiste park.', es: 'Es el parque más bonito.' },
            { nl: 'Dit feest is het leukst. Het is het leukste feest.', es: 'Esta fiesta es la más divertida. Es la fiesta más divertida.' },
            { nl: 'Welke schoenen zijn het meest comfortabel?', es: '¿Qué zapatos son los más cómodos?' },
          ],
        },
        {
          heading: '⚠️ Las formas irregulares',
          body: 'No siguen la regla de -er y -st: hay que aprenderlas de memoria.',
          items: [
            { nl: 'goed · beter · best', es: 'bueno · mejor · el mejor' },
            { nl: 'veel · meer · meest', es: 'mucho · más · lo que más' },
            { nl: 'weinig · minder · minst', es: 'poco · menos · lo que menos' },
            { nl: 'graag · liever · liefst', es: 'con gusto · preferir · lo que más gusta' },
          ],
        },
      ],
      tip: 'Para decir lo que prefieres no se usa beter, se usa **liever**: **Ik lees liever een boek** = prefiero leer un libro. Beter es "mejor" de calidad: **Dit boek is beter.**',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l5v-leuk', dutch: 'leuk, leuker, het leukst', spanish: 'divertido, más divertido, el más divertido', article: null, emoji: '😄', color: '#1D0084', exampleNl: 'Voetballen is leuker dan tennissen.', exampleEs: 'Jugar al fútbol es más divertido que jugar al tenis.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-mooi', dutch: 'mooi, mooier, het mooist', spanish: 'bonito, más bonito, el más bonito', article: null, emoji: '🌸', color: '#025dc7', exampleNl: 'Wat vind jij het mooiste schilderij?', exampleEs: '¿Qué cuadro te parece el más bonito?', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-groot', dutch: 'groot, groter, het grootst', spanish: 'grande, más grande, el más grande', article: null, emoji: '🐘', color: '#4da3ff', exampleNl: 'Deze sportschool is groter dan die sportschool.', exampleEs: 'Este gimnasio es más grande que ese gimnasio.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-duur', dutch: 'duur, duurder, het duurst', spanish: 'caro, más caro, el más caro', article: null, emoji: '💸', color: '#1D0084', exampleNl: 'Uit eten gaan is duurder dan naar de bioscoop gaan.', exampleEs: 'Salir a comer es más caro que ir al cine.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-goedkoop', dutch: 'goedkoop, goedkoper, het goedkoopst', spanish: 'barato, más barato, el más barato', article: null, emoji: '🏷️', color: '#025dc7', exampleNl: 'De voetbalclub is het goedkoopst.', exampleEs: 'El club de fútbol es lo más barato.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-snel', dutch: 'snel, sneller, het snelst', spanish: 'rápido, más rápido, el más rápido', article: null, emoji: '⚡', color: '#4da3ff', exampleNl: 'Mijn broer rent sneller dan ik.', exampleEs: 'Mi hermano corre más rápido que yo.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-oud', dutch: 'oud, ouder, het oudst', spanish: 'viejo / mayor, más viejo / mayor, el mayor', article: null, emoji: '👴', color: '#1D0084', exampleNl: 'Mijn zus is ouder dan ik.', exampleEs: 'Mi hermana es mayor que yo.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-sportief', dutch: 'sportief, sportiever, het sportiefst', spanish: 'deportista, más deportista, el más deportista', article: null, emoji: '🏅', color: '#025dc7', exampleNl: 'Anna is sportiever dan David.', exampleEs: 'Anna es más deportista que David.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-gezellig', dutch: 'gezellig, gezelliger, het gezelligst', spanish: 'acogedor, más acogedor, el más acogedor', article: null, emoji: '🕯️', color: '#4da3ff', exampleNl: 'Dit café is het gezelligst.', exampleEs: 'Este café es el más acogedor.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-interessant', dutch: 'interessant, interessanter, het meest interessant', spanish: 'interesante, más interesante, el más interesante', article: null, emoji: '🔍', color: '#1D0084', exampleNl: 'Dit boek is interessant, maar dat boek is interessanter.', exampleEs: 'Este libro es interesante, pero ese libro es más interesante.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-goed', dutch: 'goed, beter, het best', spanish: 'bueno, mejor, el mejor', article: null, emoji: '👍', color: '#025dc7', exampleNl: 'Wie is jouw beste vriendin?', exampleEs: '¿Quién es tu mejor amiga?', category: 'onregelmatig', difficulty: 'A1' },
        { id: 'm5l5v-veel', dutch: 'veel, meer, het meest', spanish: 'mucho, más, lo que más', article: null, emoji: '➕', color: '#4da3ff', exampleNl: 'Welke hobby doe jij het meest?', exampleEs: '¿Qué hobby haces más?', category: 'onregelmatig', difficulty: 'A1' },
        { id: 'm5l5v-weinig', dutch: 'weinig, minder, het minst', spanish: 'poco, menos, lo que menos', article: null, emoji: '➖', color: '#1D0084', exampleNl: 'Wandelen is minder zwaar dan rennen.', exampleEs: 'Caminar es menos duro que correr.', category: 'onregelmatig', difficulty: 'A1' },
        { id: 'm5l5v-graag', dutch: 'graag, liever, het liefst', spanish: 'con gusto, preferir, lo que más me gusta', article: null, emoji: '💙', color: '#025dc7', exampleNl: 'Ik lees liever een boek.', exampleEs: 'Prefiero leer un libro.', category: 'onregelmatig', difficulty: 'A1' },
        { id: 'm5l5v-netzo', dutch: 'net zo … als', spanish: 'tan … como', article: null, emoji: '🟰', color: '#4da3ff', exampleNl: 'Dit park is net zo mooi als dat park.', exampleEs: 'Este parque es tan bonito como ese parque.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-dan', dutch: 'dan', spanish: 'que (al comparar)', article: null, emoji: '⚖️', color: '#1D0084', exampleNl: 'Fietsen is leuker dan rennen.', exampleEs: 'Ir en bici es más divertido que correr.', category: 'vergelijken', difficulty: 'A1' },
        { id: 'm5l5v-schilderij', dutch: 'het schilderij', spanish: 'el cuadro', article: 'het', emoji: '🖼️', color: '#025dc7', exampleNl: 'Dit is het mooiste schilderij van het museum.', exampleEs: 'Este es el cuadro más bonito del museo.', category: 'vrije tijd', difficulty: 'A1' },
        { id: 'm5l5v-uiteten', dutch: 'uit eten gaan', spanish: 'salir a comer, salir a cenar', article: null, emoji: '🍽️', color: '#4da3ff', exampleNl: 'Op vrijdag gaan we uit eten.', exampleEs: 'Los viernes salimos a cenar.', category: 'vrije tijd', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l5f-1', dutch: 'Voetballen is leuker dan tennissen, maar zwemmen is het leukst.', spanish: 'Jugar al fútbol es más divertido que jugar al tenis, pero nadar es lo más divertido.' },
        { id: 'm5l5f-2', dutch: 'Dit boek is interessant, maar dat boek is interessanter.', spanish: 'Este libro es interesante, pero ese libro es más interesante.' },
        { id: 'm5l5f-3', dutch: 'Wat vind jij het mooiste schilderij?', spanish: '¿Qué cuadro te parece el más bonito?' },
        { id: 'm5l5f-4', dutch: 'Welke schoenen zijn het meest comfortabel?', spanish: '¿Qué zapatos son los más cómodos?' },
        { id: 'm5l5f-5', dutch: 'Welke hobby doe jij het meest?', spanish: '¿Qué hobby haces más?' },
        { id: 'm5l5f-6', dutch: 'Wie is jouw beste vriendin?', spanish: '¿Quién es tu mejor amiga?' },
        { id: 'm5l5f-7', dutch: 'Ik hou van sporten, maar zingen vind ik prettiger.', spanish: 'Me gusta hacer deporte, pero cantar me parece más agradable.' },
        { id: 'm5l5f-8', dutch: 'Uit eten gaan is duurder dan naar de bioscoop gaan.', spanish: 'Salir a comer es más caro que ir al cine.' },
        { id: 'm5l5f-9', dutch: 'Dit park is net zo mooi als dat park.', spanish: 'Este parque es tan bonito como ese parque.' },
        { id: 'm5l5f-10', dutch: 'Ik lees liever een boek.', spanish: 'Prefiero leer un libro.' },
        { id: 'm5l5f-11', dutch: 'Wat doe je het liefst in het weekend?', spanish: '¿Qué es lo que más te gusta hacer el fin de semana?' },
        { id: 'm5l5f-12', dutch: 'Wandelen is minder zwaar dan rennen.', spanish: 'Caminar es menos duro que correr.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Sporten in Eindhoven',
      textNl: `Sporten in Eindhoven: wat past bij jou?

Wil je meer bewegen? In Eindhoven kun je op veel plekken sporten. We vergelijken vier sporten.

De sportschool
Een abonnement kost dertig euro per maand. De sportschool is elke dag open, van zeven uur 's ochtends tot elf uur 's avonds. Dat zijn de langste openingstijden van de vier.

Het zwembad
Een maandkaart voor het zwembad kost twintig euro. Dat is goedkoper dan de sportschool. Het zwembad is wel minder lang open, want het sluit om negen uur 's avonds.

De voetbalclub
De voetbalclub is het goedkoopst. Je betaalt twaalf euro per maand. Maar je traint twee keer per week en op zaterdag speel je een wedstrijd.

Padel
Padel is het duurst. Een uur op de baan kost vierentwintig euro voor vier personen. Het is net zo gezellig als voetbal, en je speelt wanneer je wilt.

Wat kies je?
Wil je zelf bepalen wanneer je sport? Dan is de sportschool het best. Wil je weinig betalen? Kies dan de voetbalclub.`,
      textEs: `Hacer deporte en Eindhoven: ¿qué te va a ti?

¿Quieres moverte más? En Eindhoven puedes hacer deporte en muchos sitios. Comparamos cuatro deportes.

El gimnasio
La cuota cuesta treinta euros al mes. El gimnasio abre todos los días, de siete de la mañana a once de la noche. Es el horario más largo de los cuatro.

La piscina
Un bono mensual para la piscina cuesta veinte euros. Es más barato que el gimnasio. Pero la piscina abre menos horas, porque cierra a las nueve de la noche.

El club de fútbol
El club de fútbol es lo más barato. Pagas doce euros al mes. Pero entrenas dos veces por semana y los sábados juegas un partido.

Pádel
El pádel es lo más caro. Una hora de pista cuesta veinticuatro euros para cuatro personas. Es tan ameno como el fútbol, y juegas cuando quieres.

¿Qué eliges?
¿Quieres decidir tú cuándo haces deporte? Entonces lo mejor es el gimnasio. ¿Quieres pagar poco? Elige entonces el club de fútbol.`,
      exercises: [
        { id: 'm5l5lz-1', type: 'multiple_choice', prompt: '¿Qué opción es la más barata?', options: ['El club de fútbol', 'La piscina', 'El gimnasio', 'El pádel'], correctAnswer: 'El club de fútbol', explanation: '"De voetbalclub is het goedkoopst": doce euros al mes.' },
        { id: 'm5l5lz-2', type: 'multiple_choice', prompt: '¿Qué opción es la más cara?', options: ['El pádel', 'El gimnasio', 'La piscina', 'El club de fútbol'], correctAnswer: 'El pádel', explanation: '"Padel is het duurst."' },
        { id: 'm5l5lz-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta el bono mensual de la piscina?', options: ['20 euros', '30 euros', '12 euros', '24 euros'], correctAnswer: '20 euros', explanation: '"Een maandkaart voor het zwembad kost twintig euro."' },
        { id: 'm5l5lz-4', type: 'true_false', prompt: 'La piscina abre más horas que el gimnasio.', correctAnswer: 'falso', explanation: '"Het zwembad is wel minder lang open": cierra a las nueve; el gimnasio, a las once.' },
        { id: 'm5l5lz-5', type: 'multiple_choice', prompt: '¿A qué hora cierra el gimnasio?', options: ['A las once de la noche', 'A las nueve de la noche', 'A las siete', 'Nunca cierra'], correctAnswer: 'A las once de la noche', explanation: '"tot elf uur \'s avonds".' },
        { id: 'm5l5lz-6', type: 'multiple_choice', prompt: '¿Qué tienes que hacer en el club de fútbol?', options: ['Entrenar dos veces por semana y jugar el sábado', 'Ir solo cuando quieras', 'Pagar 24 euros la hora', 'Jugar solo los domingos'], correctAnswer: 'Entrenar dos veces por semana y jugar el sábado', explanation: '"je traint twee keer per week en op zaterdag speel je een wedstrijd".' },
        { id: 'm5l5lz-7', type: 'multiple_choice', prompt: 'Según el texto, ¿qué es lo mejor si quieres decidir tú cuándo haces deporte?', options: ['El gimnasio', 'El club de fútbol', 'La piscina', 'El pádel'], correctAnswer: 'El gimnasio', explanation: '"Dan is de sportschool het best."' },
        { id: 'm5l5lz-8', type: 'fill_blank', prompt: 'Een maandkaart voor het zwembad is ___ dan de sportschool. (goedkoop)', correctAnswer: 'goedkoper', hint: 'comparativo: más barato', explanation: 'goedkoop → goedkoper: cae una o, como en el plural.' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d5',
        title: 'Gesprek – Museum of bioscoop?',
        context: 'Anna y David deciden qué hacer el fin de semana: ¿un museo o el cine?',
        lines: [
          { id: 'm5d5-1', speaker: 'Anna', dutch: 'Wat doen we dit weekend? Gaan we naar het museum of naar de bioscoop?', spanish: '¿Qué hacemos este fin de semana? ¿Vamos al museo o al cine?' },
          { id: 'm5d5-2', speaker: 'David', dutch: 'Hm. Een museum is interessanter, maar een film is leuker.', spanish: 'Mmm. Un museo es más interesante, pero una película es más divertida.' },
          { id: 'm5d5-3', speaker: 'Anna', dutch: 'Een film is ook duurder. Met mijn museumkaart is het museum gratis.', spanish: 'Una película también es más cara. Con mi tarjeta de museos, el museo es gratis.' },
          { id: 'm5d5-4', speaker: 'David', dutch: 'Ik heb geen museumkaart. Hoeveel kost een kaartje voor mij?', spanish: 'Yo no tengo tarjeta de museos. ¿Cuánto me cuesta a mí la entrada?' },
          { id: 'm5d5-5', speaker: 'Anna', dutch: 'Twintig euro. Dan is het museum net zo duur als de bioscoop.', spanish: 'Veinte euros. Entonces el museo es tan caro como el cine.' },
          { id: 'm5d5-6', speaker: 'David', dutch: 'Oké. Wat vind jij het leukst?', spanish: 'Vale. ¿Qué es lo que más te gusta a ti?' },
          { id: 'm5d5-7', speaker: 'Anna', dutch: 'Ik ga het liefst naar het Van Gogh Museum. Dat is mijn favoriete museum.', spanish: 'Lo que más me gusta es ir al Museo Van Gogh. Es mi museo favorito.' },
          { id: 'm5d5-8', speaker: 'David', dutch: 'Is het daar niet heel druk op zondag?', spanish: '¿No hay muchísima gente allí el domingo?' },
          { id: 'm5d5-9', speaker: 'Anna', dutch: 'Ja, zondag is de drukste dag. Op zaterdag is het rustiger.', spanish: 'Sí, el domingo es el día con más gente. El sábado está más tranquilo.' },
          { id: 'm5d5-10', speaker: 'David', dutch: 'Dan gaan we liever op zaterdag. En op zondag kijken we een film op de bank.', spanish: 'Entonces mejor vamos el sábado. Y el domingo vemos una película en el sofá.' },
          { id: 'm5d5-11', speaker: 'Anna', dutch: 'Dat is nog beter. En het goedkoopst!', spanish: 'Eso es todavía mejor. ¡Y lo más barato!' },
        ],
      },
      exercises: [
        { id: 'm5d5q-1', type: 'multiple_choice', prompt: '¿Entre qué dos planes dudan?', options: ['El museo o el cine', 'El gimnasio o la piscina', 'Un concierto o el teatro', 'Pasear o ir en bici'], correctAnswer: 'El museo o el cine', explanation: '"Gaan we naar het museum of naar de bioscoop?"' },
        { id: 'm5d5q-2', type: 'multiple_choice', prompt: 'Para David, ¿qué es más divertido?', options: ['Una película', 'Un museo', 'Los dos igual', 'Ninguno'], correctAnswer: 'Una película', explanation: '"Een museum is interessanter, maar een film is leuker."' },
        { id: 'm5d5q-3', type: 'multiple_choice', prompt: '¿Por qué el museo es gratis para Anna?', options: ['Porque tiene tarjeta de museos', 'Porque es domingo', 'Porque trabaja allí', 'Porque es estudiante'], correctAnswer: 'Porque tiene tarjeta de museos', explanation: '"Met mijn museumkaart is het museum gratis."' },
        { id: 'm5d5q-4', type: 'multiple_choice', prompt: '¿Cuánto le cuesta a David la entrada del museo?', options: ['20 euros', '12 euros', 'Nada', '30 euros'], correctAnswer: '20 euros', explanation: '"Twintig euro."' },
        { id: 'm5d5q-5', type: 'true_false', prompt: 'Para David, el museo es más caro que el cine.', correctAnswer: 'falso', explanation: '"het museum net zo duur als de bioscoop" = tan caro como el cine.' },
        { id: 'm5d5q-6', type: 'multiple_choice', prompt: '¿Qué día hay más gente en el museo?', options: ['El domingo', 'El sábado', 'El lunes', 'El viernes'], correctAnswer: 'El domingo', explanation: '"zondag is de drukste dag".' },
        { id: 'm5d5q-7', type: 'multiple_choice', prompt: '¿Qué deciden al final?', options: ['Museo el sábado y película en casa el domingo', 'Cine el sábado y museo el domingo', 'Solo el museo el domingo', 'Quedarse en casa los dos días'], correctAnswer: 'Museo el sábado y película en casa el domingo', explanation: '"Dan gaan we liever op zaterdag. En op zondag kijken we een film op de bank."' },
        { id: 'm5d5q-8', type: 'fill_blank', prompt: 'Op zaterdag is het ___. (rustig, más)', correctAnswer: 'rustiger', hint: 'comparativo: + -er', explanation: 'rustig → rustiger: más tranquilo.' },
      ],
    },
    {
      // Spreken: comparar en voz alta. Las opciones falsas son las
      // confusiones típicas: beter por liever, "goedste" por beste, meer por
      // het meest.
      type: 'spreken',
      title: 'Wat vind je leuker?',
      intro: 'Lee o escucha la situación y elige lo que dirías.',
      exercises: [
        { id: 'm5l5sp-1', type: 'spreken_choose', promptNl: 'Jouw fiets is twee jaar oud. De fiets van je vriend is tien jaar oud.', prompt: 'Tu bici tiene dos años y la de tu amigo, diez. Dices que la tuya es más nueva.', options: ['Mijn fiets is nieuwer.', 'Mijn fiets is ouder.', 'Mijn fiets is net zo nieuw.'], correctAnswer: 'Mijn fiets is nieuwer.', explanation: 'Más nueva → nieuwer. Ouder sería más vieja.' },
        { id: 'm5l5sp-2', type: 'spreken_choose', promptNl: 'Je vindt padel en tennis allebei even leuk.', prompt: 'El pádel y el tenis te gustan igual.', options: ['Padel is net zo leuk als tennis.', 'Padel is leuker dan tennis.', 'Padel is minder leuk dan tennis.'], correctAnswer: 'Padel is net zo leuk als tennis.', explanation: 'Igual → net zo … als, y el adjetivo no cambia.' },
        { id: 'm5l5sp-3', type: 'spreken_choose', promptNl: 'Je vriend vraagt of je wilt gamen. Je wilt liever lezen.', prompt: 'Tu amigo te propone jugar a videojuegos. Tú prefieres leer.', options: ['Ik lees liever een boek.', 'Ik lees beter een boek.', 'Ik lees meer een boek.'], correctAnswer: 'Ik lees liever een boek.', explanation: 'Preferir → liever (de graag). Beter es "mejor" de calidad.' },
        { id: 'm5l5sp-4', type: 'spreken_choose', promptNl: 'Je stelt je beste vriendin voor.', prompt: 'Presentas a tu mejor amiga.', options: ['Dit is mijn beste vriendin.', 'Dit is mijn goedste vriendin.', 'Dit is mijn meest goede vriendin.'], correctAnswer: 'Dit is mijn beste vriendin.', explanation: 'Goed es irregular: goed, beter, best. Y delante del sustantivo, con -e: beste.' },
        { id: 'm5l5sp-5', type: 'spreken_choose', promptNl: 'Een etentje in een restaurant kost meer dan een film.', prompt: 'Comentas que salir a cenar cuesta más que ir al cine.', options: ['Uit eten gaan is duurder dan naar de bioscoop gaan.', 'Uit eten gaan is goedkoper dan naar de bioscoop gaan.', 'Uit eten gaan is net zo duur als naar de bioscoop gaan.'], correctAnswer: 'Uit eten gaan is duurder dan naar de bioscoop gaan.', explanation: 'Más caro → duurder (duur termina en -r: + -der).' },
        { id: 'm5l5sp-6', type: 'spreken_choose', promptNl: 'Je wandelt vaker dan je fietst of zwemt.', prompt: 'De todos tus hobbies, pasear es el que más haces.', options: ['Ik wandel het meest.', 'Ik wandel meer.', 'Ik wandel het best.'], correctAnswer: 'Ik wandel het meest.', explanation: 'Lo que más → het meest. "Meer" necesita un "dan": más que algo.' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l5e-1', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "net zo groot als"', options: ['tan grande como', 'más grande que', 'el más grande', 'menos grande que'], correctAnswer: 'tan grande como' },
        { id: 'm5l5e-2', type: 'listen_and_choose', prompt: 'Escucha y elige qué significa: "het leukst"', options: ['lo más divertido', 'más divertido que', 'tan divertido como', 'divertido'], correctAnswer: 'lo más divertido' },
        { id: 'm5l5e-3', type: 'listen_translate', prompt: 'Escucha y traduce: "Fietsen is leuker dan rennen"', options: ['Ir', 'en', 'bici', 'es', 'más', 'divertido', 'que', 'correr', 'menos', 'caminar'], correctAnswer: 'Ir en bici es más divertido que correr' },
        { id: 'm5l5e-4', type: 'listen_translate', prompt: 'Escucha y traduce: "Mijn zus is ouder dan ik"', options: ['Mi', 'hermana', 'es', 'mayor', 'menor', 'que', 'yo', 'tú'], correctAnswer: 'Mi hermana es mayor que yo' },
        { id: 'm5l5e-5', type: 'listen_translate', prompt: 'Escucha y traduce: "Dit is het mooiste park"', options: ['Este', 'es', 'el', 'parque', 'más', 'bonito', 'menos', 'feo'], correctAnswer: 'Este es el parque más bonito' },
        { id: 'm5l5e-6', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik lees liever een boek"', options: ['Prefiero', 'leer', 'un', 'libro', 'Leo', 'mejor', 'película'], correctAnswer: 'Prefiero leer un libro' },
        { id: 'm5l5e-7', type: 'listen_translate', prompt: 'Escucha y traduce: "Wie is jouw beste vriend?"', options: ['Quién', 'es', 'tu', 'mejor', 'amigo', 'peor', 'novio'], correctAnswer: 'Quién es tu mejor amigo' },
        { id: 'm5l5e-8', type: 'fill_blank', prompt: 'nieuw → ___ (más nuevo)', correctAnswer: 'nieuwer', hint: 'comparativo: + -er' },
        { id: 'm5l5e-9', type: 'fill_blank', prompt: 'groot → ___ (más grande)', correctAnswer: 'groter', hint: 'comparativo; ojo con la vocal', explanation: 'groot → groter: cae una o, como en el plural (boot → boten).' },
        { id: 'm5l5e-10', type: 'fill_blank', prompt: 'groot → het ___ (el más grande)', correctAnswer: 'grootst', hint: 'superlativo: + -st' },
        { id: 'm5l5e-11', type: 'fill_blank', prompt: 'sportief → ___ (más deportista)', correctAnswer: 'sportiever', hint: 'comparativo; ojo con la f', explanation: 'f → v, como en el plural: sportief → sportiever.' },
        { id: 'm5l5e-12', type: 'fill_blank', prompt: 'gezellig → het ___ (el más acogedor)', correctAnswer: 'gezelligst', hint: 'superlativo: + -st' },
        { id: 'm5l5e-13', type: 'fill_blank', prompt: 'Voetballen is ___ dan tennissen. (leuk)', correctAnswer: 'leuker', hint: 'más … que' },
        { id: 'm5l5e-14', type: 'fill_blank', prompt: 'Voetballen is leuk, maar zwemmen is het ___. (leuk)', correctAnswer: 'leukst', hint: 'lo más…, solo detrás de is' },
        { id: 'm5l5e-15', type: 'fill_blank', prompt: 'Wat vind jij het ___ schilderij? (mooi)', correctAnswer: 'mooiste', hint: 'superlativo delante del sustantivo', explanation: 'Delante del sustantivo, el superlativo lleva -e: het mooiste schilderij.' },
        { id: 'm5l5e-16', type: 'fill_blank', prompt: 'Welke hobby doe jij het ___? (veel)', correctAnswer: 'meest', hint: 'veel es irregular' },
        { id: 'm5l5e-17', type: 'fill_blank', prompt: 'Wie is jouw ___ vriendin? (goed)', correctAnswer: 'beste', hint: 'goed es irregular, y va delante del sustantivo', explanation: 'goed – beter – best, y delante del sustantivo, con -e: jouw beste vriendin.' },
        { id: 'm5l5e-18', type: 'fill_blank', prompt: 'Uit eten gaan is ___ dan naar de bioscoop gaan. (duur)', correctAnswer: 'duurder', hint: 'termina en -r', explanation: 'Si el adjetivo termina en -r, el comparativo lleva -der: duur → duurder.' },
        { id: 'm5l5e-19', type: 'fill_blank', prompt: 'Dit park is net zo ___ als dat park. (mooi)', correctAnswer: 'mooi', hint: 'con net zo … als', explanation: 'Con net zo … als, el adjetivo no cambia.' },
        { id: 'm5l5e-20', type: 'multiple_choice', prompt: 'goed · beter · …', options: ['best', 'goedst', 'beterst', 'meest goed'], correctAnswer: 'best', explanation: 'Irregular: goed, beter, best.' },
        { id: 'm5l5e-21', type: 'multiple_choice', prompt: 'veel · … · meest', options: ['meer', 'veeler', 'minder', 'veelst'], correctAnswer: 'meer', explanation: 'Irregular: veel, meer, meest.' },
        { id: 'm5l5e-22', type: 'multiple_choice', prompt: 'graag · liever · …', options: ['liefst', 'graagst', 'leukst', 'meest graag'], correctAnswer: 'liefst', explanation: 'Irregular: graag, liever, liefst.' },
        { id: 'm5l5e-23', type: 'multiple_choice', prompt: 'Welke schoenen zijn het ___ comfortabel?', options: ['meest', 'meer', 'best', 'liefst'], correctAnswer: 'meest', explanation: 'Con palabras largas el superlativo se hace con meest: het meest comfortabel.' },
        { id: 'm5l5e-24', type: 'match_pairs', prompt: 'Une cada adjetivo con su comparativo', correctAnswer: '', pairs: [
          { left: 'goed', right: 'beter' },
          { left: 'veel', right: 'meer' },
          { left: 'weinig', right: 'minder' },
          { left: 'graag', right: 'liever' },
          { left: 'groot', right: 'groter' },
        ] },
        { id: 'm5l5e-25', type: 'odd_one_out', prompt: '¿Cuál NO es un comparativo?', options: ['lekker', 'groter', 'leuker', 'mooier'], correctAnswer: 'lekker', explanation: 'Lekker (rico) es la forma base: termina en -er, pero no compara. El comparativo es lekkerder.' },
        { id: 'm5l5e-26', type: 'true_false', prompt: 'Con "net zo … als" el adjetivo no cambia.', correctAnswer: 'verdadero', explanation: 'Dit park is net zo mooi als dat park.' },
        { id: 'm5l5e-27', type: 'true_false', prompt: 'El comparativo de "goed" es "goeder".', correctAnswer: 'falso', explanation: 'Es irregular: goed, beter, best.' },
        { id: 'm5l5e-28', type: 'true_false', prompt: 'Delante del sustantivo el superlativo lleva -e: "het mooiste park".', correctAnswer: 'verdadero', explanation: 'Solo, detrás de is, va sin -e: het park is het mooist.' },
        { id: 'm5l5e-29', type: 'order_sentence', prompt: 'Ordena: "Este parque es tan bonito como ese parque."', options: ['Dit', 'park', 'is', 'net', 'zo', 'mooi', 'als', 'dat', 'park'], correctAnswer: 'Dit park is net zo mooi als dat park' },
        { id: 'm5l5e-30', type: 'order_sentence', prompt: 'Ordena: "Salir a comer es más caro que ir al cine."', options: ['Uit', 'eten', 'gaan', 'is', 'duurder', 'dan', 'naar', 'de', 'bioscoop', 'gaan'], correctAnswer: 'Uit eten gaan is duurder dan naar de bioscoop gaan' },
        { id: 'm5l5e-31', type: 'write_answer', prompt: 'Escribe en neerlandés: "más grande que"', correctAnswer: 'groter dan', hint: 'el comparativo + la palabra de "que"' },
        { id: 'm5l5e-32', type: 'write_answer', prompt: 'Escribe en neerlandés: "tan divertido como"', correctAnswer: 'net zo leuk als', alsoAccept: ['even leuk als', 'zo leuk als'], hint: 'divertido = leuk' },
        { id: 'm5l5e-33', type: 'emoji_choice', prompt: '¿Qué animal es "het grootst"?', options: ['🐘', '🐭', '🐈', '🐕'], correctAnswer: '🐘', explanation: 'Het grootst = el más grande.' },
        { id: 'm5l5e-34', type: 'letter_dash', prompt: 'Completa: "mejor" (el comparativo de goed)', correctAnswer: 'beter', hint: 'irregular' },
        { id: 'm5l5e-35', type: 'word_scramble', prompt: '¿Cómo se dice "lo que más me gusta" (el superlativo de graag)?', correctAnswer: 'liefst', hint: 'graag · liever · …' },
      ],
    },
    { type: 'review' },
  ],
};

const m5_les6: Lesson = {
  id: 'm5-les-6-u-en-uu',
  moduleId: 'vrije-tijd',
  title: 'Les 6 — Uitspraak: u en uu',
  subtitle: 'La u de brug y la uu de muur',
  order: 6,
  learningObjective: 'Distinguir y pronunciar la u corta (brug) y la uu larga (muur)',
  estimatedMinutes: 30,
  blocks: [
    {
      type: 'summary',
      title: 'Uitspraak: u – uu',
      intro: 'La **u** y la **uu** no existen en español, y por eso cuesta oírlas. El reto de esta lección: que se oiga la diferencia entre **brug** (puente) y **muur** (pared).',
      objectives: [
        'Reconocer la diferencia entre la u y la uu',
        'Practicar la pronunciación de los dos sonidos',
        'Aprender palabras con u y uu',
      ],
      sections: [
        {
          heading: '🇪🇸 La u española no sirve aquí',
          body: 'La **u** de "unión" suena como la **oe** neerlandesa. Por eso "gurú" en neerlandés se escribe **goeroe**. La u y la uu neerlandesas son otros sonidos, parecidos a la u del francés.',
          items: [
            { nl: 'goeroe', es: 'gurú (oe = la u española)' },
            { nl: 'boek · bus · buurt', es: 'oe · u · uu: tres sonidos distintos' },
          ],
        },
        {
          heading: '👄 Cómo se hace la /u/ corta (brug)',
          body: 'Sale de la **i** de tip o kip. Di "i" y **redondea la boca** sin mover la lengua: la lengua va baja y toca los dientes de abajo.',
          items: [
            { nl: 'de bus', es: 'el autobús' },
            { nl: 'de brug', es: 'el puente' },
            { nl: 'de puzzel', es: 'el puzle' },
            { nl: 'augustus', es: 'agosto' },
            { nl: 'de hut', es: 'la cabaña' },
          ],
        },
        {
          heading: '😗 Cómo se hace la /uu/ larga (muur)',
          body: 'Sale de la **ie** de tien o zien. Di "ie" y **redondea todavía más la boca**: la lengua toca los dientes de abajo, pero está más tensa.',
          items: [
            { nl: 'de buurt', es: 'el barrio' },
            { nl: 'de muur', es: 'la pared' },
            { nl: 'de schuur', es: 'el cobertizo' },
            { nl: 'de natuur', es: 'la naturaleza' },
            { nl: 'de cultuur', es: 'la cultura' },
          ],
        },
        {
          heading: '✍️ Una sola u que suena /uu/',
          body: 'Si la **sílaba termina en u**, se escribe una sola u pero suena larga: **mu-ren**, **stu-de-ren**, **du-re**. Es la misma regla del plural (lección 2). Si detrás vienen dos consonantes, se queda uu: **buurt → buurten**.',
          items: [
            { nl: 'de muur → de muren', es: 'la pared → las paredes (los dos con /uu/)' },
            { nl: 'de schuur → de schuren', es: 'el cobertizo → los cobertizos' },
            { nl: 'duur → een dure tas', es: 'caro → un bolso caro' },
            { nl: 'studeren · ik studeer', es: 'estudiar · yo estudio' },
            { nl: 'de buurt → de buurten', es: 'el barrio → los barrios (se queda uu)' },
          ],
        },
        {
          heading: '👂 ¿/u/ o /uu/?',
          items: [
            { nl: 'dun · stuk · de mug, de muggen', es: '/u/ corta: delgado · roto · el mosquito' },
            { nl: 'sturen · duur · het uur', es: '/uu/ larga: enviar · caro · la hora' },
          ],
        },
      ],
      tip: 'Practica así: di **kip** y redondea la boca sin mover la lengua: ese es el sonido de **bus**. Di **zien** y redondea todavía más: ese es el de **muur**.',
    },
    {
      type: 'vocabulary',
      items: [
        { id: 'm5l6v-bus', dutch: 'de bus', spanish: 'el autobús', article: 'de', emoji: '🚌', color: '#1D0084', exampleNl: 'De bus komt elk uur.', exampleEs: 'El autobús pasa cada hora.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-brug', dutch: 'de brug', spanish: 'el puente', article: 'de', emoji: '🌉', color: '#025dc7', exampleNl: 'De bus stopt bij de brug.', exampleEs: 'El autobús para en el puente.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-hut', dutch: 'de hut', spanish: 'la cabaña', article: 'de', emoji: '🛖', color: '#4da3ff', exampleNl: 'We huren een hut in de natuur.', exampleEs: 'Alquilamos una cabaña en plena naturaleza.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-mug', dutch: 'de mug', spanish: 'el mosquito', article: 'de', emoji: '🦟', color: '#1D0084', exampleNl: 'In de zomer zijn er veel muggen.', exampleEs: 'En verano hay muchos mosquitos.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-dun', dutch: 'dun', spanish: 'delgado, fino', article: null, emoji: '🪡', color: '#025dc7', exampleNl: 'Dit boek is heel dun.', exampleEs: 'Este libro es muy fino.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-stuk', dutch: 'stuk', spanish: 'roto', article: null, emoji: '💔', color: '#4da3ff', exampleNl: 'Mijn fiets is stuk.', exampleEs: 'Mi bici está rota.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-zus', dutch: 'de zus', spanish: 'la hermana', article: 'de', emoji: '👧', color: '#1D0084', exampleNl: 'Mijn zus speelt padel.', exampleEs: 'Mi hermana juega al pádel.', category: 'u', difficulty: 'A1' },
        { id: 'm5l6v-buurt', dutch: 'de buurt', spanish: 'el barrio', article: 'de', emoji: '🏘️', color: '#025dc7', exampleNl: 'Ik woon in een rustige buurt.', exampleEs: 'Vivo en un barrio tranquilo.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-muur', dutch: 'de muur', spanish: 'la pared, el muro', article: 'de', emoji: '🧱', color: '#4da3ff', exampleNl: 'Er hangt een schilderij aan de muur.', exampleEs: 'Hay un cuadro colgado en la pared.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-schuur', dutch: 'de schuur', spanish: 'el cobertizo', article: 'de', emoji: '🧰', color: '#1D0084', exampleNl: 'De fietsen staan in de schuur.', exampleEs: 'Las bicis están en el cobertizo.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-natuur', dutch: 'de natuur', spanish: 'la naturaleza', article: 'de', emoji: '🌿', color: '#025dc7', exampleNl: 'In het weekend wandel ik graag in de natuur.', exampleEs: 'El fin de semana me gusta pasear por la naturaleza.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-cultuur', dutch: 'de cultuur', spanish: 'la cultura', article: 'de', emoji: '🎭', color: '#4da3ff', exampleNl: 'Amsterdam heeft veel cultuur.', exampleEs: 'Ámsterdam tiene mucha cultura.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-duur', dutch: 'duur', spanish: 'caro', article: null, emoji: '💸', color: '#1D0084', exampleNl: 'Dat is een dure tas.', exampleEs: 'Ese es un bolso caro.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-uur', dutch: 'het uur', spanish: 'la hora', article: 'het', emoji: '⏰', color: '#025dc7', exampleNl: 'Ik sport een uur per dag.', exampleEs: 'Hago deporte una hora al día.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-huur', dutch: 'de huur', spanish: 'el alquiler', article: 'de', emoji: '🔑', color: '#4da3ff', exampleNl: 'De huur is te duur.', exampleEs: 'El alquiler es demasiado caro.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-studeren', dutch: 'studeren', spanish: 'estudiar', article: null, emoji: '🎓', color: '#1D0084', exampleNl: 'Ik studeer twee uur per dag.', exampleEs: 'Estudio dos horas al día.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-sturen', dutch: 'sturen', spanish: 'enviar, mandar', article: null, emoji: '📨', color: '#025dc7', exampleNl: 'Ik stuur je een bericht.', exampleEs: 'Te mando un mensaje.', category: 'uu', difficulty: 'A1' },
        { id: 'm5l6v-zuur', dutch: 'zuur', spanish: 'ácido, agrio', article: null, emoji: '🍋', color: '#4da3ff', exampleNl: 'Deze citroen is zuur.', exampleEs: 'Este limón es ácido.', category: 'uu', difficulty: 'A1' },
      ],
    },
    {
      type: 'phrases',
      items: [
        { id: 'm5l6f-1', dutch: 'De bus stopt bij de brug.', spanish: 'El autobús para en el puente.' },
        { id: 'm5l6f-2', dutch: 'De bus komt elk uur.', spanish: 'El autobús pasa cada hora.' },
        { id: 'm5l6f-3', dutch: 'Ik woon in een rustige buurt.', spanish: 'Vivo en un barrio tranquilo.' },
        { id: 'm5l6f-4', dutch: 'In het weekend wandel ik graag in de natuur.', spanish: 'El fin de semana me gusta pasear por la naturaleza.' },
        { id: 'm5l6f-5', dutch: 'Er hangt een schilderij aan de muur.', spanish: 'Hay un cuadro colgado en la pared.' },
        { id: 'm5l6f-6', dutch: 'De fietsen staan in de schuur.', spanish: 'Las bicis están en el cobertizo.' },
        { id: 'm5l6f-7', dutch: 'Mijn fiets is stuk.', spanish: 'Mi bici está rota.' },
        { id: 'm5l6f-8', dutch: 'De huur is te duur.', spanish: 'El alquiler es demasiado caro.' },
        { id: 'm5l6f-9', dutch: 'Ik studeer twee uur per dag.', spanish: 'Estudio dos horas al día.' },
        { id: 'm5l6f-10', dutch: 'In augustus zijn er veel muggen.', spanish: 'En agosto hay muchos mosquitos.' },
        { id: 'm5l6f-11', dutch: 'Ik stuur je een bericht.', spanish: 'Te mando un mensaje.' },
        { id: 'm5l6f-12', dutch: 'Mijn zus doet graag puzzels.', spanish: 'A mi hermana le gusta hacer puzles.' },
      ],
    },
    {
      type: 'lezen',
      title: 'Een weekend in de natuur',
      textNl: `Een hut in de natuur

Op de Veluwe kun je een houten hut huren, midden in de natuur. Een hut is voor twee tot vier personen.

De prijs
De huur is vijfenzestig euro per nacht. In juli en augustus betaal je vijfentachtig euro per nacht.

Aankomen en vertrekken
Je kunt vanaf drie uur 's middags in je hut. Op de laatste dag moet de hut om elf uur 's ochtends leeg zijn.

Met de bus
De bushalte is bij de brug, tien minuten lopen van het park. De bus naar het station komt elk uur.

In de buurt
Achter de hutten staat een schuur met fietsen. Een fiets huren kost tien euro per dag. In de buurt is ook een oude stenen muur van een kasteel.

Let op
In de zomer zijn er veel muggen bij het water. Neem dus muggenspray mee.`,
      textEs: `Una cabaña en plena naturaleza

En la Veluwe puedes alquilar una cabaña de madera en plena naturaleza. Cada cabaña es para entre dos y cuatro personas.

El precio
El alquiler cuesta sesenta y cinco euros por noche. En julio y agosto pagas ochenta y cinco euros por noche.

Llegada y salida
Puedes entrar en la cabaña desde las tres de la tarde. El último día la cabaña tiene que estar vacía a las once de la mañana.

En autobús
La parada del autobús está en el puente, a diez minutos andando del parque. El autobús a la estación pasa cada hora.

Por la zona
Detrás de las cabañas hay un cobertizo con bicis. Alquilar una bici cuesta diez euros al día. Por la zona también hay un viejo muro de piedra de un castillo.

Cuidado
En verano hay muchos mosquitos junto al agua. Así que llévate un espray contra mosquitos.`,
      exercises: [
        { id: 'm5l6lz-1', type: 'multiple_choice', prompt: '¿Cuánto cuesta una noche en octubre?', options: ['65 euros', '85 euros', '56 euros', '10 euros'], correctAnswer: '65 euros', explanation: '"De huur is vijfenzestig euro per nacht." Los 85 euros son solo en julio y agosto.' },
        { id: 'm5l6lz-2', type: 'multiple_choice', prompt: '¿Cuánto cuesta una noche en agosto?', options: ['85 euros', '65 euros', '58 euros', '75 euros'], correctAnswer: '85 euros', explanation: '"In juli en augustus betaal je vijfentachtig euro".' },
        { id: 'm5l6lz-3', type: 'multiple_choice', prompt: '¿Desde qué hora puedes entrar en la cabaña?', options: ['Desde las tres de la tarde', 'Desde las once', 'Desde las diez', 'Desde las doce'], correctAnswer: 'Desde las tres de la tarde', explanation: '"vanaf drie uur \'s middags".' },
        { id: 'm5l6lz-4', type: 'multiple_choice', prompt: '¿Dónde está la parada del autobús?', options: ['En el puente', 'Delante de la cabaña', 'En la estación', 'Junto al cobertizo'], correctAnswer: 'En el puente', explanation: '"De bushalte is bij de brug".' },
        { id: 'm5l6lz-5', type: 'multiple_choice', prompt: '¿Cada cuánto pasa el autobús?', options: ['Cada hora', 'Cada diez minutos', 'Dos veces al día', 'Cada media hora'], correctAnswer: 'Cada hora', explanation: '"De bus naar het station komt elk uur." Los diez minutos son lo que se tarda andando.' },
        { id: 'm5l6lz-6', type: 'multiple_choice', prompt: '¿Dónde están las bicis de alquiler?', options: ['En un cobertizo detrás de las cabañas', 'En la estación', 'En el castillo', 'En el puente'], correctAnswer: 'En un cobertizo detrás de las cabañas', explanation: '"Achter de hutten staat een schuur met fietsen."' },
        { id: 'm5l6lz-7', type: 'true_false', prompt: 'En verano no hay mosquitos junto al agua.', correctAnswer: 'falso', explanation: '"In de zomer zijn er veel muggen bij het water."' },
        { id: 'm5l6lz-8', type: 'fill_blank', prompt: 'In de zomer zijn er veel ___ bij het water. (de mug)', correctAnswer: 'muggen', hint: 'plural; la u es corta', explanation: 'mug → muggen: vocal corta, se dobla la consonante (como bal → ballen).' },
      ],
    },
    {
      type: 'dialogue',
      dialogue: {
        id: 'm5d6',
        title: 'Gesprek – Een hut huren',
        context: 'David llama por teléfono a un parque de vacaciones porque quiere alquilar una cabaña para un fin de semana con Anna.',
        lines: [
          { id: 'm5d6-1', speaker: 'Medewerker', dutch: 'Vakantiepark De Veluwe, goedemiddag.', spanish: 'Parque de vacaciones De Veluwe, buenas tardes.' },
          { id: 'm5d6-2', speaker: 'David', dutch: 'Goedemiddag. Ik wil graag een hut huren in augustus.', spanish: 'Buenas tardes. Quería alquilar una cabaña en agosto.' },
          { id: 'm5d6-3', speaker: 'Medewerker', dutch: 'Dat kan. Voor hoeveel personen?', spanish: 'Muy bien. ¿Para cuántas personas?' },
          { id: 'm5d6-4', speaker: 'David', dutch: 'Voor twee personen, van vrijdag tot zondag.', spanish: 'Para dos personas, de viernes a domingo.' },
          { id: 'm5d6-5', speaker: 'Medewerker', dutch: 'In augustus kost een hut vijfentachtig euro per nacht.', spanish: 'En agosto una cabaña cuesta ochenta y cinco euros la noche.' },
          { id: 'm5d6-6', speaker: 'David', dutch: 'Dat is wel duur. Is het in september goedkoper?', spanish: 'Eso es bastante caro. ¿En septiembre es más barato?' },
          { id: 'm5d6-7', speaker: 'Medewerker', dutch: 'Ja, dan betaalt u vijfenzestig euro. En het is rustiger in de natuur.', spanish: 'Sí, entonces paga sesenta y cinco euros. Y hay más tranquilidad en la naturaleza.' },
          { id: 'm5d6-8', speaker: 'David', dutch: 'Dan kies ik september. Kunnen we met de bus komen?', spanish: 'Entonces elijo septiembre. ¿Podemos ir en autobús?' },
          { id: 'm5d6-9', speaker: 'Medewerker', dutch: 'Ja, de bus stopt bij de brug, tien minuten lopen van het park.', spanish: 'Sí, el autobús para en el puente, a diez minutos andando del parque.' },
          { id: 'm5d6-10', speaker: 'David', dutch: 'En hoe laat kunnen we in de hut?', spanish: '¿Y a qué hora podemos entrar en la cabaña?' },
          { id: 'm5d6-11', speaker: 'Medewerker', dutch: 'Vanaf drie uur. U kunt ook fietsen huren in de schuur.', spanish: 'Desde las tres. También puede alquilar bicis en el cobertizo.' },
          { id: 'm5d6-12', speaker: 'David', dutch: 'Perfect, dan huur ik twee fietsen. Dank u wel!', spanish: 'Perfecto, entonces alquilo dos bicis. ¡Muchas gracias!' },
        ],
      },
      exercises: [
        { id: 'm5d6q-1', type: 'multiple_choice', prompt: '¿Qué quiere hacer David?', options: ['Alquilar una cabaña', 'Comprar una bici', 'Reservar un autobús', 'Visitar un museo'], correctAnswer: 'Alquilar una cabaña', explanation: '"Ik wil graag een hut huren".' },
        { id: 'm5d6q-2', type: 'multiple_choice', prompt: '¿Para cuántas personas?', options: ['Dos', 'Cuatro', 'Tres', 'Una'], correctAnswer: 'Dos', explanation: '"Voor twee personen".' },
        { id: 'm5d6q-3', type: 'multiple_choice', prompt: '¿Cuánto cuesta una noche en agosto?', options: ['85 euros', '65 euros', '58 euros', '95 euros'], correctAnswer: '85 euros', explanation: '"vijfentachtig euro per nacht".' },
        { id: 'm5d6q-4', type: 'multiple_choice', prompt: '¿Por qué elige David septiembre?', options: ['Es más barato y más tranquilo', 'Hace mejor tiempo', 'Anna tiene vacaciones', 'En agosto está cerrado'], correctAnswer: 'Es más barato y más tranquilo', explanation: '"dan betaalt u vijfenzestig euro. En het is rustiger".' },
        { id: 'm5d6q-5', type: 'multiple_choice', prompt: '¿Dónde para el autobús?', options: ['En el puente', 'En la puerta del parque', 'En el cobertizo', 'En la estación'], correctAnswer: 'En el puente', explanation: '"de bus stopt bij de brug".' },
        { id: 'm5d6q-6', type: 'multiple_choice', prompt: '¿A qué hora pueden entrar en la cabaña?', options: ['A las tres', 'A las diez', 'A las dos', 'A las once'], correctAnswer: 'A las tres', explanation: '"Vanaf drie uur."' },
        { id: 'm5d6q-7', type: 'true_false', prompt: 'David va a alquilar también dos bicis.', correctAnswer: 'verdadero', explanation: '"dan huur ik twee fietsen".' },
        { id: 'm5d6q-8', type: 'fill_blank', prompt: 'Dat is wel ___. (caro)', correctAnswer: 'duur', hint: 'con /uu/ larga', explanation: 'Duur = caro. Delante de un sustantivo: een dure hut, con una sola u.' },
      ],
    },
    {
      // Spreken: de oído al dibujo, siempre mezclando /u/ y /uu/ en la misma
      // ronda (brug y muur juntos), que es justo la diferencia que hay que oír.
      type: 'spreken',
      title: 'Hoor je /u/ of /uu/?',
      intro: 'Escucha la palabra y toca el dibujo. En cada ronda hay palabras con u y con uu: fíjate en el sonido.',
      exercises: [
        { id: 'm5l6sp-1', type: 'listen_choose_image', prompt: 'de muur (la pared)', promptNl: 'de muur', options: ['de muur', 'de brug', 'de bus', 'de mug'], optionImages: ['🧱', '🌉', '🚌', '🦟'], correctAnswer: 'de muur' },
        { id: 'm5l6sp-2', type: 'listen_choose_image', prompt: 'de brug (el puente)', promptNl: 'de brug', options: ['de brug', 'de muur', 'de hut', 'het uur'], optionImages: ['🌉', '🧱', '🛖', '⏰'], correctAnswer: 'de brug' },
        { id: 'm5l6sp-3', type: 'listen_choose_image', prompt: 'de mug (el mosquito)', promptNl: 'de mug', options: ['de mug', 'de muur', 'de bus', 'de puzzel'], optionImages: ['🦟', '🧱', '🚌', '🧩'], correctAnswer: 'de mug' },
        { id: 'm5l6sp-4', type: 'listen_choose_image', prompt: 'het uur (la hora)', promptNl: 'het uur', options: ['het uur', 'de hut', 'de bus', 'de natuur'], optionImages: ['⏰', '🛖', '🚌', '🌿'], correctAnswer: 'het uur' },
        { id: 'm5l6sp-5', type: 'listen_choose_image', prompt: 'de hut (la cabaña)', promptNl: 'de hut', options: ['de hut', 'de huur', 'het uur', 'de mug'], optionImages: ['🛖', '🔑', '⏰', '🦟'], correctAnswer: 'de hut' },
        { id: 'm5l6sp-6', type: 'listen_choose_image', prompt: 'de natuur (la naturaleza)', promptNl: 'de natuur', options: ['de natuur', 'de cultuur', 'de puzzel', 'de bus'], optionImages: ['🌿', '🎭', '🧩', '🚌'], correctAnswer: 'de natuur' },
        { id: 'm5l6sp-7', type: 'listen_choose_image', prompt: 'de bus (el autobús)', promptNl: 'de bus', options: ['de bus', 'de buurt', 'de brug', 'de muur'], optionImages: ['🚌', '🏘️', '🌉', '🧱'], correctAnswer: 'de bus' },
        { id: 'm5l6sp-8', type: 'listen_choose_image', prompt: 'duur (caro)', promptNl: 'duur', options: ['duur', 'dun', 'zuur', 'stuk'], optionImages: ['💸', '🪡', '🍋', '💔'], correctAnswer: 'duur' },
      ],
    },
    {
      type: 'practice',
      exercises: [
        { id: 'm5l6e-1', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "studeren"', options: ['/uu/ como en muur', '/u/ como en brug'], correctAnswer: '/uu/ como en muur', explanation: 'Stu-de-ren: la sílaba termina en u, así que suena larga aunque se escriba una sola.' },
        { id: 'm5l6e-2', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "sturen"', options: ['/uu/ como en muur', '/u/ como en brug'], correctAnswer: '/uu/ como en muur', explanation: 'Stu-ren, y con ik: ik stuur.' },
        { id: 'm5l6e-3', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "dun"', options: ['/u/ como en brug', '/uu/ como en muur'], correctAnswer: '/u/ como en brug', explanation: 'Una u con una consonante detrás en la misma sílaba: corta.' },
        { id: 'm5l6e-4', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "stuk"', options: ['/u/ como en brug', '/uu/ como en muur'], correctAnswer: '/u/ como en brug' },
        { id: 'm5l6e-5', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "muren"', options: ['/uu/ como en muur', '/u/ como en brug'], correctAnswer: '/uu/ como en muur', explanation: 'Mu-ren: una sola u, pero suena igual que en muur.' },
        { id: 'm5l6e-6', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "muggen"', options: ['/u/ como en brug', '/uu/ como en muur'], correctAnswer: '/u/ como en brug', explanation: 'Mug-gen: la consonante doble mantiene la u corta.' },
        { id: 'm5l6e-7', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "een dure tas"', options: ['/uu/ como en muur', '/u/ como en brug'], correctAnswer: '/uu/ como en muur', explanation: 'Du-re: la sílaba termina en u → larga. Viene de duur.' },
        { id: 'm5l6e-8', type: 'listen_and_choose', prompt: 'Escucha: ¿/u/ como en brug o /uu/ como en muur? "de buurt"', options: ['/uu/ como en muur', '/u/ como en brug'], correctAnswer: '/uu/ como en muur' },
        { id: 'm5l6e-9', type: 'listen_and_choose', prompt: 'Escucha y elige la palabra que oyes: "buur"', options: ['buur', 'boer', 'bus'], correctAnswer: 'buur', explanation: 'Buur (vecino) con /uu/; boer (granjero) con oe, que es la u española.' },
        { id: 'm5l6e-10', type: 'listen_and_choose', prompt: 'Escucha y elige la palabra que oyes: "boer"', options: ['boer', 'buur', 'bus'], correctAnswer: 'boer', explanation: 'Oe suena como la u española: boer = granjero.' },
        { id: 'm5l6e-11', type: 'listen_and_choose', prompt: 'Escucha y elige la palabra que oyes: "hut"', options: ['hut', 'huur', 'hoed'], correctAnswer: 'hut', explanation: 'Hut (cabaña) con /u/ corta; huur (alquiler) con /uu/; hoed (sombrero) con oe.' },
        { id: 'm5l6e-12', type: 'listen_translate', prompt: 'Escucha y traduce: "De bus stopt bij de brug"', options: ['El', 'autobús', 'para', 'en', 'el', 'puente', 'tren', 'pared'], correctAnswer: 'El autobús para en el puente' },
        { id: 'm5l6e-13', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik woon in een rustige buurt"', options: ['Vivo', 'en', 'un', 'barrio', 'tranquilo', 'ruidoso', 'pueblo'], correctAnswer: 'Vivo en un barrio tranquilo' },
        { id: 'm5l6e-14', type: 'listen_translate', prompt: 'Escucha y traduce: "De huur is te duur"', options: ['El', 'alquiler', 'es', 'demasiado', 'caro', 'barato', 'precio'], correctAnswer: 'El alquiler es demasiado caro' },
        { id: 'm5l6e-15', type: 'listen_translate', prompt: 'Escucha y traduce: "Ik studeer twee uur per dag"', options: ['Estudio', 'dos', 'horas', 'al', 'día', 'tres', 'semana'], correctAnswer: 'Estudio dos horas al día' },
        { id: 'm5l6e-16', type: 'multiple_choice', prompt: 'La u española (la de "unión") suena como…', options: ['la oe neerlandesa', 'la u neerlandesa', 'la uu neerlandesa', 'la eu neerlandesa'], correctAnswer: 'la oe neerlandesa', explanation: 'Por eso "gurú" en neerlandés se escribe goeroe.' },
        { id: 'm5l6e-17', type: 'multiple_choice', prompt: '¿Desde qué sonido sale la /uu/ larga de muur?', options: ['Desde la ie de tien, redondeando más la boca', 'Desde la a de man', 'Desde la oe de boek', 'Desde la e de bed'], correctAnswer: 'Desde la ie de tien, redondeando más la boca', explanation: 'La /u/ corta sale de la i de kip; la /uu/ larga, de la ie de tien.' },
        { id: 'm5l6e-18', type: 'fill_blank', prompt: 'de muur → de ___', correctAnswer: 'muren', hint: 'plural; la sílaba termina en u', explanation: 'Mu-ren: se escribe una u, pero suena /uu/ como en muur.' },
        { id: 'm5l6e-19', type: 'fill_blank', prompt: 'de schuur → de ___', correctAnswer: 'schuren', hint: 'como muur → muren' },
        { id: 'm5l6e-20', type: 'fill_blank', prompt: 'de brug → de ___', correctAnswer: 'bruggen', hint: 'vocal corta: ¿qué le pasa a la consonante?', explanation: 'Vocal corta → se dobla la consonante: brug → bruggen.' },
        { id: 'm5l6e-21', type: 'fill_blank', prompt: 'de buurt → de ___', correctAnswer: 'buurten', hint: 'detrás de uu van dos consonantes', explanation: 'Con dos consonantes detrás, la sílaba no termina en u: se queda uu. Buur-ten.' },
        { id: 'm5l6e-22', type: 'odd_one_out', prompt: '¿Cuál suena con /u/ corta? (las otras con /uu/)', options: ['dun', 'muur', 'natuur', 'studeren'], correctAnswer: 'dun', explanation: 'Dun es corta. Muur y natuur llevan uu; studeren, una u al final de sílaba.' },
        { id: 'm5l6e-23', type: 'odd_one_out', prompt: '¿Cuál suena con /uu/ larga? (las otras con /u/)', options: ['dure', 'bus', 'stuk', 'mug'], correctAnswer: 'dure', explanation: 'Du-re: la sílaba termina en u → larga.' },
        { id: 'm5l6e-24', type: 'match_pairs', prompt: 'Une cada palabra con su traducción', correctAnswer: '', pairs: [
          { left: 'de bus', right: 'el autobús' },
          { left: 'de brug', right: 'el puente' },
          { left: 'de muur', right: 'la pared' },
          { left: 'de buurt', right: 'el barrio' },
          { left: 'de natuur', right: 'la naturaleza' },
        ] },
        { id: 'm5l6e-25', type: 'true_false', prompt: '"Gurú" en neerlandés se escribe "guru".', correctAnswer: 'falso', explanation: 'Se escribe goeroe: la u española es la oe neerlandesa.' },
        { id: 'm5l6e-26', type: 'true_false', prompt: '"Muren" lleva una sola u, pero suena igual que "muur".', correctAnswer: 'verdadero', explanation: 'Mu-ren: la sílaba termina en u, y así ya suena larga.' },
        { id: 'm5l6e-27', type: 'order_sentence', prompt: 'Ordena: "El autobús pasa cada hora."', options: ['De', 'bus', 'komt', 'elk', 'uur'], correctAnswer: 'De bus komt elk uur' },
        { id: 'm5l6e-28', type: 'order_sentence', prompt: 'Ordena: "Mi bici está rota."', options: ['Mijn', 'fiets', 'is', 'stuk'], correctAnswer: 'Mijn fiets is stuk' },
        { id: 'm5l6e-29', type: 'write_answer', prompt: 'Escribe en neerlandés: "la pared"', correctAnswer: 'de muur', alsoAccept: ['muur'], hint: 'con uu' },
        { id: 'm5l6e-30', type: 'emoji_choice', prompt: '¿Qué emoji representa "de mug"?', options: ['🦟', '🧱', '🌉', '🚌'], correctAnswer: '🦟' },
        { id: 'm5l6e-31', type: 'emoji_choice', prompt: '¿Qué emoji representa "de brug"?', options: ['🌉', '🧱', '🛖', '🏘️'], correctAnswer: '🌉' },
        { id: 'm5l6e-32', type: 'letter_dash', prompt: 'Completa: "la naturaleza"', correctAnswer: 'natuur', hint: 'de …' },
        { id: 'm5l6e-33', type: 'letter_dash', prompt: 'Completa: "el barrio"', correctAnswer: 'buurt', hint: 'de …' },
        { id: 'm5l6e-34', type: 'word_scramble', prompt: '¿Cómo se dice "el cobertizo"?', correctAnswer: 'schuur', hint: 'ahí se guardan las bicis y las herramientas' },
      ],
    },
    { type: 'review' },
  ],
};

/* ─────────────────────────────────────────────────────────────────────────────
   EXPORT
───────────────────────────────────────────────────────────────────────────── */

export const LESSONS: Lesson[] = [
  // Module 1
  m1_les1, m1_les2, m1_les3, m1_les4, m1_les5, m1_les6,
  m1_extra1, m1_extra2, m1_extra3,
  // Module 2
  m2_les1, m2_les2, m2_les3, m2_les4, m2_les5, m2_les6,
  m2_extra1, m2_extra2, m2_extra3, m2_extra4,
  // Module 3
  m3_les1, m3_les2, m3_les3, m3_les4, m3_les5, m3_les6,
  // Module 4
  m4_les1, m4_les2, m4_les3, m4_les4, m4_les5, m4_les6,
  m4_extra1,
  // Module 5
  m5_les1, m5_les2, m5_les3, m5_les4, m5_les5, m5_les6,
];
