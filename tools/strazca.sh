#!/bin/bash
# Strážca LeadPilotu – beží na serveri Jarvis každých 5 minút (cron).
# Skúsi otvoriť appky a rezervácie. Keď niečo 2× po sebe zlyhá, pošle e-mail na artur@azgard.sk;
# keď sa to opraví, pošle „obnovené“. Heslo schránky je len na serveri v /root/.lp-strazca (chmod 600):
#   MAIL_PASS='...'
. /root/.lp-strazca
MAIL=artur@azgard.sk
send() { # predmet, text
  printf 'From: Strážca LeadPilot <%s>\r\nTo: %s\r\nSubject: =?UTF-8?B?%s?=\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s\r\n\r\nČas: %s\r\n' \
    "$MAIL" "$MAIL" "$(printf '%s' "$1" | base64 -w0)" "$2" "$(TZ=Europe/Prague date '+%d.%m.%Y %H:%M')" |
  curl -s -m 30 --ssl-reqd --url smtps://smtp.hostcreators.sk:465 --user "$MAIL:$MAIL_PASS" --mail-from "$MAIL" --mail-rcpt "$MAIL" --upload-file - >/dev/null
}
STATE=/var/tmp/lp-strazca
KEY=sb_publishable_oocCH072f57H76x0hSc64w_GZfKKfvB
API=https://cxgjwxajmnbvmojefxqz.supabase.co/rest/v1/rpc
mkdir -p "$STATE"
if [ "$1" = test ]; then send "Strážca LeadPilot beží" "Skúšobná správa – strážca je nastavený a kontroluje appky každých 5 minút."; exit; fi

check() { # názov, príkaz
  local name="$1"; shift
  local f="$STATE/$(echo "$name" | tr -c 'a-zA-Z0-9' '_')"
  if "$@" >/dev/null 2>&1; then
    if [ -f "$f" ] && [ "$(cat "$f")" -ge 2 ]; then
      send "✅ LeadPilot znova funguje" "$name je opäť v poriadku."
    fi
    rm -f "$f"
  else
    local n=$(( $(cat "$f" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$f"
    if [ "$n" -eq 2 ]; then
      send "🚨 LeadPilot má výpadok" "Nefunguje: $name (zlyhalo 2× po sebe, kontrola každých 5 minút)."
    fi
  fi
}
rpc() { # funkcia, json – musí vrátiť 200 a nie prázdnu odpoveď
  local out; out=$(curl -sf -m 20 -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -d "$2" "$API/$1") || return 1
  [ -n "$out" ] && [ "$out" != "null" ]
}
check "Appky (web)" curl -sf -m 20 -o /dev/null https://zgaby010.github.io/Leadpilot-app/version.json
check "Rezervácie barbershopu" rpc lp_public_info '{"p_business":3}'
check "Rezervácie detailingu" rpc lp_public_info '{"p_business":4}'
# reštaurácie – aktívne až po spustení naostro (inak sa preskočí)
if [ -f "$STATE/restauracie_on" ]; then
  check "Rezervácie reštaurácie" rpc lp_rest_public_info '{"p_business":'"$(cat "$STATE/restauracie_on")"'}'
fi

# „žijem“ do databázy + kontrola záložného strážcu na GitHube (ten zas stráži Jarvis – keď Jarvis
# zmĺkne na viac ako 20 minút, GitHub pošle e-mail). GitHub sa ozýva každých ~15 min, občas so zdržaním.
hb=$(curl -sf -m 20 -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"p_name":"jarvis"}' "$API/lp_heartbeat")
if [ -n "$hb" ]; then
  gh_age=$(printf '%s' "$hb" | grep -o '"github": *[0-9]*' | grep -o '[0-9]*$')
  check "Záložný strážca na GitHube (neozval sa viac ako 90 minút)" test "${gh_age:-999999}" -lt 5400
fi

# test: bash strazca.sh test  → pošle skúšobný e-mail
