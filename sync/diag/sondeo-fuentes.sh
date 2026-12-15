#!/usr/bin/env bash
# Sondeo de solo lectura: estado, tamaño y tiempo de endpoints públicos de fuentes de notas, desde un runner de Actions.
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
sonda() {
  local u="$1"
  local r; r=$(curl -s -L --max-time 20 -A "$UA" -H "Accept-Language: es-ES,es;q=0.9" -D /tmp/h.txt -o /tmp/b.txt -w "%{http_code} %{size_download}B %{time_total}s" "$u")
  echo "== $u"; echo "   $r | $(grep -i '^content-type' /tmp/h.txt | tail -1 | tr -d '\r')"
  grep -iE '^(cache-control|age|last-modified|server|cf-ray|x-cache)' /tmp/h.txt | tr -d '\r' | sed 's/^/   h: /' | head -4
  head -c "${2:-250}" /tmp/b.txt | tr '\n' ' ' | sed 's/^/   b: /'; echo
}
while read -r u n; do [ -n "$u" ] && sonda "$u" "$n"; done <<'LIST'
https://api.sofascore.com/api/v1/unique-tournament/8/seasons 300
https://api.sofascore.com/api/v1/sport/football/events/live 200
https://www.sofascore.com/api/v1/unique-tournament/8/seasons 200
https://www.sofascore.com/football/tournament/spain/laliga/8 150
https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard 300
https://www.fotmob.com/api/leagues?id=87 200
https://www.fotmob.com/api/data/audio-matches 100
https://www.marca.com/rss/futbol/primera-division.xml 300
https://e00-marca.uecdn.es/rss/futbol/primera-division.xml 300
https://as.com/rss/tags/ultimas_noticias.xml 300
https://as.com/rss/futbol/primera.xml 300
https://www.mundodeportivo.com/rss/futbol/laliga.xml 300
https://www.mundodeportivo.com/feed 200
https://www.marca.com/futbol/primera-division/calendario.html 150
https://as.com/resultados/futbol/primera/calendario/ 150
https://www.mundodeportivo.com/futbol/laliga 150
https://cf.biwenger.com/api/v2/competitions/la-liga/data?lang=es 200
https://www.besoccer.com/competition/scores/primera 150
https://www.whoscored.com/Regions/206/Tournaments/4/Spain-LaLiga 150
https://www.flashscore.es/futbol/espana/laliga/ 150
https://v3.football.api-sports.io/status 200
https://www.futbolfantasy.com/laliga/calendario 150
LIST
