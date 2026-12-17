#!/bin/bash
# Záložný strážca LeadPilotu – beží v GitHub Actions každých ~15 minút (.github/workflows/strazca.yml).
# 1) Zapíše „žijem“ (github) a zistí, kedy sa naposledy ozval hlavný strážca na serveri Jarvis.
# 2) Keď Jarvis mlčí viac ako 20 minút, skontroluje appky sám a beh skončí chybou →
#    GitHub pošle e-mail „Run failed: LeadPilot záložný strážca“ (kým sa Jarvis neozve, pri každom behu).
# Keď Jarvis žije, výpadky appiek hlási on (raz, s „obnovené“), tu sa nič neposiela.
KEY=sb_publishable_oocCH072f57H76x0hSc64w_GZfKKfvB
API=https://cxgjwxajmnbvmojefxqz.supabase.co/rest/v1/rpc
ping() { curl -sf -m 20 -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"p_name":"github"}' "$API/lp_heartbeat"; }
hb=$(ping) || { sleep 60; hb=$(ping); } || { echo "::error::Databáza LeadPilotu neodpovedá (2× za sebou)."; exit 1; }
age=$(printf '%s' "$hb" | grep -o '"jarvis": *[0-9]*' | grep -o '[0-9]*$')
echo "Jarvis sa ozval pred ${age:-?} s"
if [ -n "$age" ] && [ "$age" -le 1200 ]; then echo "OK – Jarvis stráži."; exit 0; fi

fail=0
if [ -n "$age" ]; then kedy="už $((age / 60)) minút"; else kedy="ani raz"; fi
msg="Hlavný strážca (server Jarvis) sa neozval $kedy. Skontroluj server v Termiuse (cron, /root/strazca.sh)."
echo "::error::$msg"
chk() { if "${@:2}" >/dev/null 2>&1; then echo "OK  $1"; else echo "::error::NEFUNGUJE: $1"; fi; }
rpc() { local o; o=$(curl -sf -m 20 -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -d "$2" "$API/$1") && [ -n "$o" ] && [ "$o" != "null" ]; }
chk "Appky (web)" curl -sf -m 20 -o /dev/null https://zgaby010.github.io/Leadpilot-app/version.json
chk "Rezervácie barbershopu" rpc lp_public_info '{"p_business":3}'
chk "Rezervácie detailingu" rpc lp_public_info '{"p_business":4}'
exit 1
