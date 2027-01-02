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
host_of() {
  _h=${1#*://}; _h=${_h%%[/?#]*}; _h=${_h##*@}
  case $_h in \[*) _h=${_h#\[}; _h=${_h%%\]*} ;; *) _h=${_h%:*} ;; esac
  _h=$(printf '%s' "$_h" | tr '[:upper:]' '[:lower:]' | tr -d '\r\n')
  while :; do case $_h in *.) _h=${_h%.} ;; *) break ;; esac; done
  printf '%s' "$_h"
}
# Is this the name or the number of this computer, or of one in the network around it?
near() {
  _a=$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | tr -d '\r\n')
  _a=${_a#\[}; _a=${_a%%\]*}; _a=${_a%%\%*}
  while :; do case $_a in *.) _a=${_a%.} ;; *) break ;; esac; done
  [ -n "$_a" ] || return 0
  case $_a in
    localhost | *.localhost | *.local) return 0 ;;
    *:*)
      awk -v s="$_a" '
        function hex(t,   i, c, v, n) {
          if (t == "") return -1
          n = 0
          for (i = 1; i <= length(t); i++) {
            c = substr(t, i, 1)
            v = index("0123456789abcdef", c) - 1
            if (v < 0) return -1
            n = n * 16 + v
          }
          return n
        }
        function private4(o1, o2) {
          return o1 == 0 || o1 == 10 || o1 == 127 || (o1 == 169 && o2 == 254) ||
                 (o1 == 192 && o2 == 168) || (o1 == 172 && o2 >= 16 && o2 <= 31) ||
                 (o1 == 100 && o2 >= 64 && o2 <= 127)
        }
        BEGIN {
          n = split(s, parts, ":")
          if (n > 0 && parts[n] ~ /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/) {
            m = split(parts[n], q, ".")
            if (m != 4) exit 0
            for (i = 1; i <= 4; i++) if (q[i] + 0 > 255) exit 0
            s = substr(s, 1, length(s) - length(parts[n])) sprintf("%x:%x", q[1] * 256 + q[2], q[3] * 256 + q[4])
          }
          if (index(s, "::") > 0) {
            if (index(substr(s, index(s, "::") + 2), "::") > 0) exit 0
            p = index(s, "::")
            lh = substr(s, 1, p - 1); rh = substr(s, p + 2)
            nl = (lh == "") ? 0 : split(lh, L, ":")
            nr = (rh == "") ? 0 : split(rh, R, ":")
            if (nl + nr > 7) exit 0
            for (i = 0; i < 8; i++) g[i] = 0
            for (i = 1; i <= nl; i++) { v = hex(L[i]); if (v < 0 || v > 65535) exit 0; g[i - 1] = v }
            for (i = 1; i <= nr; i++) { v = hex(R[i]); if (v < 0 || v > 65535) exit 0; g[8 - nr + i - 1] = v }
          } else {
            if (split(s, G, ":") != 8) exit 0
            for (i = 0; i < 8; i++) { v = hex(G[i + 1]); if (v < 0 || v > 65535) exit 0; g[i] = v }
          }
          allz = 1; for (i = 0; i < 7; i++) if (g[i] != 0) allz = 0
          if (allz && (g[7] == 0 || g[7] == 1)) exit 0
          if (g[0] >= 64512 && g[0] <= 65023) exit 0
          if (g[0] >= 65152 && g[0] <= 65215) exit 0
          if (g[0] >= 65216 && g[0] <= 65279) exit 0
          if (g[0] >= 65280) exit 0
          z5 = 1; for (i = 0; i < 5; i++) if (g[i] != 0) z5 = 0
          if (z5 && (g[5] == 65535 || g[5] == 0)) {
            if (private4(int(g[6] / 256), g[6] % 256)) exit 0
          }
          if (g[0] == 8194 && private4(int(g[1] / 256), g[1] % 256)) exit 0
          if (g[0] == 8193 && g[1] == 0) exit 0
          exit 1
        }
      '
      return $?
      ;;
  esac
  awk -v s="$_a" '
    function pnum(t,   i, c, v, b, n) {
      if (t == "") return -1
      if (t ~ /^0x/) {
        t = substr(t, 3); if (t == "") return -1; b = 16
      } else if (length(t) > 1 && substr(t, 1, 1) == "0") {
        t = substr(t, 2); b = 8
      } else { b = 10 }
      n = 0
      for (i = 1; i <= length(t); i++) {
        c = substr(t, i, 1)
        v = index("0123456789abcdef", c) - 1
        if (v < 0 || v >= b) return -1
        n = n * b + v
        if (n > 4294967295) return -1
      }
      return n
    }
    BEGIN {
      k = split(s, p, ".")
      if (k < 1 || k > 4) exit 1
      for (i = 1; i <= k; i++) {
        v[i] = pnum(p[i])
        if (v[i] < 0) exit 1
      }
      for (i = 1; i < k; i++) if (v[i] > 255) exit 1
      if (k == 1) { ip = v[1] }
      else if (k == 2) { if (v[2] > 16777215) exit 1; ip = v[1] * 16777216 + v[2] }
      else if (k == 3) { if (v[3] > 65535) exit 1; ip = v[1] * 16777216 + v[2] * 65536 + v[3] }
      else { if (v[4] > 255) exit 1; ip = v[1] * 16777216 + v[2] * 65536 + v[3] * 256 + v[4] }
      o1 = int(ip / 16777216) % 256
      o2 = int(ip / 65536) % 256
      if (o1 == 0 || o1 == 10 || o1 == 127 || (o1 == 169 && o2 == 254) ||
          (o1 == 192 && o2 == 168) || (o1 == 172 && o2 >= 16 && o2 <= 31) ||
          (o1 == 100 && o2 >= 64 && o2 <= 127)) exit 0
      exit 1
    }
  '
}
resolve_loc() {
  _base=$1; _loc=${2%%#*}
  case $_loc in
    [A-Za-z]*:*) printf '%s' "$_loc" ;;
    //*) printf '%s:%s' "${_base%%:*}" "$_loc" ;;
    /*) _rest=${_base#*://}; printf '%s://%s%s' "${_base%%:*}" "${_rest%%[/?#]*}" "$_loc" ;;
    *) _noq=${_base%%[?#]*}; case $_noq in *://?*/*) _dir=${_noq%/*} ;; *) _dir=$_noq ;; esac; printf '%s/%s' "$_dir" "$_loc" ;;
  esac
}
get() {
  u=$1; f=$2; t=$f.$$.$3; h=$(host_of "$1"); off=${2%/*}/off-$h; n=10; ok=
  take "$f"
  if ! { [ -e "$f" ] && fresh "$f.til"; } && ! fresh "$f.no"; then
    set --; if [ -s "$f" ]; then if [ -s "$f.tag" ]; then set -- -H "If-None-Match: $(cat "$f.tag")"; else set -- -z "$f"; fi; fi
    if fresh "$off"; then c=; r=6
    elif [ -n "$away" ]; then
      cur=$u; hops=0; c=; r=0
      while :; do
        case $cur in [Hh][Tt][Tt][Pp]://* | [Hh][Tt][Tt][Pp][Ss]://*) ;; *) c=403; r=0; break ;; esac
        ch=$(host_of "$cur")
        if near "$ch"; then c=403; r=0; break; fi
        c=$(curl -sR --compressed --proto =http,https --connect-timeout 5 --speed-limit 1 --speed-time 30 --retry 2 --retry-max-time 4 -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' -D "$t.h" -o "$t" -w '%{http_code} %{remote_ip}' "$@" -- "$cur" 2> /dev/null); r=$?
        # Behind a proxy this is the number of the proxy, and the proxy decides.
        [ "$r" = 0 ] && [ -z "$http_proxy$https_proxy$all_proxy$HTTPS_PROXY$ALL_PROXY" ] && near "${c#* }" && { c=403; r=0; break; }
        code=${c%% *}
        case $r/$code in
          0/301 | 0/302 | 0/303 | 0/307 | 0/308)
            hops=$((hops + 1)); [ $hops -le 5 ] || { c=$code; break; }
            loc=$(sed -n 's/^[Ll][Oo][Cc][Aa][Tt][Ii][Oo][Nn]: *//p' "$t.h" | tail -n 1 | tr -d '\r\n')
            [ -n "$loc" ] || { c=$code; break; }
            cur=$(resolve_loc "$cur" "$loc")
            rm -f "$t" "$t.h"; set --
            ;;
          *) c=$code; break ;;
        esac
      done
    else
      c=$(curl -sLR --compressed --proto =http,https --connect-timeout 5 --speed-limit 1 --speed-time 30 --retry 2 --retry-max-time 4 -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' -D "$t.h" -o "$t" -w '%{http_code} %{remote_ip}' "$@" -- "$u" 2> /dev/null); r=$?
      c=${c%% *}
    fi
    case $r/$c in
      0/304) ok=1 ;;
      0/2??) mv -f "$t" "$f" && ok=1; sed -n 's/^[Ee][Tt][Aa][Gg]: *//p' "$t.h" | tail -n 1 | tr -d '\r\n' > "$f.tag" ;;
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
