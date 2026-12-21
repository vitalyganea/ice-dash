import Foundation
import UIKit
import GameKit
import Capacitor

/* The Freeride board on Game Center and the save in iCloud, for
   js/native.js: the iPhone's side of what PlayGamesPlugin.java does on
   Android, with the same calls and the same answers, so native.js only has
   to know which of the two it has.

   The board's id is ICEDashLeaderboardFreeride in Info.plist, filled from
   ICEDASH_BOARD_FREERIDE in ios/ids.xcconfig; empty, there is no board and
   status() says so. Game Center signs the player in by itself as the app
   starts when the phone is signed in to it. When Apple wants the player to
   sign in, its sheet is kept and put up only when the board is opened
   (show(), top()), never over a run.

   The save goes to the iCloud key-value store (iCloud in the app's
   entitlements), which the phone keeps in step with the player's iCloud
   account: the game installed again, or a new phone, gets it back. iCloud
   itself throws away a write made before the phone's first copy from it
   has come, so a new phone never puts its empty save over a full one.

   What Apple says goes to the log under "IceDashBoard". */
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submit", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "top", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "mine", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cloudLoad", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cloudSave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "serverAuth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "achSet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "achShow", returnType: CAPPluginReturnPromise)
    ]
    /* the board panel shows places 1 to 100, which Game Center gives at once */
    private static let boardRows = 100
    /* the whole save, and how much is in it (runs and fish, from ui.js) */
    private static let cloudKey = "icedash-save"
    private static let progressKey = "icedash-progress"
    /* how long a first look at the cloud waits for iCloud's first copy */
    private static let cloudWait = 3.0

    private var board = ""
    /* The cards board (1.3.1): only the newest card of each player, its
       "score" the time the card went up, which only grows, so every new card
       is a new best and Game Center keeps its context at once (it keeps one
       only with a best). ICEDashLeaderboardCards; empty, no cards board. */
    private var cards = ""
    private func which(_ call: CAPPluginCall) -> String { return call.getString("which") == "cards" ? cards : board }
    private var signInView: UIViewController?
    private var signInWaiting: [(Bool) -> Void] = []
    private var shown: CAPPluginCall?

    override public func load() {
        board = (Bundle.main.object(forInfoDictionaryKey: "ICEDashLeaderboardFreeride") as? String ?? "")
        cards = (Bundle.main.object(forInfoDictionaryKey: "ICEDashLeaderboardCards") as? String ?? "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        NSUbiquitousKeyValueStore.default.synchronize()
        if board.isEmpty { return }
        DispatchQueue.main.async {
            GKLocalPlayer.local.authenticateHandler = { [weak self] view, error in
                guard let self = self else { return }
                if let view = view { self.signInView = view }
                if let error = error { self.log("not signed in: \(error.localizedDescription)") }
                let inNow = GKLocalPlayer.local.isAuthenticated
                if inNow {
                    self.signInView = nil
                    /* native.js sends a best that could not go before */
                    self.notifyListeners("signedIn", data: [:])
                }
                /* a sheet that was put up and closed, either way */
                if view == nil {
                    let waiting = self.signInWaiting
                    self.signInWaiting = []
                    waiting.forEach { $0(inNow) }
                }
            }
        }
    }

    private func log(_ s: String) {
        CAPLog.print("IceDashBoard: \(s)")
    }

    /* done(signed in); with ask, Apple's sign-in sheet first if it has one waiting */
    private func signedIn(ask: Bool, _ done: @escaping (Bool) -> Void) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated { done(true); return }
            guard ask, let view = self.signInView, let host = self.bridge?.viewController else { done(false); return }
            self.signInView = nil
            self.signInWaiting.append(done)
            host.present(view, animated: true)
        }
    }

    private static func number(_ call: CAPPluginCall, _ key: String) -> Int {
        return (call.options[key] as? NSNumber)?.intValue ?? 0
    }

    private func row(_ e: GKLeaderboard.Entry, _ me: Bool) -> [String: Any] {
        /* the player's card (ui.js profileCode) rides in the entry's context */
        return ["rank": e.rank, "name": e.player.displayName, "score": e.score, "me": me, "ctx": String(e.context)]
    }

    /* { available: is there a board at all, signedIn: is the player in } */
    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["available": !self.board.isEmpty,
                          "signedIn": !self.board.isEmpty && GKLocalPlayer.local.isAuthenticated])
        }
    }

    /* The shared board (1.3.5, server/): Game Center's own proof of who the
       player is, which the game's server checks against Apple's key, so
       nobody can post a score in someone else's name. The signature is over
       the team player id, the bundle id, the timestamp and the salt.
       { plat: 'ios', id, bundle, url, sig, salt, ts, name } or rejected
       (not signed in, no network). */
    @objc func serverAuth(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let me = GKLocalPlayer.local
            guard !self.board.isEmpty, me.isAuthenticated else { call.reject("not signed in"); return }
            me.fetchItems(forIdentityVerificationSignature: { url, sig, salt, ts, err in
                guard err == nil, let url = url, let sig = sig, let salt = salt else {
                    NSLog("IceDashBoard: no identity signature: %@", err?.localizedDescription ?? "nothing")
                    call.reject("no signature")
                    return
                }
                call.resolve(["plat": "ios", "id": me.teamPlayerID, "bundle": Bundle.main.bundleIdentifier ?? "",
                              "url": url.absoluteString, "sig": sig.base64EncodedString(),
                              "salt": salt.base64EncodedString(), "ts": Double(ts), "name": me.alias])
            })
        }
    }

    /* { sent: whether the score went to the board }: not signed in, it did
       not, and native.js sends it again later. */
    @objc func submit(_ call: CAPPluginCall) {
        let score = GameCenterPlugin.number(call, "score")
        /* the player's card (ui.js profileCode), a whole number of 42 bits,
           sent as a string so nothing on the way rounds it */
        let context = Int(call.getString("ctx") ?? "") ?? 0
        let b = which(call)
        if b.isEmpty || score <= 0 {
            call.resolve(["sent": false])
            return
        }
        signedIn(ask: false) { ok in
            if !ok {
                self.log("score \(score) not sent: not signed in")
                call.resolve(["sent": false])
                return
            }
            GKLeaderboard.submitScore(score, context: context, player: GKLocalPlayer.local, leaderboardIDs: [b]) { error in
                if let error = error {
                    self.log("score \(score) refused: \(error.localizedDescription)")
                    call.resolve(["sent": false, "error": error.localizedDescription])
                } else {
                    self.log("score \(score) taken")
                    call.resolve(["sent": true])
                }
            }
        }
    }

    /* The board for the game's own panel: { rows: the best 100 for the span
       ("day", "week" or "all"), each { rank, name, score, me }, me: the
       player's own row, which may be far below them, or absent }. */
    @objc func top(_ call: CAPPluginCall) {
        let b = which(call)
        if b.isEmpty {
            call.reject("no board")
            return
        }
        let span = call.getString("span") ?? "all"
        let scope: GKLeaderboard.TimeScope = span == "day" ? .today : span == "week" ? .week : .allTime
        signedIn(ask: true) { ok in
            if !ok {
                call.reject("not signed in")
                return
            }
            GKLeaderboard.loadLeaderboards(IDs: [b]) { boards, error in
                guard let lb = boards?.first else {
                    self.log("board not loaded: \(error?.localizedDescription ?? "no such board")")
                    call.reject(error?.localizedDescription ?? "no board")
                    return
                }
                let range = NSRange(location: 1, length: GameCenterPlugin.boardRows)
                lb.loadEntries(for: .global, timeScope: scope, range: range) { mine, entries, _, error in
                    if let error = error, entries == nil {
                        self.log("board not loaded: \(error.localizedDescription)")
                        call.reject(error.localizedDescription)
                        return
                    }
                    let me = GKLocalPlayer.local.gamePlayerID
                    var r: [String: Any] = [:]
                    if let mine = mine { r["me"] = self.row(mine, true) }
                    r["rows"] = (entries ?? []).map { self.row($0, $0.player.gamePlayerID == me) }
                    call.resolve(r)
                }
            }
        }
    }

    /* The player's own place on the all-time board, for the best on the
       title: { rank, score }, or nothing when there is none yet (not signed
       in, no score, no network). It never asks the player to sign in. */
    @objc func mine(_ call: CAPPluginCall) {
        if board.isEmpty {
            call.resolve([:])
            return
        }
        signedIn(ask: false) { ok in
            if !ok {
                call.resolve([:])
                return
            }
            GKLeaderboard.loadLeaderboards(IDs: [self.board]) { boards, _ in
                guard let lb = boards?.first else {
                    call.resolve([:])
                    return
                }
                lb.loadEntries(for: [GKLocalPlayer.local], timeScope: .allTime) { mine, _, _ in
                    if let mine = mine, mine.rank > 0 {
                        call.resolve(["rank": mine.rank, "score": mine.score])
                    } else {
                        call.resolve([:])
                    }
                }
            }
        }
    }

    /* Apple's own board screen; resolves when the player comes back. */
    @objc func show(_ call: CAPPluginCall) {
        if board.isEmpty {
            call.reject("no board")
            return
        }
        signedIn(ask: true) { ok in
            guard ok, let host = self.bridge?.viewController else {
                call.reject("not signed in")
                return
            }
            let view = GKGameCenterViewController(leaderboardID: self.board, playerScope: .global, timeScope: .allTime)
            view.gameCenterDelegate = self
            self.shown = call
            host.present(view, animated: true)
        }
    }

    /* The trophies as Game Center achievements (TODO 16): the trophy id
       with "ach_" before it is the achievement's ID in App Store Connect.
       Which ones are made is asked of Game Center once (the descriptions);
       one not among them answers { missing: true }, as an Android one with
       no id in play-ids.xml does. achSet({ id, steps, total }): the percent
       done is steps / total, so total 1 is done at once; Game Center keeps
       the highest it was told and shows its banner when it reaches 100. */
    private var achKnown: Set<String>?
    private var achKnownWaiting: [(Set<String>?) -> Void] = []
    private func achMade(_ done: @escaping (Set<String>?) -> Void) {
        DispatchQueue.main.async {
            if let k = self.achKnown { done(k); return }
            self.achKnownWaiting.append(done)
            if self.achKnownWaiting.count > 1 { return }
            GKAchievementDescription.loadAchievementDescriptions { list, error in
                DispatchQueue.main.async {
                    var got: Set<String>? = nil
                    if let list = list, error == nil {
                        got = Set(list.map { $0.identifier })
                        self.achKnown = got
                    } else {
                        self.log("achievements not listed: \(error?.localizedDescription ?? "nothing")")
                    }
                    let waiting = self.achKnownWaiting
                    self.achKnownWaiting = []
                    waiting.forEach { $0(got) }
                }
            }
        }
    }

    @objc func achSet(_ call: CAPPluginCall) {
        let id = "ach_" + (call.getString("id") ?? "")
        let steps = GameCenterPlugin.number(call, "steps"), total = max(1, GameCenterPlugin.number(call, "total"))
        if board.isEmpty || steps <= 0 {
            call.resolve(["sent": false, "missing": board.isEmpty])
            return
        }
        signedIn(ask: false) { ok in
            if !ok { call.resolve(["sent": false]); return }
            self.achMade { known in
                guard let known = known else { call.resolve(["sent": false]); return }
                if !known.contains(id) { call.resolve(["sent": false, "missing": true]); return }
                let a = GKAchievement(identifier: id)
                a.percentComplete = min(100, Double(steps) * 100 / Double(total))
                a.showsCompletionBanner = !(call.getBool("quiet") ?? false)
                GKAchievement.report([a]) { error in
                    if let error = error {
                        self.log("achievement \(id) refused: \(error.localizedDescription)")
                        call.resolve(["sent": false])
                    } else {
                        call.resolve(["sent": true])
                    }
                }
            }
        }
    }

    /* Game Center's own list of the game's achievements. */
    @objc func achShow(_ call: CAPPluginCall) {
        if board.isEmpty {
            call.reject("no board")
            return
        }
        signedIn(ask: true) { ok in
            guard ok, let host = self.bridge?.viewController else {
                call.reject("not signed in")
                return
            }
            let view = GKGameCenterViewController(state: .achievements)
            view.gameCenterDelegate = self
            self.shown = call
            host.present(view, animated: true)
        }
    }

    public func gameCenterViewControllerDidFinish(_ view: GKGameCenterViewController) {
        view.dismiss(animated: true) {
            self.shown?.resolve()
            self.shown = nil
        }
    }

    /* cloudLoad: { ok: the cloud answered, signedIn, data: the save's JSON
       or null when there is none yet }. Not signed in to iCloud, it did not
       answer, and nothing is written there. */
    @objc func cloudLoad(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let signedIn = FileManager.default.ubiquityIdentityToken != nil
            if !signedIn {
                call.resolve(["ok": false, "signedIn": false])
                return
            }
            let kv = NSUbiquitousKeyValueStore.default
            var over = false
            var watch: NSObjectProtocol?
            let answer = {
                if over { return }
                over = true
                if let w = watch { NotificationCenter.default.removeObserver(w) }
                var r: [String: Any] = ["ok": true, "signedIn": true]
                if let data = kv.string(forKey: GameCenterPlugin.cloudKey) { r["data"] = data }
                self.log("cloud save read: \((r["data"] as? String)?.count ?? 0) chars")
                call.resolve(r)
            }
            if kv.string(forKey: GameCenterPlugin.cloudKey) != nil {
                answer()
                return
            }
            /* Nothing here yet: on a new phone iCloud's first copy may still
               be on its way, and is waited for a moment. */
            watch = NotificationCenter.default.addObserver(forName: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
                                                           object: kv, queue: .main) { _ in answer() }
            kv.synchronize()
            DispatchQueue.main.asyncAfter(deadline: .now() + GameCenterPlugin.cloudWait) { answer() }
        }
    }

    /* cloudSave({ data, progress, force }): { saved }. Of two saves that
       disagree (two phones) the one with more in it is kept, as Google keeps
       it; force (1.3.15) writes it all the same: a save the player brought
       from another phone with a transfer code, which they chose over this one. */
    @objc func cloudSave(_ call: CAPPluginCall) {
        guard let data = call.getString("data") else {
            call.resolve(["saved": false])
            return
        }
        let progress = Int64(GameCenterPlugin.number(call, "progress"))
        let force = call.getBool("force") ?? false
        DispatchQueue.main.async {
            if FileManager.default.ubiquityIdentityToken == nil {
                call.resolve(["saved": false])
                return
            }
            let kv = NSUbiquitousKeyValueStore.default
            if !force && kv.object(forKey: GameCenterPlugin.progressKey) != nil && kv.longLong(forKey: GameCenterPlugin.progressKey) > progress {
                self.log("cloud save kept: it has more than this one (\(progress))")
                call.resolve(["saved": false])
                return
            }
            kv.set(data, forKey: GameCenterPlugin.cloudKey)
            kv.set(progress, forKey: GameCenterPlugin.progressKey)
            kv.synchronize()
            call.resolve(["saved": true])
        }
    }
}
