// alert7: which sound a phone uses. On Android the sound and the vibration belong to the CHANNEL, not to the message.
export type Pref = { alert_chime?: string | null; alert_vibrate?: boolean | null; alert_muted?: boolean | null; push_enabled?: boolean | null };
export const CHIMES = ["sunrise", "marimba", "bell", "drops", "pulse"];
export const NEW_APP = 28; // Android 1.3.5 (28) carries the four new sounds and the silent pop-up channel
export const build = (v?: string | null) => Number(/\((\d+)\)/.exec(v ?? "")?.[1] ?? 0);
/** Must match owAlertChannel() in ow-nativepush-alert7.js. If the phone does not have the channel yet, Android uses the app's default one (ride_alerts). */
export function channelFor(app: string | null | undefined, p: Pref | null): { channel: string; sound: string | null } {
  const vib = p?.alert_vibrate !== false, nv = vib ? "" : "_nv", neu = build(app) >= NEW_APP;
  if (p?.alert_muted) return { channel: neu ? "ow_silent" + nv : "ow_quiet", sound: null };
  const c = CHIMES.includes(p?.alert_chime ?? "") ? p!.alert_chime! : "sunrise";
  return neu && c !== "sunrise" ? { channel: "ow_" + c + nv, sound: "ow_" + c } : { channel: "ride_alerts" + nv, sound: "ride_alert" };
}
export type Msg = { title: string; body: string; url: string; tag: string; id: string; kind: string; ttl: number };
export function fcmBody(token: string, m: Msg, app: string | null | undefined, p: Pref | null) {
  const ch = channelFor(app, p), vib = p?.alert_vibrate !== false;
  return { message: {
    token,
    notification: { title: m.title, body: m.body },
    data: { url: m.url, id: m.id, tag: m.tag, kind: m.kind },
    android: { priority: "HIGH", ttl: m.ttl + "s", notification: { channel_id: ch.channel, tag: m.tag, ...(ch.sound ? { sound: ch.sound } : {}),
      ...(vib && !p?.alert_muted || vib && build(app) >= NEW_APP ? { default_vibrate_timings: false, vibrate_timings: ["0s", "0.7s", "0.25s", "0.7s", "0.25s", "0.7s"] } : {}),
      notification_priority: "PRIORITY_MAX", visibility: "PUBLIC" } },
    apns: { headers: { "apns-priority": "10", "apns-expiration": String(Math.floor(Date.now() / 1000) + m.ttl) },
      payload: { aps: { ...(p?.alert_muted ? {} : { sound: "default" }), "thread-id": m.tag } } },
  } };
}
export const webBody = (m: Msg, p: Pref | null) => JSON.stringify({ title: m.title, body: m.body, url: m.url, tag: m.tag, id: m.id, kind: m.kind,
  silent: !!p?.alert_muted, vibrate: p?.alert_vibrate !== false });
