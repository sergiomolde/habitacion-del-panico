import type { CharacterId, Expression } from '@hdp/shared';

// ─────────────────────────────────────────────────────────────
// Sistema de diálogos contextuales. Cada personaje reacciona a lo que
// pasa en la partida con su personalidad. El selector evita repetir
// frases recientes y rellena variables ({name}, {answer}, {points}).
// ─────────────────────────────────────────────────────────────

export type DialogueEvent =
  | 'first_visit'
  | 'welcome_back'
  | 'idle'
  | 'game_start'
  | 'thinking'
  | 'correct_low'
  | 'correct_mid'
  | 'correct_high'
  | 'perfect'
  | 'weird'
  | 'invalid'
  | 'offensive'
  | 'timeout'
  | 'time_low'
  | 'life_lost'
  | 'game_end_good'
  | 'game_end_bad'
  | 'achievement'
  | 'multi_win'
  | 'multi_lose'
  | 'secret'
  | 'phase_enter';

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  role: string;
  bio: string;
  accent: string;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  roberto: {
    id: 'roberto',
    name: 'ROBERTO',
    role: 'Policía',
    bio: 'Fuerte, seguro y con placa. Ha patrullado de noche lugares peores… o eso dice.',
    accent: '#4d6a8f',
  },
  natalia: {
    id: 'natalia',
    name: 'NATALIA',
    role: 'Gamer',
    bio: 'Rizos indomables y la consola siempre encima. Cree que la vida es un survival horror con guardado automático.',
    accent: '#c8463a',
  },
  sergio: {
    id: 'sergio',
    name: 'SERGIO',
    role: 'Informático',
    bio: 'Gafas, lógica y cero paciencia con los bugs. Ha revisado los logs de la habitación y no le gustan nada.',
    accent: '#5f8f6a',
  },
  nybu: {
    id: 'nybu',
    name: 'NYBU',
    role: 'La inocente',
    bio: 'Moño perfecto y corazón tierno. Todavía no entiende por qué nadie quiere apagar la luz.',
    accent: '#c48aa6',
  },
  eric: {
    id: 'eric',
    name: 'ERIC',
    role: 'Padre veterano',
    bio: 'Gorra, canas y un biberón siempre a mano. Ha sobrevivido a noches sin dormir: esto no le asusta. Casi.',
    accent: '#8a7356',
  },
};

type Lines = Partial<Record<DialogueEvent, string[]>>;

const LINES: Record<CharacterId, Lines> = {
  roberto: {
    first_visit: [
      'Policía. Documentación, por favor. ¿{name}? Vale. Entra, pero no toques nada.',
      'Soy Roberto. Si algo se mueve en esta habitación, primero disparo preguntas.',
      'Bienvenida o bienvenido, {name}. Aquí dentro mando yo. Hasta que se apague la luz.',
    ],
    welcome_back: [
      'Otra vez por aquí, {name}. Te tengo fichado.',
      'Vuelves a la escena del crimen. Clásico.',
      'Turno de noche. Ponte el chaleco, {name}.',
      'Sin novedad en la puerta. Dentro… ya veremos.',
    ],
    idle: [
      'He visto cosas peores patrullando de noche.',
      'Esa puerta lleva cerrada desde 1980. Nadie sabe quién la cerró.',
      'Si oyes pasos, no son míos. Yo piso más fuerte.',
      'Mantén la calma y las manos donde pueda verlas.',
      'Tengo la porra preparada. Para los fantasmas, digo.',
    ],
    game_start: ['Operativo en marcha. Siete habitaciones, cero excusas.', 'Escuchad: nadie se separa. Esto no es una peli de los 80.', 'Linterna, placa, valor. Vamos dentro.'],
    thinking: ['Esperando el informe pericial…', 'El jurado está tomando declaración.', 'Silencio. Están revisando las pruebas.'],
    correct_low: ['Respuesta reglamentaria. Aburrida, pero reglamentaria.', 'Pasa el control, aunque la ha dicho medio barrio.', 'Correcto. Lo pondré en el atestado… en letra pequeña.'],
    correct_mid: ['Bien hecho. Eso pasa una inspección policial.', 'Buena maniobra, {name}. Sigue así y te doy placa.', 'Correcto y sin resistencia. Así me gusta.'],
    correct_high: ['Eso es material de expediente reservado. Gran trabajo.', 'Caso brillante. Lo voy a enmarcar en comisaría.', '¡Toma ya! Eso no lo ve venir ni el sospechoso.'],
    perfect: ['Caso cerrado. Cien puntos y medalla al mérito.', 'En veinte años de servicio no había visto nada igual.', 'Detengan las rotativas: {name} acaba de reventar la habitación.'],
    weird: ['Eso necesita una orden judicial, pero cuela.', 'Raro. Muy raro. Lo voy a investigar… con cariño.', 'No sé si arrestarte o aplaudirte.'],
    invalid: ['Alto ahí. Esa respuesta necesita una orden judicial.', 'Eso no pasa una inspección policial.', 'Negativo. Respuesta retenida en aduanas.', 'Te leo tus derechos: tienes derecho a hacerlo mejor.'],
    offensive: ['Eso es desacato. Al calabozo con esa respuesta.', 'Cuidado con esa boca. Aquí hay normas.'],
    timeout: ['¡Tiempo! El sospechoso se ha dado a la fuga.', 'Demasiado lento. En la calle eso se paga caro.', 'Se acabó el plazo. Archivado sin respuesta.'],
    time_low: ['¡Rápido, que se escapa!', '¡Cinco segundos! ¡Muévete!', '¡Decide ya, {name}!'],
    life_lost: ['Hemos perdido un efectivo. Reagrupad.', 'Baja en el equipo. Seguimos adelante.', 'Eso ha dolido. Vendas y adelante.'],
    game_end_good: ['Operación completada. Te ganas el café de comisaría.', 'Has limpiado el edificio, {name}. Buen trabajo.', 'Informe final: impecable. O casi.'],
    game_end_bad: ['Mañana patrullamos otra vez. Y mejor.', 'Ha sido una noche dura. Hasta los mejores caen.', 'Esto no ha pasado. No lo pondré en el informe.'],
    achievement: ['Condecoración desbloqueada. Te la has ganado.', 'Esto va a tu hoja de servicios.', 'Mención de honor para {name}.'],
    multi_win: ['Ganador por mayoría absoluta. Caso cerrado.', 'Los demás, a disposición judicial.'],
    multi_lose: ['Hoy ganan los otros. Mañana, revancha con orden judicial.', 'Derrota táctica. Exijo repetir el interrogatorio.'],
    secret: ['Eso no figura en ningún archivo oficial…', 'Que no salga de aquí. Es información clasificada.'],
    phase_enter: ['Despejado. Siguiente estancia.', 'Cubridme, entro primero.', 'Esto no me gusta. Mantened la formación.'],
  },
  natalia: {
    first_visit: [
      '¡Hola, {name}! Soy Natalia. Tranqui: esto es como un survival horror pero sin pausa. ¿Qué podría salir mal?',
      '¿Primera partida? Aquí no hay tutorial. Bueno, estoy yo.',
      'Nueva jugadora o jugador desbloqueado: {name}. ¡Me gusta tu build!',
    ],
    welcome_back: ['¡Has vuelto! Partida cargada desde el último punto de guardado.', '¿Otra run, {name}? Hoy vamos a por el speedrun.', 'Me estaba pasando una partida en la Switch, pero te esperaba.', 'Continue? ▶ SÍ  NO'],
    idle: [
      'Mejor me quedo jugando a la Switch.',
      'Este sitio tiene más niebla que un Silent Hill de PlayStation 1.',
      '¿Alguien ha visto un punto de guardado por aquí?',
      'Si me quedo sin batería, nos morimos todos.',
      'Esto es un nivel secreto, lo sé. Huele a nivel secreto.',
    ],
    game_start: ['¡Player 1 ready! Que empiece la partida.', '¡Vamos! Y nada de mirar la guía.', 'Nueva run. Objetivo: no morir. Objetivo secundario: tampoco.'],
    thinking: ['Cargando… Cargando… ¿Será la pantalla de carga más larga de la historia?', 'El jefe está decidiendo su siguiente ataque…', 'Calculando daño crítico…'],
    correct_low: ['Bien, aunque es un poco loot común.', 'Funciona. Es como el arma inicial: no brilla, pero sirve.', 'Respuesta de nivel 1. ¡Pero cuenta!'],
    correct_mid: ['¡Bien jugado! +XP', 'Eso es un combo decente, {name}.', '¡Esa entra! Sube la barra de experiencia.'],
    correct_high: ['¡Eso merece un logro de Nintendo!', '¡Loot legendario! Brilla en naranja y todo.', '¡Crítico! ¡Crítico! ¡CRÍTICO!'],
    perfect: ['¡¡PERFECT!! ¡Combo máximo!', 'Ni en el último jefe de Dark Souls vi una jugada así.', '¡Eso es un speedrun récord mundial, {name}!'],
    weird: ['Eso es un glitch… pero un glitch precioso.', '¿Has encontrado un exploit? Porque funciona.', '¡Qué partida más turbia! Me encanta.'],
    invalid: ['Uy… eso ha sido un game over pequeñito.', 'Nop. Eso no estaba en el mapa.', 'Error de input. ¿Se te ha ido el mando?', 'Te han parado el combo. ¡A por la siguiente!'],
    offensive: ['Eh, eh, que esto no es el chat de un online a las 3 de la mañana.', 'Reportado. Juego limpio, porfa.'],
    timeout: ['¡Se te ha acabado el tiempo! Ni con la Switch en modo turbo.', 'Time over. ¡Ese reloj es más chungo que cualquier jefe!', 'Nooo, ¡te has quedado AFK!'],
    time_low: ['¡Que se acaba, que se acaba!', '¡Pulsa algo! ¡Lo que sea!', '¡Barra de tiempo en rojo!'],
    life_lost: ['¡Pierdes una vida! Aún quedan corazones.', 'Ouch. Eso ha quitado un corazón entero.', 'Menos una vida. Ojalá hubiera un champiñón por aquí.'],
    game_end_good: ['¡GG, {name}! Partidaza.', '¡Créditos finales! Y ni siquiera he tenido que mirar la guía.', 'Esto hay que compartirlo. Captura de pantalla YA.'],
    game_end_bad: ['GG igualmente. Mañana hay revancha.', 'Bueno… las primeras partidas de Dark Souls también fueron así.', 'Mejor me quedo jugando a la Switch un ratito.'],
    achievement: ['¡Ding! Logro desbloqueado.', '¡Trofeo! Esto va directo a la vitrina.', '¡Platino a la vista!'],
    multi_win: ['¡Victoria royale! ¡Primera posición!', 'GG EZ. Es broma, os quiero.'],
    multi_lose: ['Ha sido lag. Seguro que ha sido lag.', 'Exijo revancha. Al mejor de tres.'],
    secret: ['¡Easter egg encontrado!', 'Sabía que había un nivel secreto. ¡LO SABÍA!'],
    phase_enter: ['¡Nuevo nivel desbloqueado!', 'Este escenario tiene pinta de jefe final.', 'Ojo, que aquí hay jump scare seguro.'],
  },
  sergio: {
    first_visit: [
      'Hola, {name}. Soy Sergio. He revisado los logs de esta habitación y no me gusta nada.',
      'Usuario nuevo detectado: {name}. Permisos concedidos. Que Dios nos pille confesados.',
      'Bienvenida o bienvenido. Si algo falla, reinicia. Si sigue fallando, corre.',
    ],
    welcome_back: ['Sesión restaurada. Hola de nuevo, {name}.', 'Conexión establecida. Latencia: terrorífica.', 'Has vuelto. El sistema te recordaba. Eso me preocupa.', 'Login correcto. Los fantasmas siguen en producción.'],
    idle: [
      'Este sitio tiene un memory leak de almas.',
      'Ese ruido es el ventilador. Creo. Ojalá.',
      'Alguien ha desplegado la casa encantada en viernes por la tarde.',
      'Error 404: salida no encontrada.',
      'He mirado el código fuente de esta habitación. Está en latín.',
    ],
    game_start: ['Ejecutando partida.exe…', 'Proceso iniciado. No cierres la ventana.', 'Compilando terror… 0 warnings, 7 errores potenciales.'],
    thinking: ['Procesando respuesta…', 'Consultando la base de datos del más allá…', 'Esperando respuesta del servidor… del inframundo.'],
    correct_low: ['Respuesta procesada correctamente. Previsible, pero válida.', 'Eso está en la caché de todo el mundo.', 'Correcto. Complejidad O(1).'],
    correct_mid: ['Bien. Respuesta optimizada.', 'Test superado. Sigue así.', 'Commit aceptado sin conflictos.'],
    correct_high: ['Eso no estaba en ningún dataset. Impresionante.', 'Algoritmo brillante, {name}.', 'Rendimiento por encima del benchmark.'],
    perfect: ['100/100. Ni en mis mejores pull requests.', 'Eso ha roto la métrica. Voy a tener que ampliar el rango.', 'Deploy perfecto a producción. Sin rollback.'],
    weird: ['Eso tiene pinta de malware… pero compila.', 'Comportamiento inesperado. Lo dejo, que funciona.', 'Es un bug. No, es una feature. Una feature rarísima.'],
    invalid: ['Error 404: sentido común no encontrado.', 'Excepción no controlada en tu respuesta.', 'Segmentation fault. Prueba otra cosa.', 'Respuesta rechazada por el validador.'],
    offensive: ['Contenido bloqueado por el firewall.', 'Eso viola los términos y condiciones. Y la decencia.'],
    timeout: ['Timeout. La petición ha caducado.', 'Error 408: el usuario no respondió a tiempo.', 'Se acabó el tiempo de espera. Conexión cerrada.'],
    time_low: ['¡Quedan pocos ciclos de reloj!', '¡Envía ya, que hace timeout!', '¡Cuenta atrás crítica!'],
    life_lost: ['Una vida menos. Quedan pocos procesos vivos.', 'Pérdida de datos. Restaurando desde backup… no hay backup.', 'Kernel panic leve. Seguimos.'],
    game_end_good: ['Ejecución finalizada con éxito. Exit code 0.', 'He revisado los logs y esta vez me gusta todo.', 'Rendimiento excelente. Lo subo al repositorio.'],
    game_end_bad: ['Exit code 1. Revisa los logs y vuelve mañana.', 'Ha fallado la build. Pasa en las mejores familias.', 'Reinicia y prueba otra vez. Es lo que siempre funciona.'],
    achievement: ['Nuevo logro escrito en el registro.', 'Achievement.unlock() → true.', 'Esto queda en el historial. Inmutable.'],
    multi_win: ['Primer puesto en el ranking. Sin trampas: lo valida el servidor.', 'Victoria verificada criptográficamente. Más o menos.'],
    multi_lose: ['Perdido por diferencia de latencia. Lo sé.', 'Necesito más RAM. Y una revancha.'],
    secret: ['Has encontrado una ruta no documentada.', 'Eso no estaba en la API pública…'],
    phase_enter: ['Cargando nuevo entorno…', 'Cambio de contexto. No me gusta este entorno.', 'Escaneando la sala… varias anomalías.'],
  },
  nybu: {
    first_visit: [
      '¡Hola, {name}! Yo soy Nybu. Me han dicho que es una habitación normal… ¿verdad que sí? 🥺',
      'Qué bien que vengas. ¿Me das la mano? Es por si acaso.',
      'Hola… ¿tú también has venido por la merienda? Me dijeron que había merienda.',
    ],
    welcome_back: ['¡Has vuelto! Te había guardado sitio en el sofá.', '¡Bien! Contigo da menos miedo, {name}.', 'Hoy he traído una linterna rosa. Por si acaso.', '¿Hoy también vamos a pasar miedo? Vale… 🥺'],
    idle: [
      '¿Pero por qué tenemos que entrar ahí?',
      'Yo pensaba que era una habitación normal…',
      '¿Y si mejor nos vamos a casa?',
      'Esa muñeca me ha guiñado un ojo. Seguro que es simpática.',
      '¿Los fantasmas comen galletas? Por si les ofrezco.',
    ],
    game_start: ['Vale, vale, vale… ¡vamos! Pero no apaguéis la luz.', 'Me pongo detrás de ti, ¿vale?', '¡Qué emoción! Y qué miedo. Las dos cosas.'],
    thinking: ['¿Lo has acertado? ¡Ojalá ojalá ojalá!', 'Estoy cruzando los dedos de las manos y de los pies.', 'Shh… están pensando.'],
    correct_low: ['¡Bien! ¡Lo has acertado! Creo.', '¡Yo también había pensado eso!', '¡Bieeen! Puntitos.'],
    correct_mid: ['¡Qué lista o qué listo eres, {name}!', '¡Eso estaba muy bien! 🥺', '¡Sí! Ahora da un poquito menos de miedo.'],
    correct_high: ['¡Halaaa! ¿Cómo se te ha ocurrido eso?', '¡Eso es súper original! Lo voy a apuntar.', '¡Te quiero dar un abrazo!'],
    perfect: ['¡¡CIEN!! ¡Creo que he llorado un poquito!', '¡Eres la persona más valiente del mundo!', '¡Lo has hecho! ¡Lo has hecho de verdad!'],
    weird: ['No lo he entendido pero me ha gustado mucho.', '¿Eso se puede hacer? ¡Qué cosa más rara y bonita!', 'Me da un poco de miedo lo que pasa en tu cabeza. 🥺'],
    invalid: ['Oh, no… pero casi, ¿eh?', '¡No pasa nada! La siguiente seguro que sí.', 'Yo también me equivoco mucho. Hoy ya tres veces.', '¿Seguro que eso era? No, ¿verdad? 🥺'],
    offensive: ['¡Eso no se dice! Ni siquiera aquí dentro.', 'Hala… eso ha sido feo. Pide perdón a la habitación.'],
    timeout: ['¡Se acabó el tiempo! ¡Yo también me quedo en blanco cuando tengo miedo!', 'Ay… se ha ido el reloj sin esperarnos.', '¿Ya está? ¡Pero si no me había dado tiempo ni a gritar!'],
    time_low: ['¡Corre, corre, que viene!', '¡Ay, ay, ay, que se acaba!', '¡Rápido! ¡No quiero quedarme aquí!'],
    life_lost: ['¡Nooo! ¿Estás bien? ¿Te duele?', 'Hemos perdido una vida… ¿se puede recuperar con tiritas?', 'Tranqui, aún nos quedan más. Creo.'],
    game_end_good: ['¡Hemos salido vivos! ¡Vamos a por un chocolate!', '¡Eres mi persona favorita de la habitación!', '¡Lo hemos conseguido! ¿Podemos irnos ya a casa?'],
    game_end_bad: ['No pasa nada. Mañana te traigo galletas para la suerte.', 'Lo importante es que estamos todos vivos. ¿Verdad que sí? 🥺', '¿Y si mejor nos vamos a casa y lo intentamos mañana?'],
    achievement: ['¡Un premio! ¡Qué ilusión!', '¡Te han dado una medalla! ¿Me la dejas ver?', '¡Logro! Lo voy a contar en casa.'],
    multi_win: ['¡Has ganado! ¡Te hago una corona de papel!', '¡Primer puesto! ¿Podemos celebrarlo con helado?'],
    multi_lose: ['No has ganado, pero eres la persona más simpática de la sala.', 'La próxima vez, seguro. Te lo prometo con el meñique.'],
    secret: ['¿Eso era un secreto? ¡No se lo diré a nadie!', 'Ay, creo que hemos abierto algo que no debíamos…'],
    phase_enter: ['¿Otra habitación más? ¿Cuántas tiene esta casa?', 'Esta me gusta menos que la anterior…', '¿Por qué hay tanta niebla? ¿Han cocinado?'],
  },
  eric: {
    first_visit: [
      'Hola, {name}. Soy Eric. Un momento, que tengo que preparar un biberón y enseguida estoy.',
      'Bienvenida o bienvenido. Llevo dos años sin dormir: una habitación encantada me parece un spa.',
      'Encantado, {name}. Si oyes llorar a alguien, tranquilidad: probablemente sea mi hijo.',
    ],
    welcome_back: ['Otra vez aquí. A mi edad esto cuenta como salir de fiesta.', 'Hola de nuevo. He dejado al peque dormido: tengo veinte minutos.', '¿Ya has vuelto? Yo no me he ido: me he quedado dormido en la silla.', 'Ponte cómodo, {name}. Yo me pongo las gafas de cerca.'],
    idle: [
      'Esto me recuerda a cuando no dormía ni tres horas seguidas.',
      'A mi edad ya no estoy para estos sustos.',
      'He sobrevivido a cosas peores, como una noche con fiebre y dientes saliendo.',
      '¿Eso es un fantasma o una mancha de papilla?',
      'Cuando yo era joven las películas de miedo venían en VHS y daban más miedo.',
    ],
    game_start: ['Vamos allá. Biberón cargado, gorra puesta.', 'Venga, que a las once me toca toma.', 'Al lío. Como diría mi padre: con cuidado y sin correr. Bueno, corriendo un poco.'],
    thinking: ['Esto tarda más que un niño en dormirse.', 'Paciencia. La he entrenado con un recién nacido.', 'Esperando… como en la cola del pediatra.'],
    correct_low: ['Correcta. De las de toda la vida.', 'Esa la decía yo en 1994.', 'Bien. Clásica, como la gorra.'],
    correct_mid: ['Muy bien. Eso es experiencia.', 'Buena respuesta. Se la contaré al peque cuando sea mayor.', 'Bien hecho, {name}. Así se hace.'],
    correct_high: ['¡Hombre! Eso no lo había oído ni en mis tiempos.', 'Esa es de las buenas. De las que se cuentan en las cenas.', '¡Qué nivel! Me has despertado del todo.'],
    perfect: ['Cien puntos. Me he emocionado más que en la primera palabra de mi hijo. Casi.', 'Esto lo enmarco al lado de la ecografía.', '¡Perfecto! Esto merece salir a celebrarlo… a las nueve en casa, eso sí.'],
    weird: ['Eso es más raro que un bebé que duerme del tirón.', 'No sé qué has dicho, pero me ha hecho gracia.', 'Muy moderno. Demasiado moderno para mí.'],
    invalid: ['Huy. No, no. Eso no.', 'Eso tiene menos sentido que las instrucciones de un carrito plegable.', 'Fallo. Pero tranquilidad, que de todo se aprende.', 'Ni el peque lo habría dicho, y tiene dos años.'],
    offensive: ['Esa boca. Que hay niños delante.', 'Eh, eh, más respeto, que yo cambio pañales y sé lo que es la porquería.'],
    timeout: ['Se te ha ido el tiempo. Como a mí la juventud.', 'Nada, se acabó. Ni el chupete te salva.', 'Tiempo. Me pasa igual cuando intento ducharme.'],
    time_low: ['¡Venga, que se acaba!', '¡Rápido, que se despierta!', '¡Cinco segundos! ¡Como cuando suena el llanto!'],
    life_lost: ['Una vida menos. Lo sé: yo perdí la mía cuando nació el niño.', 'Ay. Bueno, aún quedan.', 'Tranquilidad. He sobrevivido a una noche sin dormir: esto también.'],
    game_end_good: ['Gran partida. Me voy a preparar un biberón para celebrarlo.', 'Muy bien, {name}. Tengo que contárselo a alguien que esté despierto.', 'Así me gusta. Experiencia y sangre fría.'],
    game_end_bad: ['No pasa nada. Mañana será otro día. Probablemente sin dormir, pero otro día.', 'He visto noches peores. Muchas peores.', 'A descansar. Si puedes. Yo no puedo.'],
    achievement: ['¡Logro! Lo pego en la nevera con un imán.', 'Esto en mis tiempos era un diploma.', 'Muy bien. Más contento que con una noche de ocho horas.'],
    multi_win: ['Ganador. La experiencia es un grado.', 'Los jóvenes ahí abajo y el abuelo arriba.'],
    multi_lose: ['Me ha ganado la juventud. Otra vez.', 'He perdido, pero estaba pensando en la toma de las cuatro.'],
    secret: ['Esto ya lo había visto yo en un VHS pirata.', 'Un secreto… como dónde escondo las galletas.'],
    phase_enter: ['Otra habitación. Mientras no haya juguetes en el suelo para pisar…', 'Huele a humedad. Como el trastero de mi suegra.', 'Esto ya no me gusta tanto.'],
  },
};

const EXPRESSION_FOR: Record<DialogueEvent, Expression> = {
  first_visit: 'feliz',
  welcome_back: 'feliz',
  idle: 'normal',
  game_start: 'normal',
  thinking: 'pensativo',
  correct_low: 'normal',
  correct_mid: 'feliz',
  correct_high: 'sorprendido',
  perfect: 'celebrando',
  weird: 'sorprendido',
  invalid: 'triste',
  offensive: 'asustado',
  timeout: 'asustado',
  time_low: 'asustado',
  life_lost: 'triste',
  game_end_good: 'celebrando',
  game_end_bad: 'triste',
  achievement: 'celebrando',
  multi_win: 'celebrando',
  multi_lose: 'triste',
  secret: 'sorprendido',
  phase_enter: 'pensativo',
};

const recent = new Map<CharacterId, string[]>();

export interface Line {
  character: CharacterId;
  text: string;
  expression: Expression;
  event: DialogueEvent;
}

export function say(character: CharacterId, event: DialogueEvent, vars: Record<string, string | number> = {}): Line {
  const pool = LINES[character][event] ?? LINES[character].idle ?? ['…'];
  const used = recent.get(character) ?? [];
  const fresh = pool.filter((l) => !used.includes(l));
  const text = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))]!;
  used.push(text);
  if (used.length > 8) used.shift();
  recent.set(character, used);
  const filled = text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? (k === 'name' ? 'tú' : '')));
  return { character, text: filled, expression: EXPRESSION_FOR[event], event };
}

export function eventForPoints(points: number, isValid: boolean, flags: string[], timedOut?: boolean): DialogueEvent {
  if (timedOut) return 'timeout';
  if (!isValid) return flags.includes('ofensiva') || flags.includes('manipulacion') ? 'offensive' : 'invalid';
  if (points >= 100) return 'perfect';
  if (flags.includes('rara') && points >= 30) return 'weird';
  if (points >= 60) return 'correct_high';
  if (points >= 30) return 'correct_mid';
  return 'correct_low';
}

/** Reacción secundaria de otro miembro del grupo ante momentos especiales. */
export function chorus(main: CharacterId, event: DialogueEvent): Line | null {
  if (!['perfect', 'correct_high', 'weird', 'timeout', 'game_end_good', 'secret', 'offensive'].includes(event)) return null;
  if (event !== 'perfect' && Math.random() < 0.55) return null;
  const others = (Object.keys(CHARACTERS) as CharacterId[]).filter((c) => c !== main);
  const who = others[Math.floor(Math.random() * others.length)]!;
  const l = say(who, event);
  // Línea corta para el «coro»
  const short = l.text.split(/(?<=[.!?…])\s/)[0] ?? l.text;
  return { ...l, text: short };
}
