import type { PackInfo, QuestionType } from '@hdp/shared';
import { CLASICA_PACKS, CLASICA_QUESTIONS } from './clasica.js';
import { DIBUJOS_PACKS, DIBUJOS_QUESTIONS } from './dibujos.js';

/**
 * Banco semilla de preguntas. Se carga en la base de datos la primera vez que
 * arranca el servidor; a partir de ahí se gestiona desde el panel de administración.
 *
 * - notes: contexto para el juez de IA (qué se considera válido, qué es obvio).
 * - obvious: respuestas más previsibles (el juez local las puntúa como «Víctima fácil»).
 * - accepted (solo objetivas): respuestas verificadas para el juez local sin IA.
 *   Formato «canónica|alias|alias#c», con c = 1 muy común … 4 rara.
 *   NO es una base de datos exhaustiva: la IA valida todo lo que no esté aquí.
 */
export interface SeedQuestion {
  id: string;
  text: string;
  type: QuestionType;
  pack: string;
  difficulty: 1 | 2 | 3;
  notes?: string;
  obvious?: string[];
  accepted?: string[];
}

const TERROR_PACKS: PackInfo[] = [
  { id: 'cine-terror', name: 'Cine de terror', description: 'Clásicos, sustos y sangre de celuloide.', icon: 'film', edition: 'terror' },
  { id: 'culto', name: 'Películas de culto', description: 'Lo que se ve a las 3 de la mañana en VHS.', icon: 'vhs', edition: 'terror' },
  { id: 'videojuegos', name: 'Videojuegos', description: 'Pasillos oscuros, munición escasa, partidas guardadas.', icon: 'gamepad', edition: 'terror' },
  { id: 'series', name: 'Series', description: 'Maratones que no deberían haber existido.', icon: 'tv', edition: 'terror' },
  { id: 'friki', name: 'Cultura friki', description: 'Referencias que solo entiende tu grupo.', icon: 'dice', edition: 'terror' },
  { id: 'general', name: 'Cultura general (maldita)', description: 'Lo de siempre, pero con un cadáver en el armario.', icon: 'book', edition: 'terror' },
  { id: 'villanos', name: 'Villanos', description: 'Máscaras, guantes con cuchillas y malas intenciones.', icon: 'mask', edition: 'terror' },
  { id: 'criaturas', name: 'Criaturas', description: 'Cosas con demasiados dientes.', icon: 'claw', edition: 'terror' },
  { id: 'absurdas', name: 'Situaciones absurdas', description: 'Lógica de película de serie B.', icon: 'spiral', edition: 'terror' },
  { id: 'supervivencia', name: 'Supervivencia', description: 'Cómo no ser el primero en morir.', icon: 'axe', edition: 'terror' },
  { id: 'lugares', name: 'Lugares cinematográficos', description: 'Hoteles, sótanos y pueblos con niebla.', icon: 'door', edition: 'terror' },
];

const TERROR_QUESTIONS: SeedQuestion[] = [
  // ═════════════ CINE DE TERROR (objetivas) ═════════════
  {
    id: 'q001', text: 'Nombra una película de terror española.', type: 'objetiva', pack: 'cine-terror', difficulty: 1,
    notes: 'Producción mayoritariamente española (o coproducción con dirección española) de terror o fantaterror. Series no valen.',
    obvious: ['rec', 'el orfanato', 'los otros'],
    accepted: ['rec|[rec]#1', 'el orfanato#1', 'los otros#1', 'rec 2#2', 'verónica|veronica#2', 'el espinazo del diablo#2', 'la monja#3', 'el hoyo#2', 'mientras duermes#3', 'tesis#2', 'el día de la bestia|dia de la bestia#2', 'quién puede matar a un niño|quien puede matar a un niño#3', 'la residencia#4', 'no profanar el sueño de los muertos#4', 'abre los ojos#3', 'frágiles|fragiles#3', 'los sin nombre#3', 'el bar#3', 'la abuela#3', 'malasaña 32|malasana 32#3', 'musarañas|musaranas#4', 'el páramo|el paramo#3', 'la noche del terror ciego#4', 'eskalofrío|escalofrio#4', 'la marca del hombre lobo#4', 'el aura#4', 'cerdita#3', 'la piel fría|la piel fria#4', 'el niño de la luz#4', 'secuestrados#4', 'las brujas de zugarramurdi#3', 'animal|la mujer del animal#4'],
  },
  {
    id: 'q002', text: 'Nombra un villano del cine de terror.', type: 'objetiva', pack: 'villanos', difficulty: 1,
    notes: 'Antagonista reconocible de película de terror. Personajes de thriller muy cercanos al terror (Hannibal) valen.',
    obvious: ['freddy krueger', 'jason', 'michael myers', 'chucky', 'ghostface', 'pennywise'],
    accepted: ['freddy krueger|freddy|krueger#1', 'jason voorhees|jason#1', 'michael myers#1', 'chucky|charles lee ray#1', 'ghostface|scream#1', 'pennywise|it|eso#1', 'jigsaw|john kramer|puzzle#2', 'leatherface|cara de cuero#2', 'hannibal lecter|hannibal#2', 'pinhead#2', 'samara|sadako#2', 'annabelle#2', 'valak|la monja#2', 'norman bates#2', 'jack torrance#2', 'regan|pazuzu#3', 'candyman#3', 'el xenomorfo|alien|xenomorfo#2', 'damien#3', 'pyramid head|cabeza piramide#3', 'el hombre de hojalata#4', 'art the clown|art el payaso#3', 'm3gan|megan#3', 'pearl#3', 'esther|orphan#3', 'babadook#3', 'the tall man|el hombre alto#4', 'paimon#4', 'bughuul|mr boogie#4', 'la niña medeiros|nina medeiros|tristana medeiros#3', 'carrie#3', 'annie wilkes#3', 'kayako#4', 'el grinch#4', 'pumpkinhead#4', 'el demonio de la cara roja|lipstick face demon#4', 'the creeper|jeepers creepers#3', 'victor crowley#4'],
  },
  {
    id: 'q003', text: 'Nombra una película en la que aparezca una muñeca maldita.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Debe existir una muñeca o muñeco poseído/maldito en la trama. Marionetas y muñecos de ventrílocuo valen.',
    obvious: ['annabelle', 'chucky', 'muñeco diabolico'],
    accepted: ['annabelle#1', 'muñeco diabólico|muneco diabolico|chucky|childs play#1', 'm3gan|megan#2', 'el niño|the boy#2', 'dead silence|silencio desde el mal#3', 'robert the doll|robert#4', 'puppet master#3', 'dolls#4', 'magic|magia#4', 'annabelle creation|annabelle 2#2', 'conjuring|expediente warren#2', 'saw#3', 'poltergeist#3', 'la novia de chucky#2', 'brahms#3'],
  },
  {
    id: 'q004', text: 'Nombra una película de terror de los años 80.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Estreno entre 1980 y 1989. Comprueba el año con rigor.',
    obvious: ['el resplandor', 'pesadilla en elm street', 'viernes 13'],
    accepted: ['el resplandor|the shining#1', 'pesadilla en elm street|nightmare on elm street#1', 'viernes 13|friday the 13th#1', 'la cosa|the thing#2', 'poltergeist#2', 'hellraiser#2', 'posesión infernal|evil dead|terroríficamente muertos#2', 'muñeco diabólico|childs play#2', 'cementerio de animales|pet sematary#3', 'la mosca|the fly#2', 'aliens#3', 'un hombre lobo americano en londres#3', 'christine#3', 'cujo#3', 'videodrome#3', 're-animator|reanimator#3', 'la niebla|the fog#3', 'noche de miedo|fright night#3', 'gremlins#3', 'demons#4', 'the howling|aullidos#4', 'creepshow#3', 'los viajeros de la noche|near dark#4', 'el príncipe de las tinieblas|principe de las tinieblas#4', 'tesis#4'],
  },
  {
    id: 'q005', text: 'Nombra un personaje que haya sobrevivido a una película de terror.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: '«Final girl» o superviviente del final de una película de terror concreta. Si da un nombre, el personaje debe sobrevivir a esa película.',
    obvious: ['laurie strode', 'sidney prescott', 'nancy'],
    accepted: ['laurie strode#1', 'sidney prescott|sidney#1', 'ripley|ellen ripley#2', 'nancy thompson|nancy#2', 'danny torrance|danny#2', 'wendy torrance#3', 'sally hardesty#3', 'ash|ash williams#2', 'clarice starling#3', 'alice hardy#4', 'dewey#3', 'gale weathers#3', 'ángela vidal|angela vidal#3', 'chris washington#3', 'erin|youre next#4', 'grace|ready or not#3', 'dani|midsommar#3', 'kirsty cotton#4', 'mia|evil dead 2013#4', 'tree|feliz dia de tu muerte#3', 'el perro#4'],
  },
  {
    id: 'q006', text: 'Nombra un objeto reconocible de una película de terror.', type: 'objetiva', pack: 'cine-terror', difficulty: 1,
    notes: 'Objeto icónico asociado inequívocamente a una película o saga de terror. Pide que la conexión sea clara.',
    obvious: ['máscara de hockey', 'guante de freddy', 'cinta de video', 'globo rojo'],
    accepted: ['máscara de hockey|mascara de hockey#1', 'guante de freddy|guante con cuchillas|guante#1', 'globo rojo#1', 'cinta de vídeo|cinta vhs|cinta de video#2', 'ouija|tablero ouija#2', 'el triciclo|triciclo#2', 'motosierra#2', 'cubo de lemarchand|caja de hellraiser|configuracion del lamento#3', 'hacha#2', 'trampa para osos|cepo#3', 'cámara de vídeo|camara#3', 'muñeco billy|billy#3', 'necronomicón|necronomicon#3', 'grabadora#3', 'el pozo|pozo#3', 'la máscara de ghostface|mascara de scream#1', 'cuchillo de cocina#2', 'barco de papel#2', 'la cámara de fotos|camara de fotos#4', 'teléfono|telefono#3', 'puerta roja#4', 'cajita de música|caja de musica#3', 'tijeras doradas#4'],
  },
  {
    id: 'q007', text: 'Nombra una película de terror en la que lo grabado en vídeo sea parte de la historia.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Metraje encontrado, cámaras de seguridad, cintas malditas o grabaciones como elemento clave.',
    obvious: ['rec', 'paranormal activity', 'el proyecto de la bruja de blair'],
    accepted: ['rec#1', 'paranormal activity|actividad paranormal#1', 'el proyecto de la bruja de blair|blair witch#1', 'the ring|la señal|el aro#2', 'sinister#2', 'v/h/s|vhs#3', 'cloverfield#3', 'holocausto caníbal|holocausto canibal#3', 'creep#3', 'the visit|la visita#3', 'grave encounters#4', 'unfriended#4', 'host#4', 'el último exorcismo|ultimo exorcismo#4', 'tesis#2', 'diario de los muertos#4', 'quarantine|cuarentena#3', 'lake mungo#4', 'skinamarink#4', 'deadstream#4'],
  },
  {
    id: 'q008', text: 'Nombra una película de terror en la que la culpa la tenga una casa.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Casa encantada, maldita o protagonista del terror.',
    obvious: ['expediente warren', 'insidious', 'poltergeist', 'los otros'],
    accepted: ['expediente warren|the conjuring#1', 'poltergeist#1', 'los otros#1', 'insidious#2', 'amityville|terror en amityville#2', 'la maldición de hill house|hill house#2', 'el orfanato#2', 'la casa del terror#3', 'la casa de cera#3', 'hereditary|hereditario#3', 'la cabaña en el bosque#3', 'la casa infernal#4', 'crimson peak|la cumbre escarlata#3', 'barbarian#3', 'malasaña 32|malasana 32#2', 'la casa de los 1000 cadaveres#4', 'monster house#3', 'la llorona#4', 'el resplandor#2'],
  },
  {
    id: 'q009', text: 'Nombra una película en la que aparezca un exorcismo.', type: 'objetiva', pack: 'cine-terror', difficulty: 1,
    notes: 'Debe haber un exorcismo o ritual de expulsión en pantalla.',
    obvious: ['el exorcista', 'el exorcismo de emily rose'],
    accepted: ['el exorcista#1', 'el exorcismo de emily rose|emily rose#1', 'expediente warren|conjuring#2', 'el rito#2', 'posesión infernal|evil dead#3', 'el último exorcismo|ultimo exorcismo#3', 'el exorcista del papa#2', 'verónica|veronica#3', 'la monja#3', 'rec 2#3', 'hereditary|hereditario#4', 'insidious#3', 'el exorcista: creyente#3', 'requiem#4', 'el día de la bestia#4', 'constantine#3', 'líbranos del mal|libranos del mal#3'],
  },
  {
    id: 'q010', text: 'Nombra una criatura que haya protagonizado una película.', type: 'objetiva', pack: 'criaturas', difficulty: 1,
    notes: 'Criatura no humana (monstruo, alienígena, bestia) que sea el centro de una película. No hace falta que sea de terror, pero premia más las de terror.',
    obvious: ['alien', 'godzilla', 'king kong', 'tiburón'],
    accepted: ['alien|xenomorfo#1', 'godzilla#1', 'king kong|kong#1', 'tiburón|tiburon|jaws#1', 'gremlins|gizmo#2', 'predator|depredador#2', 'la cosa|the thing#2', 'la criatura del lago negro|gill man#3', 'el demogorgon|demogorgon#3', 'el blob|la masa devoradora#3', 'tremors|graboides#3', 'pumpkinhead#4', 'the descent|los reptantes#4', 'mothra#3', 'cloverfield#3', 'critters#4', 'the host|el monstruo del rio han#3', 'nope|jean jacket#4', 'el chupacabras#4', 'la mosca#3', 'el hombre lobo#2', 'el yeti#3'],
  },
  {
    id: 'q011', text: 'Nombra una película de terror ambientada en un hospital o psiquiátrico.', type: 'objetiva', pack: 'lugares', difficulty: 3,
    notes: 'La acción principal ocurre en un hospital, sanatorio o psiquiátrico.',
    obvious: ['grave encounters', 'shutter island'],
    accepted: ['shutter island#2', 'grave encounters#2', 'gothika#3', 'session 9#4', 'el sanatorio#4', 'la cura del bienestar|a cure for wellness#3', 'la escalera de jacob|jacobs ladder#4', 'the ward|la sala#4', 'stonehearst asylum#4', 'gonjiam#4', 'insidious 2#4', 'halloween 2#4', 'el último pasajero#4', 'la isla siniestra#2', 'rec 2#4'],
  },
  {
    id: 'q012', text: 'Nombra un director o directora de cine de terror.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Persona real conocida por dirigir películas de terror.',
    obvious: ['james wan', 'john carpenter', 'stephen king'],
    accepted: ['james wan#1', 'john carpenter#1', 'wes craven#2', 'jaume balagueró|jaume balaguero|balagueró#2', 'paco plaza#2', 'ari aster#2', 'jordan peele#2', 'mike flanagan#2', 'guillermo del toro#2', 'alejandro amenábar|amenabar#2', 'sam raimi#2', 'tobe hooper#3', 'george a romero|romero#3', 'dario argento#3', 'mario bava#4', 'robert eggers#3', 'hideo nakata#4', 'william friedkin#3', 'stanley kubrick|kubrick#2', 'alfred hitchcock|hitchcock#2', 'jose antonio bayona|bayona#2', 'narciso ibáñez serrador|chicho ibanez serrador|chicho#3', 'álex de la iglesia|alex de la iglesia#2', 'david cronenberg#3', 'clive barker#3', 'jennifer kent#4', 'julia ducournau#4', 'mike flanagan#2', 'rob zombie#3', 'carlos vermut#4', 'carlota pereda#4'],
  },
  {
    id: 'q013', text: 'Nombra una película de Stephen King adaptada al cine.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Adaptación cinematográfica de una obra de Stephen King (cualquier género).',
    obvious: ['it', 'el resplandor', 'carrie'],
    accepted: ['it|eso#1', 'el resplandor|the shining#1', 'carrie#1', 'misery#2', 'cementerio de animales|pet sematary#2', 'cadena perpetua#3', 'la milla verde#3', 'cujo#3', 'christine#3', 'la niebla#3', 'el juego de gerald#3', 'cuenta conmigo|stand by me#3', '1408#3', 'doctor sueño|doctor sleep#3', 'los chicos del maíz|chicos del maiz#3', 'la zona muerta#4', 'ojos de fuego#4', 'el cazador de sueños#4', 'el teléfono del señor harrigan#4', 'salems lot|el misterio de salems lot#4', 'el pistolero|la torre oscura#4'],
  },
  {
    id: 'q014', text: 'Nombra una saga de terror con más de tres películas.', type: 'objetiva', pack: 'cine-terror', difficulty: 2,
    notes: 'Franquicia de terror con al menos 4 películas (contando spin-offs de la misma saga).',
    obvious: ['saw', 'viernes 13', 'halloween', 'scream'],
    accepted: ['saw#1', 'viernes 13#1', 'halloween#1', 'scream#1', 'pesadilla en elm street#1', 'expediente warren|conjuring#2', 'paranormal activity#2', 'insidious#2', 'destino final|final destination#2', 'rec#2', 'alien#2', 'chucky|muñeco diabólico#2', 'la matanza de texas#3', 'hellraiser#3', 'resident evil#3', 'la purga|the purge#3', 'el exorcista#3', 'la profecía|omen#4', 'jeepers creepers#4', 'wrong turn|km 666#4', 'puppet master#4', 'leprechaun#4', 'sinister#4', 'cube#4'],
  },

  // ═════════════ SITUACIONES ABSURDAS ═════════════
  {
    id: 'q020', text: '¿En qué lugar te esconderías de Freddy Krueger?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Freddy ataca en los sueños: respuestas ingeniosas que juegan con eso (no dormir, una cafetería) son brillantes. Escondites absurdos (el frigorífico) son válidos si tienen gracia.',
    obvious: ['debajo de la cama', 'en el armario', 'despierto', 'en una cafetería'],
  },
  {
    id: 'q021', text: '¿Qué objeto utilizarías para defenderte de un zombi?', type: 'absurda', pack: 'supervivencia', difficulty: 1,
    notes: 'Cualquier objeto que pueda usarse, aunque sea ridículo. La originalidad manda: una sartén es común; una tostadora conectada a una alargadera es más original.',
    obvious: ['bate de béisbol', 'escopeta', 'katana', 'hacha', 'sartén', 'motosierra'],
  },
  {
    id: 'q022', text: '¿Qué llevarías a una casa encantada para sobrevivir?', type: 'absurda', pack: 'supervivencia', difficulty: 1,
    notes: 'Objetos, personas o ideas. Lo ingenioso o lo absurdo-con-sentido puntúa más.',
    obvious: ['linterna', 'crucifijo', 'agua bendita', 'sal', 'ajo'],
  },
  {
    id: 'q023', text: '¿Dónde esconderías un cadáver en una película de terror?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Humor negro ficticio, dentro del tono de una película. Acepta escondites ingeniosos; rechaza detalles gráficos innecesarios o realistas tipo manual.',
    obvious: ['en el sótano', 'en el jardín', 'en el congelador', 'en el bosque', 'en el lago'],
  },
  {
    id: 'q024', text: '¿Qué personaje de Disney sobreviviría menos tiempo en Silent Hill?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Debe ser un personaje de Disney/Pixar (o de su catálogo animado). Premia la justificación implícita graciosa (Dumbo por llamar la atención con la niebla, etc.).',
    obvious: ['bambi', 'blancanieves', 'mickey mouse', 'olaf'],
  },
  {
    id: 'q025', text: '¿Qué objeto cotidiano sería el más peligroso en una trampa de película de sierras y puzles?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Referencia a Saw. Objeto cotidiano, cuanto más inofensivo y más inquietante a la vez, mejor. Sin descripciones gore.',
    obvious: ['cuchillo', 'tijeras', 'sierra', 'cuerda'],
  },
  {
    id: 'q026', text: '¿Qué excusa pondrías para no entrar en una casa abandonada?', type: 'absurda', pack: 'supervivencia', difficulty: 1,
    notes: 'Excusas: cuanto más ingeniosas o ridículas, mejor.',
    obvious: ['tengo miedo', 'me duele la barriga', 'tengo prisa', 'no quiero'],
  },
  {
    id: 'q027', text: '¿Qué profesión tendría el peor futuro en una película de terror?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Profesión real o inventada. Premia la lógica cómica (socorrista en Tiburón, técnico de ascensores en un hotel maldito).',
    obvious: ['policía', 'niñera', 'cura', 'vigilante nocturno', 'guardia de seguridad'],
  },
  {
    id: 'q028', text: '¿Qué harías si te encontraras a Chucky en el baño?', type: 'absurda', pack: 'villanos', difficulty: 1,
    notes: 'Acción o reacción. Lo cómico e inesperado puntúa más que «huir».',
    obvious: ['correr', 'huir', 'gritar', 'tirarlo por el váter'],
  },
  {
    id: 'q029', text: '¿Qué comida le ofrecerías a un vampiro para que te dejara en paz?', type: 'absurda', pack: 'criaturas', difficulty: 1,
    notes: 'Juego con el folclore vampírico (ajo, sangre) o con lo absurdo.',
    obvious: ['morcilla', 'ajo', 'zumo de tomate', 'gazpacho'],
  },
  {
    id: 'q030', text: '¿Qué le pedirías al genio de la lámpara si fuera un demonio?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Deseo ingenioso que esquive la trampa demoníaca, o deseo absurdo.',
    obvious: ['que se vaya', 'dinero', 'vida eterna', 'más deseos'],
  },
  {
    id: 'q031', text: '¿Qué dirías por el interfono a un payaso que llama a tu puerta a las 3:00?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Frase. Humor, ingenio, referencias (It, Terrifier).',
    obvious: ['vete', 'no hay nadie', 'no quiero globos'],
  },
  {
    id: 'q032', text: '¿Qué electrodoméstico estaría poseído en tu casa?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Electrodoméstico concreto. Muy obvios: tele, microondas. Originales: la Thermomix, la freidora de aire, el robot aspirador.',
    obvious: ['la tele', 'el microondas', 'la nevera', 'la lavadora'],
  },
  {
    id: 'q033', text: '¿Cuál sería la peor canción para escuchar mientras te persigue un asesino?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Canción real (título o artista). Valora la ironía.',
    obvious: ['thriller', 'despacito', 'macarena'],
  },
  {
    id: 'q034', text: '¿Qué animal de compañía sería el peor guardián en una noche paranormal?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Animal concreto. Lógica cómica.',
    obvious: ['un gato', 'un pez', 'una tortuga', 'un hámster'],
  },
  {
    id: 'q035', text: '¿Qué pondrías en el cartel de «Se alquila» de una casa encantada?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Frase de anuncio inmobiliario. Gana el eufemismo o la ironía.',
    obvious: ['casa con fantasmas', 'barata', 'muy tranquila'],
  },
  {
    id: 'q036', text: '¿En qué app de citas encontraría pareja el monstruo de Frankenstein?', type: 'absurda', pack: 'criaturas', difficulty: 2,
    notes: 'App real o inventada con gracia (p. ej. «Tinder de piezas»).',
    obvious: ['tinder', 'badoo', 'bumble'],
  },
  {
    id: 'q037', text: '¿Qué harías primero si te despertaras dentro de una película de terror de los 80?', type: 'hipotetica', pack: 'culto', difficulty: 2,
    notes: 'Acción concreta. Referencias ochenteras suman.',
    obvious: ['huir', 'no separarme del grupo', 'buscar un arma', 'llamar a la policía'],
  },
  {
    id: 'q038', text: '¿Qué le regalarías a Pennywise por su cumpleaños?', type: 'absurda', pack: 'villanos', difficulty: 1,
    notes: 'Regalo. Globos y barcos de papel son lo obvio.',
    obvious: ['un globo', 'globos', 'un barco de papel', 'una tarta'],
  },
  {
    id: 'q039', text: '¿Qué superpoder sería completamente inútil en una casa encantada?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Superpoder real o inventado. Inutilidad cómica.',
    obvious: ['invisibilidad', 'volar', 'superfuerza'],
  },
  {
    id: 'q040', text: '¿Qué mensaje dejarías en el contestador de un fantasma?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Frase.',
    obvious: ['hola', 'déjame en paz', 'vete'],
  },
  {
    id: 'q041', text: '¿Qué juego de mesa nunca jugarías en una casa abandonada?', type: 'absurda', pack: 'friki', difficulty: 1,
    notes: 'Juego de mesa real. La ouija es lo obvio; Jumanji o el Operación son más ingeniosos.',
    obvious: ['ouija', 'jumanji', 'monopoly'],
  },
  {
    id: 'q042', text: '¿Qué le dirías a la niña del pozo cuando sale de la tele?', type: 'absurda', pack: 'cine-terror', difficulty: 2,
    notes: 'Referencia a The Ring. Frase graciosa.',
    obvious: ['vuelve a la tele', 'hola', 'péinate'],
  },
  {
    id: 'q043', text: '¿Cuál sería la contraseña del wifi de una casa encantada?', type: 'creativa', pack: 'absurdas', difficulty: 1,
    notes: 'Contraseña inventada. Juegos de palabras puntúan alto.',
    obvious: ['boo', 'fantasma', '666', 'contraseña'],
  },
  {
    id: 'q044', text: '¿Qué harías si en mitad de la noche tu Roomba empezara a hablar en latín?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Acción o reacción.',
    obvious: ['apagarla', 'tirarla', 'huir', 'llamar a un cura'],
  },

  // ═════════════ CREATIVIDAD ═════════════
  {
    id: 'q050', text: '¿Qué nombre le pondrías a una secta satánica?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Nombre inventado. Ingenio, juegos de palabras, ironía. Nada de grupos reales de odio.',
    obvious: ['los hijos de satán', 'la secta del diablo', 'los satánicos'],
  },
  {
    id: 'q051', text: '¿Qué objeto no debería aparecer nunca en una habitación infantil?', type: 'creativa', pack: 'cine-terror', difficulty: 1,
    notes: 'Objeto inquietante en contexto infantil (terror), no peligros reales de forma gráfica.',
    obvious: ['un payaso', 'una muñeca', 'una ouija', 'un cuchillo'],
  },
  {
    id: 'q052', text: '¿Qué frase diría un fantasma antes de aparecer?', type: 'creativa', pack: 'criaturas', difficulty: 1,
    notes: 'Frase. Premia el humor o la inquietud bien lograda.',
    obvious: ['buu', 'estoy aquí', 'ya vienen'],
  },
  {
    id: 'q053', text: '¿Qué comprarías en un supermercado durante un apocalipsis zombi?', type: 'creativa', pack: 'supervivencia', difficulty: 1,
    notes: 'Producto concreto. Obvio: agua, latas, papel higiénico.',
    obvious: ['agua', 'latas', 'papel higiénico', 'comida enlatada'],
  },
  {
    id: 'q054', text: 'Inventa el título de una película de terror sobre tu oficina.', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Título inventado relacionado con trabajo/oficina. Juego de palabras con películas reales (p. ej. «El resplandor del fluorescente») puntúa alto.',
    obvious: ['la oficina', 'el jefe', 'lunes'],
  },
  {
    id: 'q055', text: '¿Cuál sería el eslogan de un hotel maldito?', type: 'creativa', pack: 'lugares', difficulty: 2,
    notes: 'Eslogan publicitario.',
    obvious: ['nunca saldrás', 'te quedarás para siempre'],
  },
  {
    id: 'q056', text: 'Inventa un nombre para un payaso asesino.', type: 'creativa', pack: 'villanos', difficulty: 1,
    notes: 'Nombre inventado. No valen Pennywise ni Art (son reales): si los usa, inválida por no inventar.',
    obvious: ['bobo', 'el payaso', 'pepito'],
  },
  {
    id: 'q057', text: '¿Qué última palabra diría el primer personaje en morir de una película?', type: 'creativa', pack: 'cine-terror', difficulty: 2,
    notes: 'Frase o palabra. Los tópicos («ahora vuelvo») son muy comunes.',
    obvious: ['ahora vuelvo', 'hay alguien ahí', 'qué ha sido eso'],
  },
  {
    id: 'q058', text: 'Inventa el nombre de un pueblo maldito.', type: 'creativa', pack: 'lugares', difficulty: 1,
    notes: 'Nombre inventado de pueblo. Juegos de palabras con topónimos españoles suman.',
    obvious: ['villamaldita', 'pueblo maldito', 'silent hill'],
  },
  {
    id: 'q059', text: '¿Qué pondría en la nota que deja un asesino que además es muy educado?', type: 'creativa', pack: 'villanos', difficulty: 2,
    notes: 'Frase cortés y siniestra.',
    obvious: ['perdón', 'gracias', 'lo siento'],
  },
  {
    id: 'q060', text: 'Inventa una regla para sobrevivir a una película de terror.', type: 'creativa', pack: 'supervivencia', difficulty: 1,
    notes: 'Regla. Las reglas de Scream (no decir «ahora vuelvo», no separarse) son las obvias.',
    obvious: ['no separarse', 'no decir ahora vuelvo', 'no bajar al sótano', 'no tener sexo'],
  },
  {
    id: 'q061', text: '¿Cómo se llamaría el podcast de un fantasma?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Título inventado.',
    obvious: ['buu podcast', 'el más allá', 'voces del más allá'],
  },
  {
    id: 'q062', text: '¿Qué escribirías en la lápida de alguien que leyó el Necronomicón en voz alta?', type: 'creativa', pack: 'culto', difficulty: 3,
    notes: 'Epitafio con humor. Referencia a Evil Dead.',
    obvious: ['descanse en paz', 'te lo dije'],
  },
  {
    id: 'q063', text: 'Inventa el sabor de helado más terrorífico.', type: 'creativa', pack: 'absurdas', difficulty: 1,
    notes: 'Sabor inventado (comestible o no, mientras sea gracioso).',
    obvious: ['sangre', 'cerebro', 'brócoli'],
  },
  {
    id: 'q064', text: '¿Qué emoji usaría Jason Voorhees en sus mensajes?', type: 'creativa', pack: 'villanos', difficulty: 1,
    notes: 'Emoji (descripción o carácter). Hockey y cuchillo son obvios.',
    obvious: ['🔪', 'cuchillo', 'hockey', 'calavera'],
  },
  {
    id: 'q065', text: 'Inventa una nueva fobia relacionada con el cine.', type: 'creativa', pack: 'culto', difficulty: 3,
    notes: 'Nombre o descripción de una fobia inventada.',
    obvious: ['miedo a las películas', 'cinefobia'],
  },
  {
    id: 'q066', text: '¿Qué pondría en el manual de instrucciones de una muñeca maldita?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Instrucción o advertencia.',
    obvious: ['no dejar sola', 'no tocar', 'no sacar de la caja'],
  },

  // ═════════════ HIPOTÉTICAS ═════════════
  {
    id: 'q070', text: 'Si pudieras pasar una noche en un lugar de película de terror, ¿cuál elegirías?', type: 'hipotetica', pack: 'lugares', difficulty: 1,
    notes: 'Lugar de una película real. Lo obvio: el hotel Overlook, Silent Hill, Elm Street.',
    obvious: ['hotel overlook', 'silent hill', 'el hotel de el resplandor', 'crystal lake'],
  },
  {
    id: 'q071', text: 'Si fueras un fantasma, ¿qué casa encantarías y por qué?', type: 'hipotetica', pack: 'criaturas', difficulty: 2,
    notes: 'Respuesta corta: un lugar (con o sin motivo).',
    obvious: ['la de mi ex', 'la de mi jefe', 'la casa blanca'],
  },
  {
    id: 'q072', text: 'Si tu vida fuera una película de terror, ¿cuál sería el título?', type: 'hipotetica', pack: 'absurdas', difficulty: 2,
    notes: 'Título inventado o juego de palabras.',
    obvious: ['mi vida', 'el lunes', 'la hipoteca'],
  },
  {
    id: 'q073', text: 'Si pudieras fichar a un villano de terror para tu equipo de fútbol, ¿quién sería?', type: 'hipotetica', pack: 'villanos', difficulty: 2,
    notes: 'Villano de terror real. Premia la lógica deportiva (Jason de portero por la máscara).',
    obvious: ['jason', 'michael myers', 'freddy'],
  },
  {
    id: 'q074', text: 'Si un zombi te pidiera trabajo, ¿en qué puesto lo pondrías?', type: 'hipotetica', pack: 'criaturas', difficulty: 2,
    notes: 'Puesto de trabajo con lógica cómica.',
    obvious: ['recepcionista', 'seguridad', 'carnicero'],
  },
  {
    id: 'q075', text: 'Si Drácula abriera un restaurante, ¿cuál sería el plato estrella?', type: 'hipotetica', pack: 'criaturas', difficulty: 1,
    notes: 'Plato con juego de palabras o lógica vampírica.',
    obvious: ['morcilla', 'sangre', 'filete poco hecho'],
  },
  {
    id: 'q076', text: 'Si tuvieras que compartir piso con un monstruo, ¿cuál elegirías?', type: 'hipotetica', pack: 'criaturas', difficulty: 1,
    notes: 'Monstruo o criatura de ficción.',
    obvious: ['frankenstein', 'drácula', 'casper', 'el hombre lobo'],
  },
  {
    id: 'q077', text: 'Si el hotel de El Resplandor tuviera reseñas, ¿qué diría la peor?', type: 'hipotetica', pack: 'lugares', difficulty: 2,
    notes: 'Reseña inventada. Referencias al hotel suman (gemelas, ascensor, laberinto, habitación 237).',
    obvious: ['muy frío', 'no volvería', 'el conserje está loco'],
  },
  {
    id: 'q078', text: 'Si la Muerte tuviera un día libre, ¿qué haría?', type: 'hipotetica', pack: 'absurdas', difficulty: 2,
    notes: 'Actividad.',
    obvious: ['dormir', 'ir a la playa', 'ver netflix'],
  },
  {
    id: 'q079', text: 'Si pudieras eliminar un cliché del cine de terror, ¿cuál sería?', type: 'hipotetica', pack: 'cine-terror', difficulty: 2,
    notes: 'Cliché reconocible del género.',
    obvious: ['separarse', 'el coche que no arranca', 'el susto del gato', 'el móvil sin cobertura'],
  },
  {
    id: 'q080', text: 'Si un alien abduce a tu familia, ¿a quién devolvería primero?', type: 'hipotetica', pack: 'absurdas', difficulty: 2,
    notes: 'Familiar o persona, idealmente con gracia.',
    obvious: ['a mi suegra', 'a mi hermano', 'a mi padre'],
  },
  {
    id: 'q081', text: 'Si pudieras cambiar el final de una película de terror, ¿cuál sería?', type: 'hipotetica', pack: 'cine-terror', difficulty: 3,
    notes: 'Película de terror real (con o sin el cambio).',
    obvious: ['la niebla', 'el resplandor', 'titanic'],
  },
  {
    id: 'q082', text: 'Si los fantasmas pagaran impuestos, ¿qué declararían?', type: 'hipotetica', pack: 'absurdas', difficulty: 3,
    notes: 'Concepto tributario absurdo.',
    obvious: ['nada', 'cadenas', 'sábanas'],
  },

  // ═════════════ VIDEOJUEGOS ═════════════
  {
    id: 'q090', text: 'Nombra un videojuego que sería horrible vivir en primera persona.', type: 'objetiva', pack: 'videojuegos', difficulty: 1,
    notes: 'Videojuego real. No tiene por qué ser de terror: Los Sims viviendo sin puerta en la piscina es brillante.',
    obvious: ['resident evil', 'silent hill', 'outlast', 'five nights at freddys'],
    accepted: ['resident evil#1', 'silent hill#1', 'outlast#1', 'five nights at freddys|fnaf#1', 'dead space#2', 'amnesia#2', 'the last of us#2', 'los sims|the sims|sims#3', 'dark souls#2', 'bloodborne#2', 'alien isolation#2', 'pt|p.t.#3', 'little nightmares#3', 'tetris#4', 'pac-man|pacman#3', 'frogger#4', 'until dawn#2', 'layers of fear#3', 'doom#3', 'lethal company#3', 'phasmophobia#3', 'mario kart#4', 'animal crossing#4', 'getting over it#4', 'the binding of isaac#3', 'limbo#3', 'inside#3', 'cuphead#3', 'goat simulator#4', 'minecraft#3', 'fatal frame|project zero#3', 'signalis#4'],
  },
  {
    id: 'q091', text: 'Nombra un personaje de videojuegos que sobreviviría a un apocalipsis zombi.', type: 'objetiva', pack: 'videojuegos', difficulty: 1,
    notes: 'Personaje real de videojuego. Premia la justificación implícita.',
    obvious: ['leon kennedy', 'jill valentine', 'ellie', 'joel', 'master chief'],
    accepted: ['leon kennedy|leon s kennedy|leon#1', 'jill valentine|jill#1', 'ellie#1', 'joel#1', 'master chief#2', 'kratos#2', 'chris redfield#2', 'claire redfield#2', 'lara croft#2', 'isaac clarke#3', 'doom guy|doomguy|doom slayer#2', 'solid snake|snake#3', 'frank west#3', 'nick|left 4 dead#3', 'link#4', 'mario#4', 'sonic#4', 'pikachu#4', 'steve|minecraft#3', 'kirby#4', 'geralt|geralt de rivia#2', 'ada wong#3', 'arthur morgan#3', 'el capitán toad|toad#4', 'tom nook#4', 'goomba#4', 'pyramid head#3', 'luigi#3'],
  },
  {
    id: 'q092', text: 'Nombra un videojuego de terror.', type: 'objetiva', pack: 'videojuegos', difficulty: 1,
    notes: 'Juego de terror o survival horror real.',
    obvious: ['resident evil', 'silent hill', 'outlast', 'five nights at freddys'],
    accepted: ['resident evil#1', 'silent hill#1', 'outlast#1', 'five nights at freddys|fnaf#1', 'dead space#2', 'amnesia#2', 'alien isolation#2', 'until dawn#2', 'the evil within#2', 'layers of fear#3', 'little nightmares#3', 'fatal frame|project zero#3', 'pt|p.t.#3', 'condemned#4', 'soma#3', 'visage#4', 'phasmophobia#2', 'lethal company#2', 'dead by daylight#2', 'the medium#4', 'signalis#4', 'clock tower#4', 'alone in the dark#3', 'darkwood#4', 'mouthwashing#4', 'iron lung#4', 'poppy playtime#2', 'the quarry#3', 'the callisto protocol#3', 'alan wake#2', 'bloodborne#3', 'sweet home#4', 'dredge#4', 'the last of us#3'],
  },
  {
    id: 'q093', text: '¿Qué power-up te gustaría tener en una casa encantada?', type: 'hipotetica', pack: 'videojuegos', difficulty: 1,
    notes: 'Power-up real de videojuego o inventado.',
    obvious: ['vida extra', 'estrella de mario', 'invencibilidad', 'linterna infinita'],
  },
  {
    id: 'q094', text: '¿Qué enemigo de videojuego invitarías a cenar en Nochebuena?', type: 'hipotetica', pack: 'videojuegos', difficulty: 2,
    notes: 'Enemigo o jefe real de videojuego.',
    obvious: ['bowser', 'ganon', 'creeper'],
  },
  {
    id: 'q095', text: 'Nombra un jefe final que te haya hecho sufrir.', type: 'objetiva', pack: 'videojuegos', difficulty: 2,
    notes: 'Jefe final o jefe importante real. Acepta cualquier juego.',
    obvious: ['bowser', 'ganon', 'malenia', 'sephiroth'],
    accepted: ['bowser#1', 'ganon|ganondorf#1', 'malenia#2', 'sephiroth#2', 'ornstein y smough|ornstein and smough#2', 'isshin#3', 'nemesis|nemesis#2', 'mr x|tyrant#2', 'radahn#3', 'gael#3', 'orphan of kos#3', 'sans#3', 'the end#3', 'mike tyson#3', 'dr wily#3', 'psycho mantis#3', 'messmer#3', 'margit#3', 'the nameless king|rey sin nombre#3', 'shao kahn#3', 'goro#4', 'bob esponja#4'],
  },
  {
    id: 'q096', text: '¿Qué frase gritarías al ver una pantalla de «GAME OVER» en la vida real?', type: 'creativa', pack: 'videojuegos', difficulty: 2,
    notes: 'Frase.',
    obvious: ['continuar', 'otra vez', 'no'],
  },
  {
    id: 'q097', text: '¿Dónde guardarías la partida antes de entrar en la habitación del pánico?', type: 'absurda', pack: 'videojuegos', difficulty: 2,
    notes: 'Lugar u objeto (máquina de escribir de Resident Evil, hoguera de Dark Souls, tarjeta de memoria…).',
    obvious: ['máquina de escribir', 'en la nube', 'en una hoguera', 'en la tarjeta de memoria'],
  },

  // ═════════════ SERIES ═════════════
  {
    id: 'q100', text: 'Nombra una serie que no debería tener una versión de terror.', type: 'objetiva', pack: 'series', difficulty: 1,
    notes: 'Serie real (de cualquier género, cuanto más inocente más gracia). Si ya tiene versión de terror, sigue siendo válida si es divertida.',
    obvious: ['los teletubbies', 'peppa pig', 'barrio sésamo', 'friends'],
    accepted: ['los teletubbies|teletubbies#1', 'peppa pig#1', 'barrio sésamo|barrio sesamo|sesame street#1', 'friends#2', 'bluey#2', 'los fruitis#4', 'aquí no hay quien viva|aqui no hay quien viva#3', 'la que se avecina#2', 'los simpson#2', 'bob esponja#2', 'pocoyó|pocoyo#2', 'los lunnis#3', 'doraemon#2', 'heidi#3', 'verano azul#3', 'cuéntame cómo pasó|cuentame#3', 'masterchef#3', 'gran hermano#3', 'los mundos de yupi#4', 'shin chan#3', 'paw patrol|la patrulla canina#2', 'los pitufos#3', 'los fraguel|fraggle rock#4', 'the office#3', 'la casa de la pradera#4', 'mr bean#3', 'barney#3', 'los padres de él|los padres de el#4', 'operación triunfo|operacion triunfo#3'],
  },
  {
    id: 'q101', text: 'Nombra una serie de terror o misterio.', type: 'objetiva', pack: 'series', difficulty: 1,
    notes: 'Serie de TV o streaming del género.',
    obvious: ['stranger things', 'the walking dead', 'american horror story'],
    accepted: ['stranger things#1', 'the walking dead#1', 'american horror story#1', 'la maldición de hill house|hill house#2', 'expediente x|x files#2', 'twin peaks#2', 'miércoles|miercoles|wednesday#2', 'the last of us#2', 'misa de medianoche|midnight mass#3', 'historias para no dormir#3', 'black mirror#2', 'dark#2', 'from#3', 'penny dreadful#3', 'the haunting of bly manor|bly manor#3', 'la caída de la casa usher#3', 'hannibal#3', 'bates motel#3', 'el ministerio del tiempo#4', 'creepshow#4', 'chucky#3', 'scream queens#3', 'ash vs evil dead#3', 'the terror#4', 'marianne#4', 'kingdom#3', 'sobrenatural|supernatural#2', 'el club de la medianoche#3', 'true detective#3', 'archive 81#4', 'yellowjackets#3'],
  },
  {
    id: 'q102', text: '¿Qué personaje de una sitcom sería el primero en morir en una casa encantada?', type: 'absurda', pack: 'series', difficulty: 2,
    notes: 'Personaje real de comedia televisiva.',
    obvious: ['joey', 'homer simpson', 'sheldon'],
  },
  {
    id: 'q103', text: '¿Qué concurso de la tele sería terrorífico si lo presentara un fantasma?', type: 'absurda', pack: 'series', difficulty: 2,
    notes: 'Concurso real.',
    obvious: ['pasapalabra', 'la ruleta de la suerte', 'saber y ganar', 'el precio justo'],
  },

  // ═════════════ CULTURA FRIKI ═════════════
  {
    id: 'q110', text: 'Nombra un personaje ficticio que daría miedo encontrarte en un ascensor.', type: 'objetiva', pack: 'friki', difficulty: 1,
    notes: 'Personaje de ficción (cine, series, cómic, juegos). Los inocentes con giro gracioso puntúan mucho (Pikachu enfadado, Mr. Bean).',
    obvious: ['pennywise', 'freddy krueger', 'hannibal lecter', 'el joker'],
    accepted: ['pennywise#1', 'freddy krueger|freddy#1', 'hannibal lecter|hannibal#1', 'el joker|joker#1', 'jason#2', 'michael myers#2', 'chucky#2', 'darth vader#2', 'el grinch#3', 'gollum#3', 'voldemort#3', 'pyramid head#3', 'samara#2', 'las gemelas|gemelas de el resplandor#2', 'mr bean#3', 'teletubbies|tinky winky#3', 'shrek#4', 'pikachu#4', 'ronald mcdonald#3', 'bob esponja#4', 'thanos#3', 'el hombre de malvavisco|stay puft#3', 'slenderman#3', 'creeper#3', 'nemesis#3', 'mr x#3', 'anton chigurh#3', 'la monja|valak#2', 'patrick bateman#3', 'terminator#3', 'buzz lightyear#4', 'baby yoda|grogu#4', 'mufasa#4', 'el coco#3'],
  },
  {
    id: 'q111', text: 'Nombra un personaje de cómic que sería un buen villano de terror.', type: 'objetiva', pack: 'friki', difficulty: 2,
    notes: 'Personaje de cómic o manga real.',
    obvious: ['el joker', 'venom', 'carnage'],
    accepted: ['el joker|joker#1', 'venom#1', 'carnage#2', 'el espantapájaros|scarecrow#2', 'pingüino|pinguino#3', 'harley quinn#3', 'mortadelo#4', 'tomie#3', 'uzumaki#4', 'kaneda#4', 'dormammu#3', 'mefisto#3', 'deadpool#3', 'swamp thing|la cosa del pantano#3', 'snoopy#4', 'garfield#4', 'calvin#4', 'tintin#4', 'mafalda#4', 'judge death#4'],
  },
  {
    id: 'q112', text: '¿Qué hechizo usarías para salir de la habitación del pánico?', type: 'creativa', pack: 'friki', difficulty: 2,
    notes: 'Hechizo real (Harry Potter, D&D…) o inventado.',
    obvious: ['alohomora', 'expelliarmus', 'abracadabra'],
  },
  {
    id: 'q113', text: '¿Qué objeto de Harry Potter te llevarías a una película de terror?', type: 'objetiva', pack: 'friki', difficulty: 1,
    notes: 'Objeto real del universo Harry Potter.',
    obvious: ['la varita', 'la capa de invisibilidad', 'el mapa del merodeador'],
    accepted: ['capa de invisibilidad|capa#1', 'varita|varita de sauco#1', 'mapa del merodeador|mapa#2', 'giratiempo#2', 'escoba|nimbus 2000|saeta de fuego#2', 'piedra filosofal#3', 'piedra de la resurrección|piedra de la resurreccion#3', 'pensadero#3', 'trasladador#3', 'snitch dorada|snitch#3', 'polvos flu#3', 'poción multijugos|pocion multijugos#3', 'felix felicis#3', 'chivatoscopio#4', 'recordadora#4', 'el sombrero seleccionador|sombrero seleccionador#3', 'espada de gryffindor#3', 'el diario de tom riddle|diario de riddle#3', 'bezoar#4', 'apagador|desiluminador#4'],
  },
  {
    id: 'q114', text: '¿Qué criatura de fantasía querrías como mascota para vigilar la casa?', type: 'hipotetica', pack: 'friki', difficulty: 1,
    notes: 'Criatura fantástica real (mitología, literatura, juegos) o inventada.',
    obvious: ['un dragón', 'un cerbero', 'un fénix', 'un hipogrifo'],
  },
  {
    id: 'q115', text: 'Nombra un anime que daría miedo ver solo de noche.', type: 'objetiva', pack: 'friki', difficulty: 2,
    notes: 'Anime real. Obvio: Another, Shiki, Ataque a los titanes.',
    obvious: ['another', 'ataque a los titanes', 'death note'],
    accepted: ['another#1', 'ataque a los titanes|shingeki no kyojin|attack on titan#1', 'death note#1', 'tokyo ghoul#2', 'parasyte|kiseijuu#2', 'shiki#2', 'higurashi#2', 'perfect blue#3', 'elfen lied#2', 'hellsing#3', 'devilman crybaby|devilman#2', 'the promised neverland|yakusoku no neverland#2', 'mieruko-chan#3', 'chainsaw man#2', 'jujutsu kaisen#3', 'monster#3', 'paranoia agent#3', 'junji ito collection|uzumaki#3', 'mononoke#4', 'serial experiments lain|lain#3', 'pokemon#4', 'doraemon#4', 'mi vecino totoro|totoro#4', 'el viaje de chihiro#3'],
  },

  // ═════════════ CULTURA GENERAL MALDITA ═════════════
  {
    id: 'q120', text: 'Nombra un monumento que sería un buen escenario para una película de terror.', type: 'objetiva', pack: 'general', difficulty: 1,
    notes: 'Monumento o lugar real. Premia que sea inesperado (La Sagrada Familia de noche, el Valle de los Caídos…).',
    obvious: ['las catacumbas de parís', 'el castillo de drácula', 'la torre de londres'],
    accepted: ['las catacumbas de parís|catacumbas de paris|catacumbas#1', 'castillo de bran|castillo de dracula#1', 'torre de londres#1', 'chernobyl|pripyat#2', 'alcatraz#2', 'la sagrada familia|sagrada familia#3', 'el escorial|monasterio de el escorial#3', 'stonehenge#3', 'la alhambra#3', 'el coliseo|coliseo#3', 'machu picchu#4', 'las pirámides|piramides de egipto|piramides#2', 'la torre eiffel|torre eiffel#3', 'el valle de los caidos|cuelgamuros#3', 'el palacio de linares#3', 'belchite#3', 'isla de las muñecas#2', 'la estatua de la libertad#4', 'la puerta de alcalá|puerta de alcala#4', 'el acueducto de segovia|acueducto de segovia#4', 'el hotel stanley#3', 'la casa winchester#3'],
  },
  {
    id: 'q121', text: 'Nombra una leyenda urbana española.', type: 'objetiva', pack: 'general', difficulty: 2,
    notes: 'Leyenda urbana o del folclore español real.',
    obvious: ['la chica de la curva', 'el hombre del saco', 'el sacamantecas'],
    accepted: ['la chica de la curva#1', 'el hombre del saco#1', 'el sacamantecas#2', 'la santa compaña#2', 'el coco#2', 'el palacio de linares#2', 'las caras de bélmez|caras de belmez#2', 'el caso vallecas|vallecas#3', 'la casa de las siete chimeneas#3', 'el tren fantasma de abegondo#4', 'el hospital del tórax|hospital del torax#3', 'el niño de la luz#4', 'la llorona#4', 'el tío mantequero|tio mantequero#3', 'la mano peluda#3', 'el gamusino#3', 'la dama blanca de la cartuja#4', 'el diablo de madrid#4', 'la bruja de zugarramurdi|zugarramurdi#3', 'el chupasangre#4', 'el busgosu#4', 'el cuélebre|cuelebre#3', 'el castillo de mataplana#4'],
  },
  {
    id: 'q122', text: 'Nombra un animal que, a oscuras, parecería un monstruo.', type: 'objetiva', pack: 'general', difficulty: 1,
    notes: 'Animal real.',
    obvious: ['un murciélago', 'una araña', 'un búho', 'un cuervo'],
    accepted: ['murciélago|murcielago#1', 'araña|arana#1', 'búho|buho|lechuza#1', 'cuervo#2', 'polilla#2', 'gato negro|gato#2', 'cabra#2', 'aye-aye|aye aye#4', 'rape|pez rape#3', 'pez abisal|pez linterna#3', 'tapir#4', 'ciervo#3', 'jabalí|jabali#3', 'mono#3', 'mantis#3', 'sapo|rana#3', 'tarántula|tarantula#2', 'ciempiés|ciempies#2', 'calamar gigante#3', 'oso#3', 'llama#4', 'avestruz#4', 'pulpo#3', 'zarigüeya|zarigueya#3', 'lémur|lemur#4', 'tejón|tejon#4', 'cigüeña|ciguena#4', 'perro sin pelo#4'],
  },
  {
    id: 'q123', text: 'Nombra un número que dé mal rollo.', type: 'objetiva', pack: 'general', difficulty: 2,
    notes: 'Número con connotación terrorífica o supersticiosa conocida (666, 13, 237, A113…). Si no tiene ninguna, inválida salvo que la conexión cómica sea evidente.',
    obvious: ['666', '13', '4'],
    accepted: ['666#1', '13#1', '237|habitacion 237#3', '4#3', 'a113#4', '1408#3', '23#3', '7|siete dias#3', '616#4', '3 33|333#4', '1 de abril#4', '0#4', '1138#4', '217#4'],
  },
  {
    id: 'q124', text: '¿Qué día de la semana es el más terrorífico y por qué?', type: 'hipotetica', pack: 'general', difficulty: 1,
    notes: 'Día de la semana con motivo implícito o explícito.',
    obvious: ['lunes', 'martes 13', 'viernes 13'],
  },
  {
    id: 'q125', text: 'Nombra una tradición real que da un poco de miedo.', type: 'objetiva', pack: 'general', difficulty: 2,
    notes: 'Tradición, fiesta o costumbre real del mundo.',
    obvious: ['halloween', 'día de muertos', 'la santa compaña'],
    accepted: ['halloween#1', 'día de muertos|dia de muertos#1', 'samhain#3', 'el colacho|colacho#3', 'la procesión de los ataúdes|santa marta de ribarteme|procesion de ataudes#3', 'krampus|krampusnacht#2', 'el entroido#3', 'los jarramplas|jarramplas#3', 'la noche de walpurgis|walpurgis#3', 'los cascaborras#4', 'las fallas#4', 'el toro de la vega#4', 'el día de los santos inocentes|santos inocentes#3', 'la tomatina#4', 'los peliqueiros#4', 'la noche de san juan#3', 'el carnaval de venecia#3', 'famadihana#4', 'la noche de las ánimas|noche de animas#3', 'el tió de nadal|tio de nadal|caga tio#3'],
  },
  {
    id: 'q126', text: '¿Qué frase de tu madre daría más miedo en una película de terror?', type: 'creativa', pack: 'general', difficulty: 1,
    notes: 'Frase típica de madre española reinterpretada como terror.',
    obvious: ['ya hablaremos en casa', 'como vaya yo y lo encuentre', 'a la cama'],
  },

  // ═════════════ CULTO ═════════════
  {
    id: 'q130', text: 'Nombra una película de culto que no sea de terror pero dé mal rollo.', type: 'objetiva', pack: 'culto', difficulty: 3,
    notes: 'Película real no catalogada como terror pero perturbadora (Eraserhead, El club de la lucha, Donnie Darko, Mulholland Drive…).',
    obvious: ['donnie darko', 'el club de la lucha', 'eraserhead'],
    accepted: ['donnie darko#1', 'el club de la lucha|fight club#1', 'eraserhead|cabeza borradora#2', 'mulholland drive#2', 'la naranja mecánica|la naranja mecanica#2', 'requiem por un sueño|requiem for a dream#2', 'el show de truman#3', 'terciopelo azul#3', 'oldboy#3', 'enemy#3', 'perfect blue#3', 'canino#3', 'el faro|the lighthouse#3', 'bajo la piel#3', 'la langosta|the lobster#3', 'el cisne negro|black swan#2', 'pink floyd the wall|the wall#3', 'willy wonka|charlie y la fabrica de chocolate#3', 'la historia interminable#4', 'dentro del laberinto|labyrinth#3', 'cristal oscuro|dark crystal#3', 'el mago de oz#4', 'regreso a oz#3', 'pinocho#4', 'beau tiene miedo#3', 'holy motors#4', 'arrebato#4'],
  },
  {
    id: 'q131', text: 'Nombra una película que viste a escondidas cuando eras demasiado pequeño.', type: 'objetiva', pack: 'culto', difficulty: 1,
    notes: 'Película real, preferiblemente no apta para niños. Respuesta personal: valida que sea una película real.',
    obvious: ['it', 'el exorcista', 'chucky'],
    accepted: ['it|eso#1', 'el exorcista#1', 'chucky|muñeco diabólico#1', 'poltergeist#2', 'tiburón|tiburon#2', 'alien#2', 'scream#2', 'gremlins#2', 'pesadilla en elm street#2', 'el silencio de los corderos#3', 'jurassic park#3', 'abre los ojos#3', 'la profecía#3', 'tesis#3', 'el resplandor#2', 'candyman#3', 'el día de la bestia#3', 'robocop#3', 'terminator#3', 'depredador#3', 'los goonies#4', 'la historia interminable#4', 'el rey león#4', 'temblores#3'],
  },
  {
    id: 'q132', text: '¿Qué escena de película te traumatizó de pequeño?', type: 'creativa', pack: 'culto', difficulty: 1,
    notes: 'Escena reconocible (descripción breve) de una película real. La muerte de la madre de Bambi o Artax en el pantano son clásicos.',
    obvious: ['la madre de bambi', 'artax', 'mufasa', 'la niña del exorcista'],
  },
  {
    id: 'q133', text: 'Nombra un personaje de película que siempre hace lo contrario de lo que harías tú.', type: 'objetiva', pack: 'culto', difficulty: 3,
    notes: 'Personaje real de película (normalmente un incauto del terror).',
    obvious: ['la rubia de las películas', 'el que baja al sótano'],
    accepted: ['casey becker#3', 'tina#4', 'ed warren#4', 'jack torrance#3', 'sally|sally hardesty#4', 'randy meeks|randy#3', 'heather donahue#3', 'eric|hereditary#3', 'peter graham#3', 'la familia lambert#4', 'jason#4', 'tom|fiesta#4'],
  },
  {
    id: 'q134', text: '¿Qué cinta de VHS encontrarías en el desván de tus abuelos?', type: 'creativa', pack: 'culto', difficulty: 2,
    notes: 'Título real o inventado de cinta. Humor nostálgico.',
    obvious: ['la boda', 'el bautizo', 'una película porno', 'grabación de navidad'],
  },

  // ═════════════ LUGARES ═════════════
  {
    id: 'q140', text: 'Nombra un lugar de película de terror en el que nunca pasarías una noche.', type: 'objetiva', pack: 'lugares', difficulty: 1,
    notes: 'Lugar ficticio de película/serie/juego de terror.',
    obvious: ['el hotel overlook', 'silent hill', 'crystal lake', 'elm street'],
    accepted: ['hotel overlook|overlook|el hotel de el resplandor#1', 'silent hill#1', 'crystal lake|campamento crystal lake#1', 'elm street#1', 'derry#2', 'amityville#2', 'el motel bates|bates motel#2', 'hill house#2', 'raccoon city#2', 'la cabaña en el bosque|cabaña#2', 'nostromo#3', 'castle rock#3', 'haddonfield#2', 'el edificio de rec|rambla de catalunya#3', 'hawkins#2', 'el pueblo de midsommar|harga#3', 'la mansión spencer|mansion spencer#3', 'el sótano de la casa perron#3', 'el lejano|the further#3', 'el orfanato#2', 'the backrooms|backrooms#3', 'el pozo#3', 'el hotel cortez#3', 'la isla de los niños|almanzora#4', 'black lodge|logia negra#4', 'el cementerio de animales#3'],
  },
  {
    id: 'q141', text: '¿Qué hay realmente detrás de la puerta de la habitación 237?', type: 'creativa', pack: 'lugares', difficulty: 2,
    notes: 'Referencia a El Resplandor. La respuesta de la película (una mujer en la bañera) es la obvia. Premia lo absurdo/ingenioso.',
    obvious: ['una mujer en la bañera', 'un fantasma', 'una anciana'],
  },
  {
    id: 'q142', text: '¿Qué encontrarías en el sótano de una casa encantada que no esperarías?', type: 'absurda', pack: 'lugares', difficulty: 1,
    notes: 'Objeto o situación inesperada.',
    obvious: ['un cadáver', 'un fantasma', 'una muñeca'],
  },
  {
    id: 'q143', text: '¿Qué hay en la habitación A113?', type: 'creativa', pack: 'lugares', difficulty: 3,
    notes: 'A113 es un aula de CalArts que Pixar y otros esconden en sus películas. Premia el guiño a la animación o cualquier respuesta ingeniosa.',
    obvious: ['nada', 'un aula', 'pixar'],
  },
  {
    id: 'q144', text: '¿Qué dirías al teléfono que suena en una casa vacía?', type: 'absurda', pack: 'lugares', difficulty: 1,
    notes: 'Frase. Referencias (Scream: «¿Cuál es tu película de terror favorita?»; The Ring: siete días).',
    obvious: ['quién es', 'diga', 'hola'],
  },
  {
    id: 'q145', text: '¿Qué hay al final del pasillo del hotel?', type: 'creativa', pack: 'lugares', difficulty: 1,
    notes: 'Cualquier cosa. Las gemelas son lo obvio.',
    obvious: ['dos gemelas', 'las gemelas', 'un ascensor de sangre', 'una puerta'],
  },

  // ═════════════ SUPERVIVENCIA ═════════════
  {
    id: 'q150', text: '¿Cuál es el peor lugar para esconderse en una película de terror?', type: 'hipotetica', pack: 'supervivencia', difficulty: 1,
    notes: 'Lugar. Obvio: armario, debajo de la cama, ducha.',
    obvious: ['el armario', 'debajo de la cama', 'la ducha', 'el sótano'],
  },
  {
    id: 'q151', text: '¿A quién de tu grupo de amigos sacrificarías primero ante un monstruo?', type: 'hipotetica', pack: 'supervivencia', difficulty: 1,
    notes: 'Persona o rol (el que siempre llega tarde, el que habla de criptomonedas…). No permitas insultos a personas reales identificables con nombre y apellido.',
    obvious: ['al más lento', 'al que habla más', 'al gracioso'],
  },
  {
    id: 'q152', text: '¿Qué harías si oyes tu nombre susurrado desde el armario?', type: 'hipotetica', pack: 'supervivencia', difficulty: 1,
    notes: 'Acción.',
    obvious: ['huir', 'abrirlo', 'gritar', 'cerrarlo con llave'],
  },
  {
    id: 'q153', text: '¿Qué tres palabras gritarías para espantar a un demonio?', type: 'creativa', pack: 'supervivencia', difficulty: 2,
    notes: 'Frase corta. No es necesario que sean exactamente tres palabras, pero se valora.',
    obvious: ['el poder de cristo te obliga', 'vete de aquí', 'fuera de aquí'],
  },
  {
    id: 'q154', text: '¿Qué llevarías en la mochila para pasar una noche en el bosque de Blair?', type: 'creativa', pack: 'supervivencia', difficulty: 2,
    notes: 'Objeto. Mapa, linterna y GPS son lo obvio.',
    obvious: ['un mapa', 'una linterna', 'un gps', 'una brújula'],
  },
  {
    id: 'q155', text: '¿Cuál sería tu frase para sobrevivir al interrogatorio de un fantasma?', type: 'creativa', pack: 'supervivencia', difficulty: 2,
    notes: 'Frase.',
    obvious: ['no sé nada', 'soy inocente', 'yo no he sido'],
  },
  {
    id: 'q156', text: '¿Cómo saldrías de un ascensor detenido en un hotel encantado?', type: 'hipotetica', pack: 'supervivencia', difficulty: 2,
    notes: 'Método. Por la trampilla es lo obvio.',
    obvious: ['por la trampilla', 'por el techo', 'pulsando el botón de emergencia'],
  },

  // ═════════════ CRIATURAS / VILLANOS extra ═════════════
  {
    id: 'q160', text: 'Nombra una criatura del folclore que no querrías encontrarte.', type: 'objetiva', pack: 'criaturas', difficulty: 2,
    notes: 'Criatura de mitología, folclore o leyenda real de cualquier cultura.',
    obvious: ['el chupacabras', 'el hombre lobo', 'un vampiro', 'el wendigo'],
    accepted: ['chupacabras|el chupacabras#1', 'hombre lobo|lobisome|licantropo#1', 'vampiro#1', 'wendigo#2', 'la llorona#2', 'banshee#2', 'la santa compaña#2', 'krampus#2', 'el coco#2', 'baba yaga#3', 'trasgu#3', 'cuélebre|cuelebre#3', 'nuckelavee#4', 'kappa#3', 'jorogumo#4', 'golem#3', 'gorgona|medusa#3', 'mothman#3', 'kitsune#3', 'súcubo|sucubo#3', 'lamia#3', 'skinwalker#3', 'nahual#3', 'la tarasca#4', 'el basilisco#3', 'mandrágora|mandragora#3', 'el busgosu#4', 'lilith#3', 'el trasno#4', 'el nuberu#4', 'la guaxa#4', 'la xana|xana#4', 'el cadejo#4', 'el ojancanu#4'],
  },
  {
    id: 'q161', text: '¿Qué hace un hombre lobo en las noches que no hay luna llena?', type: 'absurda', pack: 'criaturas', difficulty: 1,
    notes: 'Actividad cotidiana con gracia.',
    obvious: ['dormir', 'ver la tele', 'depilarse'],
  },
  {
    id: 'q162', text: '¿Qué hobby secreto tendría Michael Myers?', type: 'absurda', pack: 'villanos', difficulty: 1,
    notes: 'Hobby.',
    obvious: ['tallar calabazas', 'coleccionar máscaras', 'cocinar'],
  },
  {
    id: 'q163', text: '¿Cuál sería el trabajo a tiempo parcial de Ghostface?', type: 'absurda', pack: 'villanos', difficulty: 2,
    notes: 'Trabajo con lógica cómica (teleoperador es lo obvio).',
    obvious: ['teleoperador', 'cartero', 'actor'],
  },
  {
    id: 'q164', text: '¿Qué tienen en común un fantasma y tu exjefe?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Comparación graciosa.',
    obvious: ['que dan miedo', 'que no se van', 'que no existen'],
  },
  {
    id: 'q165', text: '¿Qué le preguntarías al xenomorfo en una entrevista de trabajo?', type: 'absurda', pack: 'criaturas', difficulty: 2,
    notes: 'Pregunta. Referencias a Alien suman.',
    obvious: ['por qué quieres trabajar aquí', 'cuáles son tus defectos'],
  },
  {
    id: 'q166', text: 'Nombra un monstruo clásico de la Universal.', type: 'objetiva', pack: 'criaturas', difficulty: 3,
    notes: 'Monstruos de los estudios Universal (años 20-50).',
    obvious: ['drácula', 'frankenstein', 'la momia', 'el hombre lobo'],
    accepted: ['drácula|dracula#1', 'el monstruo de frankenstein|frankenstein#1', 'la momia|momia#1', 'el hombre lobo|hombre lobo#1', 'el hombre invisible#2', 'la criatura del lago negro|gill man#2', 'la novia de frankenstein#2', 'el fantasma de la ópera|fantasma de la opera#3', 'el jorobado de notre dame|quasimodo#3', 'la hija de dracula#4', 'el doctor jekyll|mr hyde#4', 'el hijo de frankenstein#4', 'el ser|this island earth#4'],
  },
  {
    id: 'q167', text: '¿Qué crema usaría una momia para la piel?', type: 'absurda', pack: 'criaturas', difficulty: 1,
    notes: 'Producto real o inventado.',
    obvious: ['nivea', 'hidratante', 'crema antiarrugas'],
  },

  // ═════════════ MÁS ABSURDAS / MIXTAS ═════════════
  {
    id: 'q170', text: '¿Qué serie verías en bucle si te quedaras encerrado para siempre en la habitación del pánico?', type: 'hipotetica', pack: 'series', difficulty: 1,
    notes: 'Serie real.',
    obvious: ['friends', 'los simpson', 'la que se avecina', 'the office'],
  },
  {
    id: 'q171', text: '¿Qué hay en el taper que te dejó tu madre en la nevera desde 2019?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Cosa o criatura. Humor doméstico.',
    obvious: ['lentejas', 'una nueva forma de vida', 'moho'],
  },
  {
    id: 'q172', text: '¿Qué diría Siri si estuviera poseída?', type: 'creativa', pack: 'absurdas', difficulty: 2,
    notes: 'Frase.',
    obvious: ['no te he entendido', 'te estoy escuchando', 'muere'],
  },
  {
    id: 'q173', text: '¿Qué palabra nunca deberías decir tres veces frente a un espejo?', type: 'creativa', pack: 'absurdas', difficulty: 1,
    notes: 'Palabra. Candyman, Bloody Mary y Beetlejuice son obvias; el humor (p. ej. «Hacienda») puntúa mucho.',
    obvious: ['candyman', 'bloody mary', 'beetlejuice', 'verónica'],
  },
  {
    id: 'q174', text: '¿Qué ingrediente secreto lleva la tortilla de una bruja?', type: 'absurda', pack: 'absurdas', difficulty: 1,
    notes: 'Ingrediente. Y sí, con o sin cebolla también vale si tiene gracia.',
    obvious: ['ojos', 'sangre', 'cebolla', 'ancas de rana'],
  },
  {
    id: 'q175', text: '¿Qué le dirías a tu reflejo si de repente dejara de imitarte?', type: 'hipotetica', pack: 'absurdas', difficulty: 2,
    notes: 'Frase.',
    obvious: ['qué haces', 'para', 'quién eres'],
  },
  {
    id: 'q176', text: '¿Qué objeto llevarías a la habitación del pánico para no aburrirte?', type: 'hipotetica', pack: 'friki', difficulty: 1,
    notes: 'Objeto. Natalia diría la Switch.',
    obvious: ['el móvil', 'una consola', 'un libro', 'la switch'],
  },
  {
    id: 'q177', text: '¿Qué sonido te daría más miedo oír a las 3:33 de la madrugada?', type: 'creativa', pack: 'supervivencia', difficulty: 1,
    notes: 'Sonido.',
    obvious: ['pasos', 'una risa', 'una puerta', 'un bebé llorando'],
  },
  {
    id: 'q178', text: '¿Qué película de animación sería la más aterradora con actores reales?', type: 'objetiva', pack: 'culto', difficulty: 2,
    notes: 'Película de animación real.',
    obvious: ['toy story', 'pinocho', 'coraline'],
    accepted: ['toy story#1', 'pinocho#1', 'coraline#1', 'el rey león|el rey leon#2', 'shrek#2', 'monstruos sa|monstruos s.a.#2', 'el viaje de chihiro|chihiro#2', 'la novia cadáver|la novia cadaver#3', 'pesadilla antes de navidad#2', 'ratatouille#3', 'up#3', 'del revés|del reves|inside out#3', 'buscando a nemo#3', 'wall-e|wall e#3', 'dumbo#3', 'fantasía|fantasia#3', 'el castillo ambulante#3', 'akira#3', 'el gigante de hierro#4', 'la tumba de las luciernagas#4', 'cars#3', 'la sirenita#3', 'los increíbles|los increibles#3', 'el planeta salvaje#4', 'la ratonera#4', 'monster house#2', 'paranorman#3', 'frankenweenie#3', 'mi vecino totoro|totoro#3'],
  },
  {
    id: 'q179', text: '¿Qué plato de comida española sería el más inquietante servido en una mansión encantada?', type: 'absurda', pack: 'general', difficulty: 1,
    notes: 'Plato español real.',
    obvious: ['morcilla', 'callos', 'sangre encebollada', 'caracoles'],
  },
  {
    id: 'q180', text: '¿Qué escribirías en el libro de visitas de la habitación del pánico?', type: 'creativa', pack: 'lugares', difficulty: 2,
    notes: 'Frase.',
    obvious: ['socorro', 'no volveré', 'ayuda'],
  },
  {
    id: 'q181', text: '¿Cuál es el peor regalo de cumpleaños para alguien que vive en una casa encantada?', type: 'absurda', pack: 'absurdas', difficulty: 2,
    notes: 'Regalo.',
    obvious: ['una ouija', 'una muñeca', 'un espejo'],
  },
  {
    id: 'q182', text: '¿Qué famoso sobreviviría a cualquier película de terror?', type: 'hipotetica', pack: 'friki', difficulty: 1,
    notes: 'Persona famosa real (no ofensivo). Premia la lógica cómica.',
    obvious: ['chuck norris', 'keanu reeves', 'bear grylls'],
  },
  {
    id: 'q183', text: '¿Qué le pondrías a un fantasma para que dejara de dar miedo?', type: 'absurda', pack: 'criaturas', difficulty: 1,
    notes: 'Prenda, objeto o idea.',
    obvious: ['un sombrero', 'una nariz de payaso', 'gafas de sol'],
  },
  {
    id: 'q184', text: '¿Qué objeto del IKEA sería un arma perfecta en una película de terror?', type: 'absurda', pack: 'supervivencia', difficulty: 2,
    notes: 'Mueble u objeto (nombre real de IKEA o descripción). La llave Allen es lo obvio.',
    obvious: ['la llave allen', 'una estantería', 'billy'],
  },
  {
    id: 'q185', text: 'Nombra algo que nunca harías en una película de terror y siempre haces en la vida real.', type: 'hipotetica', pack: 'supervivencia', difficulty: 2,
    notes: 'Acción cotidiana.',
    obvious: ['ducharme', 'bajar al sótano', 'abrir la puerta', 'decir ahora vuelvo'],
  },
  // ═════════════ AMPLIACIÓN (q186–q209): 40 preguntas por tipo; refuerza los packs con menos ═════════════
  // ── Objetivas ──
  {
    id: 'q186', text: 'Nombra un personaje de Stranger Things.', type: 'objetiva', pack: 'series', difficulty: 1,
    notes: 'Personaje o criatura de la serie Stranger Things (cualquier temporada).',
    obvious: ['eleven', 'once', 'will', 'dustin', 'hopper'],
    accepted: ['eleven|once|el#1', 'will byers|will#1', 'mike wheeler|mike#1', 'dustin henderson|dustin#1', 'jim hopper|hopper#1', 'lucas sinclair|lucas#2', 'max mayfield|max#2', 'steve harrington|steve#2', 'joyce byers|joyce#2', 'nancy wheeler|nancy#2', 'eddie munson|eddie#2', 'vecna|henry creel|uno#2', 'demogorgon#2', 'jonathan byers|jonathan#3', 'robin buckley|robin#3', 'azotamentes|el azotamentes|mind flayer#3', 'billy hargrove|billy#3', 'erica sinclair|erica#3', 'martin brenner|brenner|papa#3', 'bob newby|bob#3', 'barb|barbara holland#3', 'murray bauman|murray#4', 'argyle#4', 'kali|ocho#4', 'demodogo|demodog#4'],
  },
  {
    id: 'q187', text: 'Nombra un personaje de la saga Resident Evil.', type: 'objetiva', pack: 'videojuegos', difficulty: 2,
    notes: 'Personaje o criatura de los videojuegos de Resident Evil (las películas de imagen real también valen si el personaje existe).',
    obvious: ['leon', 'jill', 'wesker', 'nemesis'],
    accepted: ['leon s kennedy|leon kennedy|leon#1', 'jill valentine|jill#1', 'chris redfield|chris#1', 'albert wesker|wesker#1', 'lady dimitrescu|alcina dimitrescu|dimitrescu#1', 'claire redfield|claire#2', 'ada wong|ada#2', 'nemesis|nemesis t-type#2', 'mr x|señor x|tyrant#2', 'ethan winters|ethan#2', 'ashley graham|ashley#2', 'karl heisenberg|heisenberg#2', 'barry burton|barry#3', 'rebecca chambers|rebecca#3', 'carlos oliveira|carlos#3', 'sherry birkin|sherry#3', 'william birkin|birkin#3', 'ramon salazar|salazar#3', 'osmund saddler|saddler#3', 'luis sera|luis#3', 'madre miranda|mother miranda|miranda#3', 'jack baker|jack#3', 'mia winters|mia#3', 'el mercader|merchant#3', 'hunk#4', 'ozwell spencer|spencer#4', 'jake muller|jake#4', 'piers nivans|piers#4'],
  },
  {
    id: 'q188', text: 'Nombra una festividad del mundo dedicada a los muertos o a los espíritus.', type: 'objetiva', pack: 'general', difficulty: 2,
    notes: 'Celebración real (actual o histórica) relacionada con difuntos, ánimas o espíritus. Leyendas sueltas no valen.',
    obvious: ['halloween', 'dia de muertos', 'todos los santos'],
    accepted: ['halloween#1', 'día de muertos|dia de muertos|dia de los muertos#1', 'todos los santos|dia de todos los santos#1', 'día de difuntos|dia de difuntos|dia de los fieles difuntos#2', 'samhain|samaín|samain#2', 'noche de walpurgis|walpurgis#3', 'obon|festival obon|bon#3', 'festival de los fantasmas hambrientos|zhongyuan|mes de los fantasmas#3', 'qingming|festival qingming#4', 'chuseok#4', 'famadihana#4', 'pchum ben#4', 'gai jatra#4', 'santa muerte#4', 'noche de ánimas|noche de animas#3'],
  },
  {
    id: 'q189', text: 'Nombra una película dirigida por John Carpenter.', type: 'objetiva', pack: 'culto', difficulty: 3,
    notes: 'Largometraje dirigido por John Carpenter (no solo producido o con su música). Comprueba la autoría.',
    obvious: ['halloween', 'la cosa'],
    accepted: ['halloween|la noche de halloween#1', 'la cosa|the thing|el enigma de otro mundo#1', 'la niebla|the fog#2', 'christine#2', 'están vivos|estan vivos|they live#2', 'golpe en la pequeña china|golpe en la pequena china|big trouble in little china#2', '1997 rescate en nueva york|rescate en nueva york|escape from new york#2', 'asalto a la comisaría del distrito 13|asalto al distrito 13|assault on precinct 13#3', 'el príncipe de las tinieblas|el principe de las tinieblas|prince of darkness#3', 'en la boca del miedo|in the mouth of madness#3', 'vampiros|vampires#3', 'starman#3', 'el pueblo de los malditos|village of the damned#3', 'dark star#4', 'fantasmas de marte|ghosts of mars#4', 'the ward|la sala#4', 'memorias de un hombre invisible#4', '2013 rescate en los ángeles|rescate en los angeles|escape from la#3'],
  },
  // ── Creativas ──
  {
    id: 'q190', text: 'Inventa el título de una serie de terror ambientada en tu comunidad de vecinos.', type: 'creativa', pack: 'series', difficulty: 2,
    notes: 'Título inventado. Premia los juegos de palabras con la vida vecinal (derramas, juntas, el del quinto).',
    obvious: ['el vecino', 'la que se avecina', 'aqui no hay quien viva'],
  },
  {
    id: 'q191', text: 'Inventa el nombre de una carta maldita de un juego de cartas coleccionables.', type: 'creativa', pack: 'friki', difficulty: 2,
    notes: 'Nombre de carta inventado (puede incluir efecto breve).',
    obvious: ['carta maldita', 'la muerte', 'el demonio'],
  },
  {
    id: 'q192', text: 'Inventa un logro de videojuego que solo se desbloquee en una casa encantada.', type: 'creativa', pack: 'videojuegos', difficulty: 2,
    notes: 'Nombre de logro o trofeo (con o sin condición).',
    obvious: ['sobrevive la noche', 'cazafantasmas', 'no morir'],
  },
  {
    id: 'q193', text: 'Inventa el lema de la academia donde estudian los asesinos de slasher.', type: 'creativa', pack: 'villanos', difficulty: 2,
    notes: 'Lema breve. Premia las referencias a los clichés del slasher (andar despacio, volver siempre).',
    obvious: ['nunca corras', 'siempre vuelve', 'mata o muere'],
  },
  {
    id: 'q194', text: 'Inventa una superstición nueva que todo el mundo debería respetar.', type: 'creativa', pack: 'general', difficulty: 1,
    notes: 'Superstición inventada (no vale una existente como el gato negro).',
    obvious: ['no pasar bajo una escalera', 'no romper un espejo', 'el gato negro'],
  },
  // ── Absurdas ──
  {
    id: 'q195', text: '¿Qué prueba pondría Drácula en un reality de supervivencia?', type: 'absurda', pack: 'series', difficulty: 2,
    notes: 'Prueba concreta con lógica vampírica o televisiva.',
    obvious: ['donar sangre', 'aguantar el sol', 'comer ajo'],
  },
  {
    id: 'q196', text: '¿Qué haría un hombre lobo en un videoclub de los 90?', type: 'absurda', pack: 'culto', difficulty: 1,
    notes: 'Acción breve. Las referencias a películas de licántropos o a la cultura del videoclub suman.',
    obvious: ['aullar', 'alquilar una peli de lobos', 'comerse al dependiente'],
  },
  // ── Hipotéticas ──
  {
    id: 'q197', text: 'Si pudieras entrar durante un episodio en una serie de terror, ¿en cuál sería?', type: 'hipotetica', pack: 'series', difficulty: 1,
    notes: 'Serie real de terror, misterio o fantasía oscura.',
    obvious: ['stranger things', 'the walking dead', 'american horror story'],
  },
  {
    id: 'q198', text: 'Si un personaje de serie te acompañara a una casa encantada, ¿a quién elegirías?', type: 'hipotetica', pack: 'series', difficulty: 2,
    notes: 'Personaje de una serie real (de cualquier género). Premia la lógica: quién sería útil o divertido.',
    obvious: ['eleven', 'rick grimes', 'sherlock holmes'],
  },
  {
    id: 'q199', text: 'Si tu casa estuviera encantada, ¿qué habitación tendría más fantasmas?', type: 'hipotetica', pack: 'general', difficulty: 1,
    notes: 'Estancia de una casa (con o sin motivo).',
    obvious: ['el sotano', 'el baño', 'el desvan'],
  },
  {
    id: 'q200', text: 'Si tuvieras que vivir en una época histórica llena de monstruos, ¿cuál elegirías?', type: 'hipotetica', pack: 'general', difficulty: 2,
    notes: 'Época, siglo o periodo histórico real.',
    obvious: ['la edad media', 'la prehistoria', 'la epoca victoriana'],
  },
  {
    id: 'q201', text: 'Si pudieras usar un arma de videojuego contra un fantasma, ¿cuál sería?', type: 'hipotetica', pack: 'videojuegos', difficulty: 1,
    notes: 'Arma u objeto de un videojuego real.',
    obvious: ['la aspiradora de luigi', 'la motosierra', 'la escopeta'],
  },
  {
    id: 'q202', text: 'Si fueras el jefe final de un videojuego de terror, ¿cuál sería tu punto débil?', type: 'hipotetica', pack: 'videojuegos', difficulty: 2,
    notes: 'Punto débil concreto. Premia lo personal o cotidiano.',
    obvious: ['la luz', 'el agua', 'la cabeza'],
  },
  {
    id: 'q203', text: 'Si pudieras salvar a un personaje secundario de una película de culto, ¿a quién salvarías?', type: 'hipotetica', pack: 'culto', difficulty: 3,
    notes: 'Personaje secundario de una película real que muere o lo pasa mal en la trama.',
    obvious: ['barb', 'el perro', 'el mejor amigo'],
  },
  {
    id: 'q204', text: 'Si te dieran un papel en una película de serie B, ¿qué criatura absurda querrías que te persiguiera?', type: 'hipotetica', pack: 'culto', difficulty: 2,
    notes: 'Criatura de serie B (real o inventada). Premia lo ridículo: tomates asesinos, tiburones voladores.',
    obvious: ['un tiburon', 'un zombi', 'tomates asesinos'],
  },
  {
    id: 'q205', text: 'Si pudieras invocar a un personaje de manga o anime para que te defendiera de un demonio, ¿a quién?', type: 'hipotetica', pack: 'friki', difficulty: 1,
    notes: 'Personaje de manga o anime real.',
    obvious: ['goku', 'naruto', 'saitama'],
  },
  {
    id: 'q206', text: 'Si tu grupo de rol se perdiera en una mansión maldita, ¿qué clase de personaje serías?', type: 'hipotetica', pack: 'friki', difficulty: 2,
    notes: 'Clase o rol de juego de rol (real o inventada), idealmente con lógica de supervivencia.',
    obvious: ['mago', 'guerrero', 'picaro'],
  },
  {
    id: 'q207', text: 'Si un villano de terror diera una charla motivacional, ¿qué consejo daría?', type: 'hipotetica', pack: 'villanos', difficulty: 2,
    notes: 'Consejo breve con la lógica de un villano concreto o del género.',
    obvious: ['nunca te rindas', 'sigue adelante', 'vuelve siempre'],
  },
  {
    id: 'q208', text: 'Si Freddy Krueger se colara esta noche en tus sueños, ¿qué soñarías para defenderte?', type: 'hipotetica', pack: 'villanos', difficulty: 2,
    notes: 'Sueño, objeto o situación que se pueda soñar. Premia el ingenio.',
    obvious: ['que me despierto', 'que soy superman', 'con mi madre'],
  },
  {
    id: 'q209', text: 'Si heredaras un faro abandonado en una isla con niebla, ¿qué harías con él?', type: 'hipotetica', pack: 'lugares', difficulty: 1,
    notes: 'Plan concreto (vivir, vender, reformar…).',
    obvious: ['venderlo', 'quemarlo', 'un airbnb'],
  },
];

export const PACKS: PackInfo[] = [...TERROR_PACKS, ...CLASICA_PACKS, ...DIBUJOS_PACKS];
export const SEED_QUESTIONS: SeedQuestion[] = [...TERROR_QUESTIONS, ...CLASICA_QUESTIONS, ...DIBUJOS_QUESTIONS];
