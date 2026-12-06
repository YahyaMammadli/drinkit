/**
 * Зимняя тема включается отдельно для сайта и для админки.
 * Последние известные значения лежат в localStorage — чтобы скрипт в <head> включил тему до первой отрисовки.
 */
export const SEASON_KEY = "drinkit-season";
export const SEASON_ADMIN_KEY = "drinkit-season-admin";

/** /ru/admin, /en/admin/menu … */
export const ADMIN_PATH = /^\/[a-z]{2}\/admin(\/|$)/;
export const isAdminPath = (pathname: string) => ADMIN_PATH.test(pathname);

/** Выполняется в <head>: data-season="winter" на <html>, если тема этого раздела была включена при прошлом заходе. */
export const SEASON_INIT_SCRIPT = `(function(){try{var k=${ADMIN_PATH}.test(location.pathname)?"${SEASON_ADMIN_KEY}":"${SEASON_KEY}";if(localStorage.getItem(k)==="winter")document.documentElement.dataset.season="winter"}catch(e){}})()`;

function readKey(key: string): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(key) === "winter";
  } catch {
    return false;
  }
}

/** Сохранённые значения обоих переключателей. */
export function readSeasons(): { site: boolean; admin: boolean } {
  return { site: readKey(SEASON_KEY), admin: readKey(SEASON_ADMIN_KEY) };
}

export function rememberSeasons(modes: { site: boolean; admin: boolean }) {
  try {
    for (const [key, on] of [[SEASON_KEY, modes.site], [SEASON_ADMIN_KEY, modes.admin]] as const) {
      if (on) localStorage.setItem(key, "winter");
      else localStorage.removeItem(key);
    }
  } catch {}
}

export function readSeason(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.season === "winter";
}

/** Включает или выключает зимнее оформление на странице. */
export function applySeason(winter: boolean) {
  if (winter) document.documentElement.dataset.season = "winter";
  else delete document.documentElement.dataset.season;
}
