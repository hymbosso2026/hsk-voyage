/*
 * HSK VOYAGE — Serveur Java (projet Eclipse)
 * ----------------------------------------
 * - Sert l'application web (web/index.html) sur http://localhost:8080
 * - Fournit une vraie base de données (fichiers JSON persistants dans data/)
 * - Inscription → email de vérification (EmailJS) → confirmation → connexion
 *   email + mot de passe (comme l'application e-commerce)
 * - Sécurité : mots de passe hachés (SHA-256 + sel), verrouillage anti-bruteforce,
 *   code de vérification à 6 chiffres expirant en 10 minutes.
 *
 * ZÉRO dépendance : JDK 11+ uniquement. Clique droit sur Server.java → Run As → Java Application.
 *
 * Configuration (optionnelle) : créez config.properties à côté de Server.java :
 *   emailjs.service = VOTRE_SERVICE_ID
 *   emailjs.template = VOTRE_TEMPLATE_ID
 *   emailjs.public = VOTRE_PUBLIC_KEY
 *   emailjs.private = (optionnel) VOTRE_PRIVATE_KEY
 * Sans configuration, le serveur fonctionne en mode démo (le code de
 * vérification est renvoyé à l'écran au lieu d'être envoyé par email).
 */
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;

public class Server {

    /* ---------------- configuration ---------------- */
    static int PORT = 8080;
    static String HOST = "127.0.0.1";
    static Path ROOT = Path.of("").toAbsolutePath();          // dossier du projet
    static Path DATA_DIR = ROOT.resolve("data");
    static Path WEB_DIR = ROOT.resolve("web");
    static Path USERS_FILE = DATA_DIR.resolve("users.json");
    static Path WORDS_FILE = DATA_DIR.resolve("words.json");
    static long VERIFY_MINUTES = 10;

    static String EMAILJS_SERVICE = "";
    static String EMAILJS_TEMPLATE = "";
    static String EMAILJS_PUBLIC = "";
    static String EMAILJS_PRIVATE = "";

    static final int CODE_LEN = 6;
    static final long RESEND_SECS = 60;   // cooldown anti-spam entre deux renvois de code
    static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    static final SecureRandom RAND = new SecureRandom();

    /* ---------------- état ---------------- */
    static final Object LOCK = new Object();
    static final Map<String, Long> LOCKED = new ConcurrentHashMap<>();          // email -> lockUntil
    static final Map<String, int[]> FAILS = new ConcurrentHashMap<>();          // email -> [count, windowStart]
    static final Map<String, Long> LAST_RESEND = new ConcurrentHashMap<>();     // email -> dernier renvoi (ms)
    static List<List<Map<String, Object>>> wordsByLevel = new ArrayList<>();   // index = niveau-1

    public static void main(String[] args) throws Exception {
        for (int i = 0; i < args.length; i++) {
            if ("--port".equals(args[i]) && i + 1 < args.length) PORT = Integer.parseInt(args[++i]);
            else if ("--host".equals(args[i]) && i + 1 < args.length) HOST = args[++i];
        }
        loadConfig();
        DATA_DIR.toFile().mkdirs();
        loadUsers();
        loadWords();

        HttpServer server = HttpServer.create(new InetSocketAddress(HOST, PORT), 0);
        server.createContext("/api/register", new ApiHandler("register"));
        server.createContext("/api/verify", new ApiHandler("verify"));
        server.createContext("/api/resend", new ApiHandler("resend"));
        server.createContext("/api/login", new ApiHandler("login"));
        server.createContext("/api/words", new ApiHandler("words"));
        server.createContext("/api/stats", new ApiHandler("stats"));
        server.createContext("/", new StaticHandler());
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();
        System.out.println("=================================================");
        System.out.println("  HSK VOYAGE — serveur démarré");
        System.out.println("  Application : http://" + HOST + ":" + PORT + "/");
        System.out.println("  EmailJS      : " + (emailjsConfigured() ? "configuré (emails réels)" : "NON configuré (mode démo, code affiché)"));
        System.out.println("  Base de données : " + USERS_FILE);
        System.out.println("  Arrêt : Ctrl+C");
        System.out.println("=================================================");
    }

    static void loadConfig() {
        Path f = ROOT.resolve("config.properties");
        if (!Files.exists(f)) return;
        Properties p = new Properties();
        try (FileInputStream in = new FileInputStream(f.toFile())) { p.load(in); } catch (Exception e) { return; }
        EMAILJS_SERVICE = p.getProperty("emailjs.service", "");
        EMAILJS_TEMPLATE = p.getProperty("emailjs.template", "");
        EMAILJS_PUBLIC = p.getProperty("emailjs.public", "");
        EMAILJS_PRIVATE = p.getProperty("emailjs.private", "");
    }
    static boolean emailjsConfigured() {
        return !EMAILJS_SERVICE.isEmpty() && !EMAILJS_TEMPLATE.isEmpty() && !EMAILJS_PUBLIC.isEmpty();
    }

    /* ---------------- base de données (fichiers JSON) ---------------- */
    static List<Map<String, Object>> users = new ArrayList<>();

    @SuppressWarnings("unchecked")
    static void loadUsers() {
        if (!Files.exists(USERS_FILE)) return;
        try {
            String txt = Files.readString(USERS_FILE);
            Map<String, Object> root = (Map<String, Object>) Json.parse(txt);
            users = (List<Map<String, Object>>) root.getOrDefault("users", new ArrayList<>());
        } catch (Exception e) {
            System.out.println("⚠ users.json illisible, base réinitialisée : " + e.getMessage());
            users = new ArrayList<>();
        }
    }
    static void saveUsers() {
        synchronized (LOCK) {
            try {
                Map<String, Object> root = new LinkedHashMap<>();
                root.put("users", users);
                Files.writeString(USERS_FILE, Json.stringify(root));
            } catch (Exception e) { System.out.println("⚠ échec écriture users.json : " + e.getMessage()); }
        }
    }
    @SuppressWarnings("unchecked")
    static void loadWords() {
        try {
            Map<String, Object> root = (Map<String, Object>) Json.parse(Files.readString(WORDS_FILE));
            for (int lv = 1; lv <= 5; lv++) {
                wordsByLevel.add((List<Map<String, Object>>) root.getOrDefault(String.valueOf(lv), new ArrayList<>()));
            }
            System.out.println("Mots chargés : " + wordsByLevel.stream().mapToInt(List::size).sum());
        } catch (Exception e) { System.out.println("⚠ words.json illisible : " + e.getMessage()); }
    }

    /* ---------------- sécurité ---------------- */
    static String sha256(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] b = md.digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte x : b) sb.append(String.format("%02x", x));
            return sb.toString();
        } catch (Exception e) { return ""; }
    }
    static String salt() {
        byte[] b = new byte[12];
        RAND.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
    static String genCode() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < CODE_LEN; i++) sb.append(RAND.nextInt(10));
        return sb.toString();
    }
    static boolean checkLocked(String email) {
        Long until = LOCKED.get(email);
        return until != null && until > System.currentTimeMillis();
    }
    static long lockSeconds(String email) {
        Long until = LOCKED.get(email);
        return until == null ? 0 : Math.max(0, (until - System.currentTimeMillis()) / 1000);
    }
    static void recordFail(String email) {
        long now = System.currentTimeMillis();
        int[] f = FAILS.computeIfAbsent(email, k -> new int[]{0, (int) (now / 1000)});
        if (now / 1000 - f[1] > 300) { f[0] = 0; f[1] = (int) (now / 1000); }
        f[0]++;
        if (f[0] >= 10) { LOCKED.put(email, now + 5 * 60 * 1000L); f[0] = 0; }
        else if (f[0] >= 5) { LOCKED.put(email, now + 60 * 1000L); f[0] = 0; }
    }
    static void clearFails(String email) { FAILS.remove(email); LOCKED.remove(email); }

    /* ---------------- EmailJS (email réel de vérification) ---------------- */
    static String sendVerificationEmail(String name, String email, String code) {
        if (!emailjsConfigured()) return "demo";
        try {
            Map<String, Object> params = new LinkedHashMap<>();
            params.put("to_email", email);
            params.put("user_name", name);
            params.put("app_name", "HSK Voyage");
            params.put("code", code);
            params.put("otp", code);
            params.put("subject", "HSK Voyage - code de vérification");
            params.put("message", "Bonjour " + name + ",\n\nVotre code de vérification HSK Voyage est : " + code + "\n\nCe code est valable 10 minutes.\n\nÀ bientôt,\nL'équipe HSK Voyage");
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("service_id", EMAILJS_SERVICE);
            body.put("template_id", EMAILJS_TEMPLATE);
            body.put("user_id", EMAILJS_PUBLIC);
            if (!EMAILJS_PRIVATE.isEmpty()) body.put("accessToken", EMAILJS_PRIVATE);
            body.put("template_params", params);
            HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.emailjs.com/api/v1.0/email/send"))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(Json.stringify(body)))
                .build();
            HttpResponse<String> r = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            String detail = (r.statusCode() >= 200 && r.statusCode() < 300) ? "" : " | " + r.body().substring(0, Math.min(200, r.body().length()));
            System.out.println("EmailJS -> " + email + " : " + r.statusCode() + detail);
            return (r.statusCode() >= 200 && r.statusCode() < 300) ? "sent" : "error";
        } catch (Exception e) {
            System.out.println("EmailJS échec : " + e.getMessage());
            return "error";
        }
    }

    /* ---------------- API ---------------- */
    static class ApiHandler implements HttpHandler {
        final String action;
        ApiHandler(String action) { this.action = action; }

        @Override
        public void handle(HttpExchange ex) throws IOException {
            Map<String, Object> res = new LinkedHashMap<>();
            try {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Map<String, Object> in = body.isEmpty() ? new LinkedHashMap<>() : Json.parseObject(body);
                switch (action) {
                    case "register": res = register(in); break;
                    case "verify": res = verify(in); break;
                    case "resend": res = resend(in); break;
                    case "login": res = login(in); break;
                    case "words": res = words(in); break;
                    case "stats": res = stats(); break;
                    default: res.put("ok", false); res.put("msg", "unknown");
                }
            } catch (Exception e) {
                res.put("ok", false);
                res.put("msg", "bad-request");
            }
            byte[] out = Json.stringify(res).getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            ex.sendResponseHeaders(200, out.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(out); }
        }
    }

    static String s(Map<String, Object> m, String k) {
        Object v = m.get(k);
        return v == null ? "" : String.valueOf(v).trim();
    }
    static boolean validEmail(String e) {
        return e.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> findUser(String email) {
        synchronized (LOCK) {
            for (Map<String, Object> u : users) if (email.equalsIgnoreCase(String.valueOf(u.get("email")))) return u;
            return null;
        }
    }

    static Map<String, Object> register(Map<String, Object> in) {
        Map<String, Object> res = new LinkedHashMap<>();
        String name = s(in, "name"), email = s(in, "email"), pw = s(in, "pw");
        if (name.length() < 2) return err(res, "err.name");
        if (!validEmail(email)) return err(res, "err.email");
        if (pw.length() < 6) return err(res, "err.pw6");
        if (findUser(email) != null) return err(res, "err.exists");
        String salt = salt();
        Map<String, Object> u = new LinkedHashMap<>();
        u.put("name", name);
        u.put("email", email);
        u.put("salt", salt);
        u.put("hash", sha256(salt + "::" + pw + "::hsk-voyage"));
        u.put("createdAt", System.currentTimeMillis());
        u.put("verified", false);
        u.put("code", genCode());
        u.put("codeExp", System.currentTimeMillis() + VERIFY_MINUTES * 60 * 1000L);
        synchronized (LOCK) { users.add(u); }
        saveUsers();
        String status = sendVerificationEmail(name, email, (String) u.get("code"));
        res.put("ok", true);
        res.put("mailStatus", status);
        if ("demo".equals(status)) res.put("demoCode", u.get("code"));
        if ("error".equals(status)) { res.put("mailStatus", "demo"); res.put("demoCode", u.get("code")); }
        return res;
    }

    static Map<String, Object> verify(Map<String, Object> in) {
        Map<String, Object> res = new LinkedHashMap<>();
        String email = s(in, "email"), code = s(in, "code");
        Map<String, Object> u = findUser(email);
        if (u == null) return err(res, "err.nouser");
        if (!Boolean.FALSE.equals(u.get("verified"))) { res.put("ok", true); res.put("already", true); return res; }
        if (System.currentTimeMillis() > ((Number) u.getOrDefault("codeExp", 0L)).longValue()) return err(res, "verify.expired");
        if (!code.equals(String.valueOf(u.get("code")))) return err(res, "verify.wrong");
        synchronized (LOCK) { u.put("verified", true); u.put("code", null); u.put("codeExp", null); }
        saveUsers();
        res.put("ok", true);
        return res;
    }

    static Map<String, Object> resend(Map<String, Object> in) {
        Map<String, Object> res = new LinkedHashMap<>();
        String email = s(in, "email");
        Map<String, Object> u = findUser(email);
        if (u == null) return err(res, "err.nouser");
        Long last = LAST_RESEND.get(email);
        if (last != null && System.currentTimeMillis() - last < RESEND_SECS * 1000L) {
            res.put("ok", false);
            res.put("msg", "verify.cooldown");
            res.put("secs", RESEND_SECS - (System.currentTimeMillis() - last) / 1000);
            return res;
        }
        LAST_RESEND.put(email, System.currentTimeMillis());
        String code = genCode();
        synchronized (LOCK) { u.put("code", code); u.put("codeExp", System.currentTimeMillis() + VERIFY_MINUTES * 60 * 1000L); }
        saveUsers();
        String status = sendVerificationEmail(s(u, "name"), email, code);
        res.put("ok", true);
        res.put("mailStatus", status);
        if ("demo".equals(status) || "error".equals(status)) { res.put("mailStatus", "demo"); res.put("demoCode", code); }
        return res;
    }

    static Map<String, Object> login(Map<String, Object> in) {
        Map<String, Object> res = new LinkedHashMap<>();
        String email = s(in, "email"), pw = s(in, "pw");
        if (checkLocked(email)) { res.put("ok", false); res.put("msg", "err.locked"); res.put("secs", lockSeconds(email)); return res; }
        Map<String, Object> u = findUser(email);
        if (u == null) { recordFail(email); return err(res, "err.nouser"); }
        String h = sha256(u.get("salt") + "::" + pw + "::hsk-voyage");
        if (!h.equals(u.get("hash"))) { recordFail(email); return err(res, "err.badpw"); }
        clearFails(email);
        if (Boolean.FALSE.equals(u.get("verified"))) { res.put("ok", false); res.put("unverified", true); return res; }
        res.put("ok", true);
        res.put("name", u.get("name"));
        return res;
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> words(Map<String, Object> in) {
        Map<String, Object> res = new LinkedHashMap<>();
        String q = s(in, "q").toLowerCase();
        int level = in.get("level") == null ? 0 : Integer.parseInt(s(in, "level"));
        int limit = in.get("limit") == null ? 60 : Math.min(Integer.parseInt(s(in, "limit")), 200);
        List<Map<String, Object>> out = new ArrayList<>();
        for (int lv = 1; lv <= 5; lv++) {
            if (level != 0 && level != lv) continue;
            List<Map<String, Object>> list = wordsByLevel.get(lv - 1);
            int base = list.size() / 30, rem = list.size() % 30;
            int day = 1, cnt = 0;
            for (Map<String, Object> w : list) {
                int size = base + (day <= rem ? 1 : 0);
                if (q.isEmpty() || String.valueOf(w.get("h")).toLowerCase().contains(q)
                        || String.valueOf(w.getOrDefault("p", "")).toLowerCase().contains(q)
                        || String.valueOf(w.getOrDefault("f", "")).toLowerCase().contains(q)
                        || String.valueOf(w.getOrDefault("e", "")).toLowerCase().contains(q)) {
                    Map<String, Object> item = new LinkedHashMap<>(w);
                    item.put("L", lv);
                    item.put("day", day);
                    out.add(item);
                    if (out.size() >= limit) { res.put("ok", true); res.put("total", out.size()); res.put("words", out); return res; }
                }
                cnt++;
                if (cnt >= size) { day++; cnt = 0; }
            }
        }
        res.put("ok", true);
        res.put("total", out.size());
        res.put("words", out);
        return res;
    }

    static Map<String, Object> stats() {
        Map<String, Object> res = new LinkedHashMap<>();
        Map<String, Object> counts = new LinkedHashMap<>();
        int total = 0;
        for (int lv = 1; lv <= 5; lv++) {
            counts.put(String.valueOf(lv), wordsByLevel.get(lv - 1).size());
            total += wordsByLevel.get(lv - 1).size();
        }
        res.put("ok", true);
        res.put("total", total);
        res.put("counts", counts);
        res.put("users", users.size());
        return res;
    }

    static Map<String, Object> err(Map<String, Object> res, String msg) {
        res.put("ok", false);
        res.put("msg", msg);
        return res;
    }

    /* ---------------- fichiers statiques (application web) ---------------- */
    static class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String path = ex.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";
            Path file = WEB_DIR.resolve(path.substring(1)).normalize();
            if (!file.startsWith(WEB_DIR) || !Files.isRegularFile(file)) {
                file = WEB_DIR.resolve("index.html");
            }
            byte[] data = Files.readAllBytes(file);
            // Marqueur « mode serveur » : l'application bascule alors sur l'API Java.
            if (path.endsWith(".html")) {
                String html = new String(data, StandardCharsets.UTF_8);
                html = html.replaceFirst("(?i)<head>", "<head><meta name=\"hsk-api\" content=\"true\">");
                data = html.getBytes(StandardCharsets.UTF_8);
            }
            String ct = path.endsWith(".html") ? "text/html; charset=utf-8"
                     : path.endsWith(".js") ? "application/javascript; charset=utf-8"
                     : path.endsWith(".css") ? "text/css; charset=utf-8"
                     : Files.probeContentType(file) == null ? "application/octet-stream" : Files.probeContentType(file);
            ex.getResponseHeaders().set("Content-Type", ct);
            ex.getResponseHeaders().set("Cache-Control", "no-cache");
            ex.sendResponseHeaders(200, data.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(data); }
        }
    }

    /* ---------------- mini JSON (sans dépendance) ---------------- */
    static class Json {
        @SuppressWarnings("unchecked")
        static Map<String, Object> parseObject(String txt) { return (Map<String, Object>) parse(txt); }

        static Object parse(String txt) {
            P p = new P(txt);
            Object v = p.value();
            p.ws();
            return v;
        }

        static String stringify(Object v) {
            StringBuilder sb = new StringBuilder();
            write(sb, v);
            return sb.toString();
        }

        static void write(StringBuilder sb, Object v) {
            if (v == null) { sb.append("null"); }
            else if (v instanceof String) { sb.append('"').append(esc((String) v)).append('"'); }
            else if (v instanceof Number || v instanceof Boolean) { sb.append(v); }
            else if (v instanceof Map) {
                sb.append('{');
                boolean first = true;
                for (Map.Entry<?, ?> e : ((Map<?, ?>) v).entrySet()) {
                    if (!first) sb.append(',');
                    first = false;
                    sb.append('"').append(esc(String.valueOf(e.getKey()))).append("\":");
                    write(sb, e.getValue());
                }
                sb.append('}');
            } else if (v instanceof List) {
                sb.append('[');
                boolean first = true;
                for (Object o : (List<?>) v) {
                    if (!first) sb.append(',');
                    first = false;
                    write(sb, o);
                }
                sb.append(']');
            } else { sb.append("null"); }
        }

        static String esc(String s) {
            StringBuilder sb = new StringBuilder();
            for (char c : s.toCharArray()) {
                switch (c) {
                    case '"': sb.append("\\\""); break;
                    case '\\': sb.append("\\\\"); break;
                    case '\n': sb.append("\\n"); break;
                    case '\r': sb.append("\\r"); break;
                    case '\t': sb.append("\\t"); break;
                    default:
                        if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
                        else sb.append(c);
                }
            }
            return sb.toString();
        }

        static class P {
            final String s;
            int i = 0;
            P(String s) { this.s = s; }

            void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
            char peek() { return s.charAt(i); }

            Object value() {
                ws();
                char c = peek();
                if (c == '{') return object();
                if (c == '[') return array();
                if (c == '"') return string();
                if (c == 't') { i += 4; return true; }
                if (c == 'f') { i += 5; return false; }
                if (c == 'n') { i += 4; return null; }
                return number();
            }

            Map<String, Object> object() {
                Map<String, Object> m = new LinkedHashMap<>();
                i++; // {
                ws();
                if (peek() == '}') { i++; return m; }
                while (true) {
                    ws();
                    String k = string();
                    ws();
                    i++; // :
                    m.put(k, value());
                    ws();
                    if (peek() == ',') { i++; continue; }
                    i++; // }
                    return m;
                }
            }

            List<Object> array() {
                List<Object> a = new ArrayList<>();
                i++; // [
                ws();
                if (peek() == ']') { i++; return a; }
                while (true) {
                    a.add(value());
                    ws();
                    if (peek() == ',') { i++; continue; }
                    i++; // ]
                    return a;
                }
            }

            String string() {
                i++; // "
                StringBuilder sb = new StringBuilder();
                while (true) {
                    char c = s.charAt(i++);
                    if (c == '"') break;
                    if (c == '\\') {
                        char d = s.charAt(i++);
                        if (d == 'n') sb.append('\n');
                        else if (d == 't') sb.append('\t');
                        else if (d == 'r') sb.append('\r');
                        else if (d == 'u') {
                            sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                            i += 4;
                        } else sb.append(d);
                    } else sb.append(c);
                }
                return sb.toString();
            }

            Object number() {
                int st = i;
                while (i < s.length() && "-+0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
                String n = s.substring(st, i);
                if (n.contains(".") || n.contains("e") || n.contains("E")) return Double.parseDouble(n);
                try { return Long.parseLong(n); } catch (Exception e) { return Double.parseDouble(n); }
            }
        }
    }
}
