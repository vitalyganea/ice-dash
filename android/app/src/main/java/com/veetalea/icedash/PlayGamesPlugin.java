package com.veetalea.icedash;

import android.util.Log;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.LeaderboardsClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.games.PageDirection;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.leaderboard.LeaderboardScore;
import com.google.android.gms.games.leaderboard.LeaderboardScoreBuffer;
import com.google.android.gms.games.leaderboard.LeaderboardVariant;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.Task;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/* The Freeride board on Google Play Games, for js/native.js.

   The game's Play Games project id and the board's id are in
   res/values/play-ids.xml. While either is empty the SDK is never started
   and status() says there is no board, so the app runs as it did without
   one. Play Games v2 signs the player in by itself when the app starts;
   show() and top() ask once more if that did not happen.

   What Google says to a score goes to the log under "IceDashBoard"
   (adb logcat -s IceDashBoard): in 1.2.0 the board stayed empty with
   nothing to say why, because the score was handed over and forgotten. */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private static final String TAG = "IceDashBoard";
    /* the board panel shows places 1 to 100; Google gives 25 rows a time */
    private static final int BOARD_ROWS = 100, PAGE = 25;
    /* the whole save, as one saved game in the player's Play Games account */
    private static final String CLOUD = "icedash-save";
    private String board = "";
    /* The cards board (1.3.1): no ranking anyone looks at, only the newest
       card of each player. Its "score" is the time the card went up, which
       only ever grows, so every new card is a new best and Play keeps it at
       once (it keeps a tag only with a best; on the Freeride board a card
       changed after the best was never seen). Empty: no cards board. */
    private String cards = "";
    private String which(PluginCall call) { return "cards".equals(call.getString("which", "")) ? cards : board; }

    @Override
    public void load() {
        String project = getContext().getString(R.string.game_services_project_id).trim();
        String id = getContext().getString(R.string.leaderboard_freeride).trim();
        if (project.isEmpty() || id.isEmpty()) return;
        board = id;
        int cid = getContext().getResources().getIdentifier("leaderboard_cards", "string", getContext().getPackageName());
        if (cid != 0) cards = getContext().getString(cid).trim();
        PlayGamesSdk.initialize(getContext());
    }

    private GamesSignInClient signIn() {
        return PlayGames.getGamesSignInClient(getActivity());
    }

    private static boolean in(Task<AuthenticationResult> t) {
        return t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated();
    }

    /* { available: is there a board at all, signedIn: is the player in } */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", !board.isEmpty());
        if (board.isEmpty()) {
            r.put("signedIn", false);
            call.resolve(r);
            return;
        }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            r.put("signedIn", in(t));
            call.resolve(r);
        });
    }

    /* The shared board (1.3.5, server/): a one-time code for the game's own
       server, which trades it with Google for the player's id and name, so
       nobody can post a score in someone else's name. The server's client
       id (an OAuth web client of the Play Games project, set as its "Game
       server" credential) is play_server_client_id in play-ids.xml; while it
       is empty there is no code, and the shared board is not used here.
       { plat: 'android', code } or rejected (not signed in, no network). */
    @PluginMethod
    public void serverAuth(PluginCall call) {
        int rid = getContext().getResources().getIdentifier("play_server_client_id", "string", getContext().getPackageName());
        String cid = rid != 0 ? getContext().getString(rid).trim() : "";
        if (board.isEmpty() || cid.isEmpty()) { call.reject("no server client id"); return; }
        signIn().requestServerSideAccess(cid, false).addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult() != null && !t.getResult().isEmpty()) {
                JSObject r = new JSObject();
                r.put("plat", "android");
                r.put("code", t.getResult());
                call.resolve(r);
            } else {
                Log.w(TAG, "server auth code refused: " + (t.getException() != null ? t.getException().getMessage() : "no code"));
                call.reject("no code");
            }
        });
    }

    /* { sent: whether the score went to the board } — not signed in, it
       did not, and native.js sends it again later. */
    @PluginMethod
    public void submit(PluginCall call) {
        /* Not call.getLong: Capacitor gives a value back only when the number
           arrived as a Long, and a score from the page arrives as an Integer
           (17477 fits in one), so getLong said null, the score was taken for
           missing, and up to 1.2.1 no score ever reached the board. */
        long score = call.getData().optLong("score", 0);
        JSObject r = new JSObject();
        final String b = which(call);
        if (b.isEmpty() || score <= 0) {
            Log.i(TAG, "score not sent: " + (b.isEmpty() ? "no board" : "no score (" + call.getData().opt("score") + ")"));
            r.put("sent", false);
            call.resolve(r);
            return;
        }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (!in(t)) {
                Log.i(TAG, "score " + score + " not sent: not signed in");
                r.put("sent", false);
                call.resolve(r);
                return;
            }
            /* The player's card (ui.js profileTag: creature, look, frame,
               title, trophies) goes with the score as its tag, so the
               game's own board can show each player's card without a
               server. Play keeps the tag of the best score only. */
            String tag = call.getData().optString("tag", "");
            if (!tag.matches("[0-9a-z]{1,12}")) tag = "";
            (tag.isEmpty()
                ? PlayGames.getLeaderboardsClient(getActivity()).submitScoreImmediate(b, score)
                : PlayGames.getLeaderboardsClient(getActivity()).submitScoreImmediate(b, score, tag))
                .addOnSuccessListener(d -> {
                    Log.i(TAG, "score " + score + " taken: " + d);
                    r.put("sent", true);
                    call.resolve(r);
                })
                .addOnFailureListener(e -> {
                    Log.w(TAG, "score " + score + " refused: " + e);
                    r.put("sent", false);
                    r.put("error", String.valueOf(e.getMessage()));
                    call.resolve(r);
                });
        });
    }

    /* The board for the game's own panel: { rows: the best 100 for the span
       ("day", "week" or "all"), each { rank, name, score, me }, me: the
       player's own row, which may be far below them, or absent }. */
    @PluginMethod
    public void top(PluginCall call) {
        final String b = which(call);
        if (b.isEmpty()) {
            call.reject("no board");
            return;
        }
        String s = call.getString("span", "all");
        int span = "day".equals(s) ? LeaderboardVariant.TIME_SPAN_DAILY
                 : "week".equals(s) ? LeaderboardVariant.TIME_SPAN_WEEKLY
                 : LeaderboardVariant.TIME_SPAN_ALL_TIME;
        int everyone = LeaderboardVariant.COLLECTION_PUBLIC;
        signIn().isAuthenticated()
            .continueWithTask(t -> in(t) ? t : signIn().signIn())
            .addOnCompleteListener(t -> {
                if (!in(t)) {
                    call.reject("not signed in");
                    return;
                }
                LeaderboardsClient lb = PlayGames.getLeaderboardsClient(getActivity());
                lb.loadCurrentPlayerLeaderboardScore(b, span, everyone).addOnCompleteListener(m -> {
                    JSObject r = new JSObject();
                    LeaderboardScore mine = m.isSuccessful() && m.getResult() != null ? m.getResult().get() : null;
                    String myId = null;
                    if (mine != null) {
                        r.put("me", row(mine, true));
                        if (mine.getScoreHolder() != null) myId = mine.getScoreHolder().getPlayerId();
                    }
                    final String me = myId;
                    lb.loadTopScores(b, span, everyone, PAGE, true)
                        .addOnSuccessListener(d -> more(lb, d.get(), new LinkedHashMap<>(), new ArrayList<>(), me, r, call))
                        .addOnFailureListener(e -> {
                            Log.w(TAG, "board not loaded: " + e);
                            call.reject(String.valueOf(e.getMessage()));
                        });
                });
            });
    }

    /* The player's own place on the all-time board, for the best on the
       title: { rank, score }, or nothing when there is none yet (not signed
       in, no score, no network). It never asks the player to sign in. */
    @PluginMethod
    public void mine(PluginCall call) {
        JSObject r = new JSObject();
        if (board.isEmpty()) {
            call.resolve(r);
            return;
        }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (!in(t)) {
                call.resolve(r);
                return;
            }
            PlayGames.getLeaderboardsClient(getActivity())
                .loadCurrentPlayerLeaderboardScore(board, LeaderboardVariant.TIME_SPAN_ALL_TIME, LeaderboardVariant.COLLECTION_PUBLIC)
                .addOnCompleteListener(m -> {
                    LeaderboardScore s = m.isSuccessful() && m.getResult() != null ? m.getResult().get() : null;
                    if (s != null && s.getRank() > 0) {
                        r.put("rank", s.getRank());
                        r.put("score", s.getRawScore());
                    }
                    call.resolve(r);
                });
        });
    }

    /* One page read, the next asked for with the buffer so far, until there
       are 100 rows or a page brings no one new. Rows are kept by player, so
       a page that repeats the ones before it adds nothing twice. */
    private void more(LeaderboardsClient lb, LeaderboardsClient.LeaderboardScores got, Map<String, JSObject> seen,
                      List<LeaderboardsClient.LeaderboardScores> held, String me, JSObject r, PluginCall call) {
        LeaderboardScoreBuffer buf = got != null ? got.getScores() : null;
        int added = 0;
        if (got != null) {
            held.add(got);
            for (LeaderboardScore x : buf) {
                String id = x.getScoreHolder() != null ? x.getScoreHolder().getPlayerId() : x.getScoreHolderDisplayName() + "#" + x.getRank();
                if (!seen.containsKey(id)) {
                    seen.put(id, row(x, me != null && me.equals(id)));
                    added++;
                }
            }
        }
        if (buf == null || added == 0 || seen.size() >= BOARD_ROWS) {
            finish(seen, held, r, call);
            return;
        }
        lb.loadMoreScores(buf, PAGE, PageDirection.NEXT).addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult() != null) {
                more(lb, t.getResult().get(), seen, held, me, r, call);
            } else {
                Log.w(TAG, "more rows not loaded: " + t.getException());
                finish(seen, held, r, call);
            }
        });
    }

    private static void finish(Map<String, JSObject> seen, List<LeaderboardsClient.LeaderboardScores> held,
                               JSObject r, PluginCall call) {
        List<JSObject> list = new ArrayList<>(seen.values());
        list.sort((a, b) -> Long.compare(a.optLong("rank"), b.optLong("rank")));
        JSArray rows = new JSArray();
        for (int i = 0; i < Math.min(BOARD_ROWS, list.size()); i++) rows.put(list.get(i));
        for (LeaderboardsClient.LeaderboardScores h : held) h.release();
        r.put("rows", rows);
        call.resolve(r);
    }

    /* The save kept in the player's Play Games account (saved games, turned
       on in Play Console), so a phone that has the game installed again, or
       a new phone, gets its fish, creatures and records back.
       cloudLoad: { ok: the cloud answered, signedIn, data: the save's JSON
       or null when there is none yet }. It never asks the player to sign
       in: at the start the game only listens. */
    @PluginMethod
    public void cloudLoad(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", false);
        if (board.isEmpty()) {
            call.resolve(r);
            return;
        }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            r.put("signedIn", in(t));
            if (!in(t)) {
                call.resolve(r);
                return;
            }
            SnapshotsClient sc = PlayGames.getSnapshotsClient(getActivity());
            sc.open(CLOUD, true, SnapshotsClient.RESOLUTION_POLICY_HIGHEST_PROGRESS).addOnCompleteListener(o -> {
                if (!o.isSuccessful() || o.getResult() == null) {
                    Log.w(TAG, "cloud save not read: " + o.getException());
                    call.resolve(r);
                    return;
                }
                SnapshotsClient.DataOrConflict<Snapshot> dc = o.getResult();
                Snapshot snap = dc.isConflict() ? dc.getConflict().getSnapshot() : dc.getData();
                try {
                    byte[] b = snap.getSnapshotContents().readFully();
                    r.put("data", b != null && b.length > 0 ? new String(b, StandardCharsets.UTF_8) : null);
                    r.put("ok", true);
                    Log.i(TAG, "cloud save read: " + (b == null ? 0 : b.length) + " bytes");
                } catch (Exception e) {
                    Log.w(TAG, "cloud save not read: " + e);
                }
                sc.discardAndClose(snap);
                call.resolve(r);
            });
        });
    }

    /* cloudSave({ data, progress }): { saved }. progress orders two saves
       that disagree (two phones): Google keeps the one with more. */
    @PluginMethod
    public void cloudSave(PluginCall call) {
        String data = call.getString("data");
        long progress = call.getData().optLong("progress", 0);
        JSObject r = new JSObject();
        r.put("saved", false);
        if (board.isEmpty() || data == null) {
            call.resolve(r);
            return;
        }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (!in(t)) {
                call.resolve(r);
                return;
            }
            SnapshotsClient sc = PlayGames.getSnapshotsClient(getActivity());
            sc.open(CLOUD, true, SnapshotsClient.RESOLUTION_POLICY_HIGHEST_PROGRESS).addOnCompleteListener(o -> {
                if (!o.isSuccessful() || o.getResult() == null) {
                    Log.w(TAG, "cloud save not written: " + o.getException());
                    call.resolve(r);
                    return;
                }
                SnapshotsClient.DataOrConflict<Snapshot> dc = o.getResult();
                Snapshot snap = dc.isConflict() ? dc.getConflict().getSnapshot() : dc.getData();
                snap.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8));
                SnapshotMetadataChange change = new SnapshotMetadataChange.Builder()
                    .setDescription("Ice Dasher")
                    .setProgressValue(progress)
                    .build();
                sc.commitAndClose(snap, change).addOnCompleteListener(c -> {
                    if (c.isSuccessful()) Log.i(TAG, "cloud save written: " + data.length() + " chars, progress " + progress);
                    else Log.w(TAG, "cloud save not written: " + c.getException());
                    r.put("saved", c.isSuccessful());
                    call.resolve(r);
                });
            });
        });
    }

    private static JSObject row(LeaderboardScore s, boolean me) {
        JSObject o = new JSObject();
        o.put("rank", s.getRank());
        o.put("name", s.getScoreHolderDisplayName());
        o.put("score", s.getRawScore());
        o.put("me", me);
        String tag = s.getScoreTag();
        if (tag != null && !tag.isEmpty()) o.put("tag", tag);
        return o;
    }

    /* The trophies as Play Games achievements (TODO 16): the game's trophy
       id names a string ach_<id> in play-ids.xml holding the achievement id
       Play Console gave it (CgkI...). No such string, or an empty one: the
       achievement is not made yet, and { missing: true } says so.
       achSet({ id, steps, total }): total 1 unlocks it; more, it is an
       incremental one set to steps (setStepsImmediate, which never goes
       back, so sending the same steps again is harmless). { sent }. */
    private String achId(String id) {
        if (id == null || !id.matches("[A-Za-z0-9]{1,30}")) return "";
        int rid = getContext().getResources().getIdentifier("ach_" + id, "string", getContext().getPackageName());
        return rid != 0 ? getContext().getString(rid).trim() : "";
    }

    @PluginMethod
    public void achSet(PluginCall call) {
        JSObject r = new JSObject();
        r.put("sent", false);
        final String id = achId(call.getString("id"));
        final int steps = call.getData().optInt("steps", 0), total = call.getData().optInt("total", 1);
        if (board.isEmpty() || id.isEmpty()) {
            r.put("missing", true);
            call.resolve(r);
            return;
        }
        if (steps <= 0) { call.resolve(r); return; }
        signIn().isAuthenticated().addOnCompleteListener(t -> {
            if (!in(t)) { call.resolve(r); return; }
            AchievementsClient ac = PlayGames.getAchievementsClient(getActivity());
            Task<?> job = total <= 1 ? ac.unlockImmediate(id) : ac.setStepsImmediate(id, Math.min(steps, total));
            job.addOnSuccessListener(d -> {
                    Log.i(TAG, "achievement " + call.getString("id") + " " + steps + "/" + total + " taken");
                    r.put("sent", true);
                    call.resolve(r);
                })
                .addOnFailureListener(e -> {
                    Log.w(TAG, "achievement " + call.getString("id") + " refused: " + e);
                    call.resolve(r);
                });
        });
    }

    /* Play's own list of the game's achievements; resolves when the player comes back. */
    @PluginMethod
    public void achShow(PluginCall call) {
        if (board.isEmpty()) { call.reject("no board"); return; }
        signIn().isAuthenticated()
            .continueWithTask(t -> in(t) ? t : signIn().signIn())
            .addOnCompleteListener(t -> {
                if (!in(t)) { call.reject("not signed in"); return; }
                PlayGames.getAchievementsClient(getActivity())
                    .getAchievementsIntent()
                    .addOnSuccessListener(intent -> startActivityForResult(call, intent, "shown"))
                    .addOnFailureListener(e -> call.reject(e.getMessage()));
            });
    }

    /* Google's own board screen; resolves when the player comes back. */
    @PluginMethod
    public void show(PluginCall call) {
        if (board.isEmpty()) {
            call.reject("no board");
            return;
        }
        signIn().isAuthenticated()
            .continueWithTask(t -> in(t) ? t : signIn().signIn())
            .addOnCompleteListener(t -> {
                if (!in(t)) {
                    call.reject("not signed in");
                    return;
                }
                PlayGames.getLeaderboardsClient(getActivity())
                    .getLeaderboardIntent(board)
                    .addOnSuccessListener(intent -> startActivityForResult(call, intent, "shown"))
                    .addOnFailureListener(e -> call.reject(e.getMessage()));
            });
    }

    @ActivityCallback
    private void shown(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve();
    }
}
