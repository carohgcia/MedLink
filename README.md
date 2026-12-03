# MedLink

Prototipo académico que unifica expedientes médicos de hospitales con estructuras de datos distintas, usando inteligencia artificial y estructuras de datos. **Todos los datos son ficticios.**

## Qué hace

1. Simula tres hospitales (A, B y C) con formatos de expediente diferentes.
2. Normaliza cada expediente a un esquema universal usando IA (Gemini), validando la respuesta antes de guardarla.
3. Detecta posibles coincidencias entre pacientes con un puntaje de confianza. Nunca se identifica a una persona solo por el nombre.
4. Requiere confirmación humana antes de unir expedientes.
5. Muestra un historial médico unificado, cronológico y con la procedencia de cada dato.
6. Incluye un asistente de IA que responde solo con la información del expediente y no diagnostica ni receta.

## Tecnologías

Node.js, Express, SQLite (módulo node:sqlite), HTML/CSS/JavaScript, API de Gemini.

## Estructuras de datos

| Estructura | Uso | Complejidad |
|---|---|---|
| Map | Pacientes, hospitales, expedientes y coincidencias por ID; índice por fecha de nacimiento | O(1) promedio |
| Array | Expedientes, alergias, línea de tiempo, ventana de consultas | O(1) agregar, O(n) recorrer |
| Set | Hospitales registrados, expedientes importados, pares ya comparados | O(1) |
| Levenshtein | Similitud entre nombres | O(m*n) |

## Requisitos

- Node.js 22.5 o superior (usa node:sqlite)
- Una API key de Gemini (https://aistudio.google.com/apikey)

## Instalación

    git clone https://github.com/carohgcia/MedLink.git
    cd MedLink
    npm install
    cp .env.example .env

Edita .env y coloca tu API key en AI_API_KEY.

## Ejecución

    npm run preload   # normaliza los 9 expedientes de ejemplo y los guarda en caché
    npm run dev       # inicia el servidor

Abre http://localhost:3000

Para reiniciar los datos (conserva la caché de la IA): detén el servidor y ejecuta npm run reset.

## Escenario de demostración

1. Abre MedLink y entra a Hospitales.
2. Abre el Hospital A e importa A-001; después abre el Hospital B e importa B-001.
3. En Integración, compara el original con el resultado normalizado.
4. Revisa la coincidencia detectada (puntaje y razones) y confirma.
5. Importa C-001 y A-003 (homónimo): no se fusiona.
6. Abre el perfil del paciente en Pacientes.
7. En Asistente IA, haz preguntas sobre su historial.

## Estructura del proyecto

    server.js              Servidor Express
    src/routes/            Rutas de la API
    src/services/          Lógica: normalización, coincidencias, integración, asistente
    src/data-structures/   Map, Set y arreglos
    src/db/                Persistencia SQLite y caché de la IA
    src/data/              Hospitales ficticios (JSON)
    public/                Interfaz web
    scripts/               preload y reset
    tests/                 Pruebas del algoritmo de coincidencias

## Pruebas

    node tests/matcher.test.js

## Limitaciones

- La IA puede fallar o tener cuota limitada; por eso hay caché, reintentos y validación.
- El asistente reduce el riesgo con instrucciones estrictas, pero ningún prompt garantiza obediencia total.
- Es un prototipo: no sustituye ningún sistema clínico real.
