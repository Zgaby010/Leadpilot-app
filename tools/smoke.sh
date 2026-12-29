#!/bin/bash
# Automatické testy LeadPilotu – hlavné toky. Spúšťa GitHub Actions (pri každom pushi a každé ráno).
# Zapisujú len do TESTOVACEJ databázy; ostrú len čítajú. Ak niečo zlyhá, GitHub pošle e-mail.
set -u
TEST_URL=https://dwthyhgwpcqrsyrshini.supabase.co
TEST_KEY=sb_publishable_t9AN0UpH2InYXzwVEu0jmw_9C14DZm4
PROD_URL=https://cxgjwxajmnbvmojefxqz.supabase.co
PROD_KEY=sb_publishable_oocCH072f57H76x0hSc64w_GZfKKfvB
SITE=https://zgaby010.github.io/Leadpilot-app
FAIL=0; N=0
ok()  { N=$((N+1)); echo "✅ $1"; }
bad() { N=$((N+1)); FAIL=$((FAIL+1)); echo "❌ $1"; echo "   $2" | head -c 400; echo; }
rpc() { # url key funkcia json
  curl -sS -m 25 -X POST "$1/rest/v1/rpc/$3" -H "apikey: $2" -H "Content-Type: application/json" -d "$4" -w '\n%{http_code}'
}
check() { # názov, výstup rpc, jq podmienka
  local body code; code=$(printf '%s' "$2" | tail -n1); body=$(printf '%s' "$2" | sed '$d')
  if [ "$code" = 200 ] && printf '%s' "$body" | jq -e "$3" >/dev/null 2>&1; then ok "$1"; else bad "$1" "HTTP $code: $body"; fi
}
denied() { # názov, výstup rpc – musí byť odmietnuté
  local code; code=$(printf '%s' "$2" | tail -n1)
  if [ "$code" = 401 ] || [ "$code" = 403 ] || [ "$code" = 404 ]; then ok "$1"; else bad "$1" "čakal som odmietnutie, prišlo HTTP $code"; fi
}

echo "== Stránky (GitHub Pages)"
for p in index.html app.html chat.html ucet.html prihlasenie.html veduci/ web/ demo.html sukromie.html version.json update.js net.js sw.js \
         test/index.html test/stol.html test/restauracia.html test/planik.js test/prihlasenie.html test/registracia.html \
         test/bowling.html test/bowling-ucet.html test/bowling-obsluha.html test/bowling-skuska.html test/bowling-lib.js test/bowling.css; do
  c=$(curl -sS -o /dev/null -m 20 -w '%{http_code}' "$SITE/$p")
  [ "$c" = 200 ] && ok "stránka $p" || bad "stránka $p" "HTTP $c"
done

echo "== Ostrá databáza (len čítanie)"
check "ostrá: info o firme" "$(rpc $PROD_URL $PROD_KEY lp_public_info '{"p_business":3}')" '.name | length > 0'
check "ostrá: obsadenosť dňa" "$(rpc $PROD_URL $PROD_KEY lp_public_busy "{\"p_business\":3,\"p_day\":\"$(date -u -d '+1 day' +%F)\"}")" 'type == "array" or type == "object"'
denied "ostrá: admin prehľad bez prihlásenia je zakázaný" "$(rpc $PROD_URL $PROD_KEY lp_admin_overview '{}')"
denied "ostrá: ukážkové dáta sa nedajú spustiť zvonku" "$(rpc $PROD_URL $PROD_KEY lp_demo_premium_seed '{"p_business":3}')"

echo "== Testovacia databáza – barbershop"
SESS="smoke-$(date +%s)-$RANDOM-session"
PHONE="+4219$(printf '%08d' $((RANDOM*RANDOM % 100000000)))"
DAY=$(date -u -d '+75 day' +%F)
SVC=$(rpc $TEST_URL $TEST_KEY lp_public_info '{"p_business":3}' | sed '$d' | jq -r '.services[0].id // empty')
[ -n "$SVC" ] && ok "test: služby firmy" || bad "test: služby firmy" "bez služieb"
R=$(rpc $TEST_URL $TEST_KEY lp_public_book "{\"p_business\":3,\"p_session\":\"$SESS\",\"p_service\":$SVC,\"p_staff\":null,\"p_start\":\"${DAY}T09:00:00Z\",\"p_name\":\"Automatický test\",\"p_phone\":\"$PHONE\",\"p_email\":\"smoke@leadpilot.test\"}")
check "test: rezervácia cez chat" "$R" '.ok == true or .reason == "taken" or .reason == "avail"'
check "test: zlý e-mail sa odmietne" "$(rpc $TEST_URL $TEST_KEY lp_public_book "{\"p_business\":3,\"p_session\":\"$SESS-x\",\"p_service\":$SVC,\"p_staff\":null,\"p_start\":\"${DAY}T10:00:00Z\",\"p_name\":\"Test\",\"p_phone\":\"$PHONE\",\"p_email\":\"zly-email\"}")" '.ok == false and .reason == "email"'

echo "== Testovacia databáza – prihlásenie zákazníka kódom"
check "test: prihlásenie – zlý e-mail" "$(rpc $TEST_URL $TEST_KEY lp_login_request '{"p_business":3,"p_email":"zly"}')" '. == "email"'
check "test: prihlásenie – neznámy e-mail neprezradí nič" "$(rpc $TEST_URL $TEST_KEY lp_login_request "{\"p_business\":3,\"p_email\":\"smoke-$RANDOM@example.test\"}")" '. == "ok" or . == "wait"'
check "test: prihlásenie – bez kódu sa nedá prihlásiť" "$(rpc $TEST_URL $TEST_KEY lp_login_verify '{"p_business":3,"p_email":"nikto@example.test","p_code":"000000","p_session":null}')" '.ok == false'
denied "test: spájanie účtov sa nedá volať zvonku" "$(rpc $TEST_URL $TEST_KEY lp_merge_into '{"p_target":1,"p_src":2}')"

echo "== Testovacia databáza – registrácia Mini"
REG=$(curl -sS -m 25 -X POST "$TEST_URL/functions/v1/register" -H "Content-Type: application/json" -d '{"email":"zly","password":"12345678","owner":"Test","business":"Test","terms":true}')
[ "$(printf '%s' "$REG" | jq -r .reason 2>/dev/null)" = email ] && ok "test: registrácia odmietne zlý e-mail" || bad "test: registrácia odmietne zlý e-mail" "$REG"
denied "test: založenie firmy sa nedá volať zvonku" "$(rpc $TEST_URL $TEST_KEY lp_register_business '{"p_user":"00000000-0000-0000-0000-000000000000","p_email":"x@y.sk","p_owner":"x","p_business":"x","p_type":"barbershop","p_phone":"","p_plan":"free","p_ip":"x"}')"

echo "== Testovacia databáza – reštaurácia"
check "test: info o reštaurácii" "$(rpc $TEST_URL $TEST_KEY lp_rest_public_info '{"p_business":108}')" '.name | length > 0'
SL=$(rpc $TEST_URL $TEST_KEY lp_rest_slots "{\"p_business\":108,\"p_date\":\"$(date -u -d '+20 day' +%F)\",\"p_party\":2,\"p_minutes\":120}")
check "test: voľné časy s dĺžkou návštevy" "$SL" '.dur == 120 and (.slots | type == "array")'
check "test: zlá dĺžka návštevy sa odmietne" "$(rpc $TEST_URL $TEST_KEY lp_rest_slots "{\"p_business\":108,\"p_date\":\"$(date -u -d '+20 day' +%F)\",\"p_party\":2,\"p_minutes\":45}")" '.error == "duration"'
T=$(printf '%s' "$SL" | sed '$d' | jq -r '[.slots[] | select(.ok)][-1].t // empty')
if [ -n "$T" ]; then
  START=$(TZ=Europe/Prague date -d "$(date -u -d '+20 day' +%F) $T" --iso-8601=seconds)
  B='{"p_business":108,"p_start":"'"$START"'","p_party":2,"p_name":"Automatický test","p_phone":"'"$PHONE"'","p_email":null,"p_note":"smoke","p_source":"web","p_table":null,"p_minutes":120}'
  R1=$(rpc $TEST_URL $TEST_KEY lp_rest_book "$B"); check "test: rezervácia stola" "$R1" '.ok == true'
  R2=$(rpc $TEST_URL $TEST_KEY lp_rest_book "$B"); check "test: dvojité odoslanie = tá istá rezervácia" "$R2" '.ok == true and .repeat == true'
  [ "$(printf '%s' "$R1" | sed '$d' | jq -r .booking_id)" = "$(printf '%s' "$R2" | sed '$d' | jq -r .booking_id)" ] && ok "test: žiadna dvojitá rezervácia" || bad "test: žiadna dvojitá rezervácia" "rôzne ID"
else
  bad "test: rezervácia stola" "žiadny voľný čas"
fi

echo "== Testovacia databáza – bowling"
check "test: bowling – voľné termíny" "$(rpc $TEST_URL $TEST_KEY bw_public "{\"p_business\":111,\"p_day\":\"$(date -u -d '+2 day' +%F)\",\"p_hours\":1}")" '(.slots | length > 0) and (.places | length == 8)'
check "test: bowling – cudzí kľúč účet neukáže" "$(rpc $TEST_URL $TEST_KEY bw_guest '{"p":{"key":"00000000000000000000000000000000"}}')" '.ok == false'
denied "test: bowling – obsluha bez prihlásenia je zakázaná" "$(rpc $TEST_URL $TEST_KEY bw_state '{}')"
denied "test: bowling – úkony bez prihlásenia sú zakázané" "$(rpc $TEST_URL $TEST_KEY bw_act '{"p_action":"reset","p":{}}')"

echo
echo "Výsledok: $((N-FAIL)) z $N testov v poriadku."
[ "$FAIL" = 0 ]
