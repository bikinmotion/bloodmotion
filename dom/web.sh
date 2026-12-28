# Fetches files from the web into a folder. `get <address> <file> <n>` leaves the file and one of two marks, whose time says how long no one has to ask again: `<file>.til` when it is there, `<file>.no` when the web does not give it. `now` is when the page was opened, in seconds.
# What a server promises never to change is kept as long as it says, and so are Google's font sheets. Everything else is asked for once in each run, and a server that knows its files answers that nothing has changed.
# A server that cannot be reached is left alone for five minutes, so that work without a network does not wait for it every time.
# One process asks for a file, and others that want it wait for what it finds. `<file>.who` is a link that names the one who asks, so nobody waits for a process that was stopped in the middle.
# With `away` nothing counts that this computer or one in the network around it answers. A server of one's own trusts whoever can reach it, and a page that somebody else wrote is not one of them.
# Linux and macOS ask for the time of a file, and set it, each in its own way.
fresh() { [ "$(stat -c %Y "$1" 2> /dev/null || stat -f %m "$1" 2> /dev/null || echo 0)" -gt "$now" ]; }
til() { e=$(($(date +%s) + $2)); touch -t "$(date -r "$e" +%Y%m%d%H%M.%S 2> /dev/null || date -d "@$e" +%Y%m%d%H%M.%S)" "$1"; }
# Who asks stands in a link, which is there at once or not at all. Windows does not let everybody make links, so there it is a file.
own() { ln -s $$ "$1" 2> /dev/null; }
who() { readlink "$1"; }
case $(uname -s) in Windows*) own() { (set -C; echo $$ > "$1") 2> /dev/null; }; who() { cat "$1" 2> /dev/null; } ;; esac
take() {
  k=0
  until own "$1.who"; do
    o=$(who "$1.who")
    # Nobody has it, and for two seconds it could not be taken: nothing can be written here.
    if [ -z "$o" ]; then k=$((k + 1)); [ $k -lt 40 ] || return 0
    elif ! kill -0 "$o" 2> /dev/null || [ -z "$(find "$1.who" -maxdepth 0 -mmin -5 2> /dev/null)" ]; then leave "$1" "$o"; fi
    sleep 0.05
  done
}
leave() { [ "$(who "$1.who")" != "$2" ] || rm -f "$1.who"; }
# Is this the name or the number of this computer, or of one in the network around it?
near() {
  case $1 in
    localhost | *.localhost | *.local | ::* | [Ff][CcDd]*:* | [Ff][Ee][89AaBb]*:*) ;;
    *[!0-9.]*) return 1 ;;
    0.* | 10.* | 127.* | 169.254.* | 192.168.* | 172.1[6-9].* | 172.2[0-9].* | 172.3[01].* | 100.6[4-9].* | 100.[7-9][0-9].* | 100.1[01][0-9].* | 100.12[0-7].*) ;;
    *) return 1 ;;
  esac
}
get() {
  u=$1; f=$2; t=$f.$$.$3; h=${1#*://}; h=${h%%[/?]*}; off=${2%/*}/off-$h; n=10; ok=
  h=${h##*@}; case $h in \[*) h=${h#\[}; h=${h%%\]*} ;; *) h=${h%:*} ;; esac
  take "$f"
  if ! { [ -e "$f" ] && fresh "$f.til"; } && ! fresh "$f.no"; then
    set --; if [ -s "$f" ]; then if [ -s "$f.tag" ]; then set -- -H "If-None-Match: $(cat "$f.tag")"; else set -- -z "$f"; fi; fi
    if fresh "$off"; then c=; r=6; elif [ -n "$away" ] && near "$h"; then c=403; r=0; else
      c=$(curl -sLR --compressed --proto =http,https --connect-timeout 5 --speed-limit 1 --speed-time 30 --retry 2 --retry-max-time 4 -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' -D "$t.h" -o "$t" -w '%{http_code} %{remote_ip}' "$@" -- "$u" 2> /dev/null); r=$?
      # Behind a proxy this is the number of the proxy, and the proxy decides.
      [ -n "$away" ] && [ -z "$http_proxy$https_proxy$all_proxy$HTTPS_PROXY$ALL_PROXY" ] && near "${c#* }" && c=403
      c=${c%% *}
    fi
    case $r/$c in
      0/304) ok=1 ;;
      0/2??) mv -f "$t" "$f" && ok=1; sed -n 's/^[Ee][Tt][Aa][Gg]: *//p' "$t.h" | tail -n 1 | tr -d '\r' > "$f.tag" ;;
      0/4??) case $u in *://fonts.googleapis.com/*) n=86400 ;; esac ;;
      *) [ -s "$f" ] && ok=1; case $r in 5 | 6 | 7 | 28 | 35) fresh "$off" || til "$off" 300 ;; esac ;;
    esac
    if [ -n "$ok" ]; then
      [ "$r" = 0 ] && n=$(awk '{ l = tolower($0) } l ~ /^http\// { if (k++ && !has) low = 0; has = 0 } l ~ /^cache-control:/ { has = 1; a = 0; if (match(l, /max-age=[0-9]+/)) a = substr(l, RSTART + 8, RLENGTH - 8) + 0; if (l ~ /no-store|no-cache/) a = 0; if (low == "" || a < low) low = a } END { if (!has) low = 0; if (low > 31536000) low = 31536000; print low + 0 }' "$t.h")
      case $u in *://fonts.googleapis.com/*) ;; *) [ "$n" -ge 2592000 ] || n=10 ;; esac
      [ "$n" -ge 10 ] || n=10
      til "$f.til" "$n"; rm -f "$f.no"
    else til "$f.no" "$n"; rm -f "$f.til"; fi
    rm -f "$t" "$t.h"
  fi
  leave "$f" $$
}
