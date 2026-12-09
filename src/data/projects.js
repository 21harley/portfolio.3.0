// Textos en src/locales/*.json -> projects.<key>
export const FILTERS = ['Frontend', 'Backend', 'Full-stack', 'Desktop', 'Mobile', 'All-items'];

const WEB = ['fa-brands fa-html5', 'fa-brands fa-css3-alt', 'fa-brands fa-react', 'fa-brands fa-js', 'fa-brands fa-git-alt'];
const EXPO = ['fa-brands fa-react', 'fa-brands fa-js', 'fa-brands fa-android', 'fa-brands fa-git-alt'];

// filter: null -> solo aparece en "Todos"
// readme: false -> el repo no tiene README; sin page, la card enlaza directo al repo
export const PROJECTS = [
  { key: 'jhFastYT', filter: 'Desktop', icons: ['fa-brands fa-python', 'fa-brands fa-windows', 'fa-brands fa-youtube', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/JhFastYT' },
  { key: 'taskManager', filter: 'Mobile', icons: EXPO, repo: 'https://github.com/21harley/taskManagerApp' },
  { key: 'mateApp', filter: 'Mobile', icons: EXPO, repo: 'https://github.com/21harley/mateApp', page: 'https://21harley.github.io/mateApp' },
  { key: 'skillTesis', filter: null, icons: ['fa-brands fa-markdown', 'fa-solid fa-robot', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/skill_tesis_unet' },
  { key: 'semireys', readme: false, filter: 'Full-stack', icons: ['fa-brands fa-angular', 'fa-brands fa-php', 'fa-brands fa-laravel', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/semireys' },
  { key: 'mrDo', filter: 'Desktop', icons: ['fa-sharp fa-solid fa-c', 'fa-solid fa-gamepad', 'fa-brands fa-html5', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/Mr_Do_Raylib_WebAssembly', page: 'https://mr-do-raylib-web-assembly.vercel.app' },
  { key: 'storeManager', filter: 'Frontend', icons: WEB, repo: 'https://github.com/21harley/StoreManager-FakeStoreAPI', page: 'https://store-manager-fake-store-api.vercel.app' },
  { key: 'personalPage', filter: 'Frontend', icons: WEB, repo: 'https://github.com/21harley/PruebaTecnicaPaginaPersonal', page: 'https://prueba-tecnica-pagina-personal.vercel.app' },
  { key: 'todoLaravelVue', readme: false, filter: 'Full-stack', icons: ['fa-brands fa-html5', 'fa-brands fa-php', 'fa-brands fa-laravel', 'fa-brands fa-vuejs', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/ToDo-Laravel-Vue' },
  { key: 'census', filter: 'Backend', icons: ['fa-brands fa-html5', 'fa-brands fa-php', 'fa-brands fa-laravel', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/proyecto_censo_laravel' },
  { key: 'postgresJava', readme: false, filter: 'Desktop', icons: ['fa-brands fa-java', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/taller_postgresql_java' },
  { key: 'crudAndroid', readme: false, filter: 'Mobile', icons: ['fa-brands fa-android', 'fa-brands fa-java', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/CRUDFragmentAndroid' },
  { key: 'sanCristobal', readme: false, filter: 'Backend', icons: ['fa-brands fa-html5', 'fa-brands fa-css3-alt', 'fa-brands fa-js', 'fa-brands fa-php', 'fa-solid fa-database', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/Sistema_ruta_SanCristobal' },
  { key: 'sokoban', readme: false, filter: 'Desktop', icons: ['fa-sharp fa-solid fa-c', 'fa-brands fa-git-alt'], repo: 'https://github.com/21harley/Sokoban_en_c' },
];

// "https://github.com/owner/name" -> "owner/name"
export const repoPath = (url) => new URL(url).pathname.slice(1);

// Nombre que muestra cada mini carta de tecnología al pasar el ratón.
export const TECH_NAMES = {
  'fa-brands fa-android': 'Android',
  'fa-brands fa-angular': 'Angular',
  'fa-brands fa-css3-alt': 'CSS3',
  'fa-brands fa-git-alt': 'Git',
  'fa-brands fa-html5': 'HTML5',
  'fa-brands fa-java': 'Java',
  'fa-brands fa-js': 'JavaScript',
  'fa-brands fa-laravel': 'Laravel',
  'fa-brands fa-markdown': 'Markdown',
  'fa-brands fa-php': 'PHP',
  'fa-brands fa-python': 'Python',
  'fa-brands fa-react': 'React',
  'fa-brands fa-vuejs': 'Vue.js',
  'fa-brands fa-windows': 'Windows',
  'fa-brands fa-youtube': 'YouTube',
  'fa-sharp fa-solid fa-c': 'C',
  'fa-solid fa-database': 'SQL',
  'fa-solid fa-gamepad': 'Raylib',
  'fa-solid fa-robot': 'Agent Skill',
};
