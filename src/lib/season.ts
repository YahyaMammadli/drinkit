/** Последнее известное состояние зимней темы — чтобы скрипт в <head> включил её до первой отрисовки. */
export const SEASON_KEY = "drinkit-season";

/** Выполняется в <head>: data-season="winter" на <html>, если тема была включена при прошлом заходе. */
export const SEASON_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${SEASON_KEY}")==="winter")document.documentElement.dataset.season="winter"}catch(e){}})()`;

export function readSeason(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.season === "winter";
}

export function applySeason(winter: boolean) {
  if (winter) document.documentElement.dataset.season = "winter";
  else delete document.documentElement.dataset.season;
  try {
    if (winter) localStorage.setItem(SEASON_KEY, "winter");
    else localStorage.removeItem(SEASON_KEY);
  } catch {}
}
