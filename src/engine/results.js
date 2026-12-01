/**
 * 上の帯の「実績」（2026-12-01 スライド制作 便②）。マーケくんの実績の棚を見る・探すだけ。
 *
 * 正本はマーケくん。ここは shia2n-mcp の /slides/pick?op=results を読むだけで、直すのはマーケくんの画面。
 * 出すのは Naoki 本人のログインのときだけ（お客さんの実績が入るため。先行の 3 人・ゲスト・ほかの場所の人には出さない）。
 * 画像は 1 時間だけ見られる住所で来るので、開き直したら読み直す。
 */
import { auth } from "shia2n-core/lite.js";

export const OWNER_UID = "VrMwzeSceqWeXVQOrm8kpu4uVR33";
const API = "https://shia2n-mcp.gameister1.workers.dev/slides/pick";
export const PUBLISH = { unknown: "まだ決めていない", name: "名前を出してよい", anon: "伏せればよい", no: "出さない" };
export const isOwner = () => auth?.currentUser?.uid === OWNER_UID;

/** 言葉・フォルダ・範囲・誰で絞った結果（画面の中だけで絞る） */
export function filterResults(items, f) {
  const q = (f.q || "").trim().toLowerCase();
  return items.filter(r => (!f.folder || r.folder === f.folder) && (!f.publish || r.publish === f.publish) && (!f.whose || r.whose === f.whose)
    && (!q || [r.title, r.who, r.folder, ...(r.labels || [])].some(s => String(s || "").toLowerCase().includes(q))));
}

export function createResults(x) {
  const { esc, toast, render } = x;
  const R = { items: null, folders: [], marke: "https://lab.shia2n.jp/", err: "", busy: false, at: 0, f: { q: "", folder: "", publish: "", whose: "" } };

  async function load(force) {
    if (R.busy || (!force && R.items && Date.now() - R.at < 50 * 60 * 1000)) return;
    const u = auth?.currentUser; if (!u || u.uid !== OWNER_UID) { R.err = "Naoki 本人のログインのときだけ見られます"; render(); return; }
    R.busy = true; R.err = ""; render();
    try {
      const res = await fetch(`${API}?op=results`, { headers: { Authorization: "Bearer " + (await u.getIdToken()) } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) throw new Error(j.message || `実績を読めませんでした（${res.status}）`);
      R.items = j.items || []; R.folders = j.folders || []; R.marke = j.marke || R.marke; R.at = Date.now();
    } catch (e) { R.err = e.message || String(e); }
    R.busy = false; render();
  }

  const sel = (key, label, opts) => `<select class="fsel ${R.f[key] ? "on" : ""}" data-rf="${key}" aria-label="${label}"><option value="">${label}</option>${opts.map(([v, t]) => `<option value="${esc(v)}" ${R.f[key] === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  function card(r) {
    const img = r.img ? `<a class="rs-img" href="${esc(r.img)}" target="_blank" rel="noopener" aria-label="画像を大きく見る"><img src="${esc(r.img)}" alt="" loading="lazy"></a>` : `<div class="rs-img rs-none">画像なし</div>`;
    const pub = `<span class="rs-pub p-${esc(r.publish)}">${esc(PUBLISH[r.publish] || r.publish)}</span>`;
    return `<div class="rs-card">${img}<div class="rs-b"><div class="rs-t">${esc(r.title)}</div>
      <div class="rs-m">${esc(r.whose === "me" ? "自分の実績" : r.who ? r.who + "さん" : "生徒・お客さん")}${r.folder ? "・" + esc(r.folder) : ""}${r.date ? "・" + esc(r.date) : ""}</div>
      <div class="rs-tags">${pub}${r.checked ? `<span class="rs-ok">確かめ済み</span>` : `<span class="rs-ng">数字は AI の案</span>`}${r.link ? `<a class="rs-link" href="${esc(r.link)}" target="_blank" rel="noopener">リンク ↗</a>` : ""}</div></div></div>`;
  }
  function mainHTML() {
    if (!R.items && !R.busy && !R.err) load();
    const list = R.items ? filterResults(R.items, R.f) : [];
    const undecided = (R.items || []).filter(r => r.publish === "unknown").length;
    const head = `<div class="crumb">お手本くん / 実績</div><h1 class="ltitle">実績</h1>
      <p class="lnote">マーケくんの実績の棚を見るところです。直す・載せてよい範囲を決めるのはマーケくんで。スライドの素材に出るのは「名前を出してよい」「伏せればよい」の実績だけです。</p>`;
    const bar = `<div class="rs-bar"><input class="rs-q" id="rsQ" type="search" placeholder="成果・名前・ラベルで探す" value="${esc(R.f.q)}" aria-label="実績を探す">
      ${sel("folder", "フォルダ", R.folders.map(f => [f, f]))}${sel("publish", "載せてよい範囲", Object.entries(PUBLISH))}${sel("whose", "誰の", [["me", "自分"], ["person", "生徒・お客さん"]])}
      <a class="ghost rs-marke" href="${esc(R.marke)}" target="_blank" rel="noopener">マーケくんを開く ↗</a></div>`;
    const body = R.err ? `<p class="rs-err">${esc(R.err)} <button class="ghost" id="rsRetry">もう一度</button></p>`
      : !R.items ? `<p class="lnote">読んでいます…</p>`
      : !R.items.length ? `<p class="lnote">まだ実績がありません。マーケくんの「素材 › 実績」で入れると、ここに出ます。</p>`
      : `${undecided ? `<p class="rs-warn">載せてよい範囲が「まだ決めていない」実績が ${undecided} 件あります。決めるとスライドの素材に使えます。</p>` : ""}
        <div class="rs-grid">${list.map(card).join("") || `<p class="lnote">合う実績がありません</p>`}</div>`;
    return `<main class="main" id="main"><div class="wrap gut">${head}${bar}${body}</div></main>`;
  }
  function onClick(t) {
    if (t.closest("#rsRetry")) { load(true); return true; }
    return false;
  }
  function onInput(t) { if (t.id === "rsQ") { R.f.q = t.value.slice(0, 60); return "keep:rsQ"; } return null; }
  function onChange(t) { const k = t.dataset?.rf; if (k) { R.f[k] = t.value; render(); return true; } return false; }
  return { mainHTML, onClick, onInput, onChange, load };
}
