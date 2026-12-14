'use strict';

const byId = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-source]')];
const historyUrl = 'https://raw.githubusercontent.com/Yofuria/Yofuria/main/metrics/citation-history.json';
const day = 86400000;
const dateKey = at => new Date(Date.parse(at) + 8 * 3600000).toISOString().slice(0, 10);
const dateLabel = (at, time = false) => new Date(at).toLocaleString('en-US', {
    timeZone: 'Asia/Shanghai', month: 'short', day: 'numeric', year: 'numeric',
    ...(time ? {hour: '2-digit', minute: '2-digit', hour12: false} : {})
});
const signed = value => value > 0 ? '+' + value : String(value).replace('-', '−');
let data;
let source;
let points = [];
let rows = [];
let baseline;

function readBaseline() {
    try { return localStorage.getItem('citation-baseline'); }
    catch { return null; }
}

function selectRange() {
    const period = byId('period').value;
    const series = data.history.filter(point => Number.isSafeInteger(point[source]));
    if (!series.length) return [];
    const lastDate = dateKey(series.at(-1).at);
    const end = new Date(lastDate + 'T00:00:00Z');
    let start = dateKey(series[0].at);
    if (period === 'custom') {
        const from = byId('start').value;
        const to = byId('end').value;
        return series.filter(point => dateKey(point.at) >= from && dateKey(point.at) <= to);
    }
    if (period === 'saved') return series.filter(point => point.at >= baseline);
    if (period === 'week') end.setUTCDate(end.getUTCDate() - (end.getUTCDay() + 6) % 7);
    if (period === 'month') end.setUTCDate(1);
    if (period === '7' || period === '30') end.setTime(end.getTime() - (Number(period) - 1) * day);
    if (period !== 'all') start = end.toISOString().slice(0, 10);
    return series.filter(point => dateKey(point.at) >= start);
}

function paperRows(first, last) {
    const from = first.counts[source];
    const to = last.counts[source];
    return [...new Set([...Object.keys(to), ...Object.keys(from)])].map(id => ({
        ...data.papers[id],
        total: to[id] ?? 0,
        removed: !(id in to),
        added: !(id in from),
        change: (to[id] ?? 0) - (from[id] ?? 0)
    })).sort((a, b) => b.change - a.change || b.total - a.total || a.title.localeCompare(b.title));
}

function renderPapers() {
    const snapshots = points.filter(point => point.counts?.[source]);
    const first = snapshots[0];
    const last = snapshots.at(-1);
    const table = byId('papers');
    const note = byId('baseline-note');
    table.hidden = !first;
    rows = [];
    if (!first) {
        note.textContent = 'No paper-level records in this period. Tracking began on Dec 14, 2026.';
        return;
    }
    rows = paperRows(first, last);
    note.textContent = first === last ? 'First snapshot on ' + dateLabel(first.at) + '. Changes will appear after the next update.'
        : 'Compared with ' + dateLabel(first.at, true) + ' (UTC+8).';
    if (last !== points.at(-1)) note.textContent += ' Latest complete breakdown: ' + dateLabel(last.at, true) + '.';
    const body = table.tBodies[0];
    body.replaceChildren();
    for (const item of rows) {
        const tr = body.insertRow();
        const paper = tr.insertCell();
        if (/^\d{4}\.\d{4,5}$/.test(item.arxiv)) {
            const a = document.createElement('a');
            a.href = 'https://arxiv.org/abs/' + item.arxiv;
            a.textContent = item.title;
            paper.append(a);
        } else {
            paper.textContent = item.title;
        }
        if (item.removed) paper.append(' (merged or removed)');
        if (item.added) paper.append(' (newly listed)');
        tr.insertCell().textContent = item.removed ? '—' : item.total.toLocaleString('en-US');
        const delta = tr.insertCell();
        delta.textContent = first === last ? '—' : signed(item.change);
        if (item.change > 0) delta.className = 'increase';
    }
}

function drawTrend(ctx, width, height, index, palette) {
    const {ink, rule, muted, link, background} = palette;
    const values = points.map(p => p[source]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = Math.max(1, Math.ceil((max - min) / 4));
    const low = Math.max(0, min - Math.floor((step * 4 - (max - min)) / 2));
    const top = 20;
    const bottom = height - 32;
    const left = 42;
    const right = width - 12;
    const time = i => Date.parse(points[i].at);
    const span = time(values.length - 1) - time(0);
    const x = i => span ? left + (right - left) * (time(i) - time(0)) / span : (left + right) / 2;
    const y = value => bottom - (bottom - top) * (value - low) / (step * 4);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    for (let i = 0; i <= 4; i++) {
        const tick = low + i * step;
        ctx.fillText(String(tick), left - 10, y(tick) + 4);
        ctx.fillStyle = rule;
        ctx.fillRect(left, y(tick), right - left, 1);
        ctx.fillStyle = muted;
    }
    ctx.textAlign = 'left';
    ctx.fillText(dateLabel(points[0].at), left, height - 7);
    if (dateKey(points[0].at) !== dateKey(points.at(-1).at)) {
        ctx.textAlign = 'right';
        ctx.fillText(dateLabel(points.at(-1).at), right, height - 7);
    }
    ctx.beginPath();
    values.forEach((value, i) => {
        if (i) ctx.lineTo(x(i), y(values[i - 1]));
        ctx.lineTo(x(i), y(value));
    });
    ctx.lineWidth = 2;
    ctx.strokeStyle = link;
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.fillRect(x(index), top, 1, bottom - top);
    ctx.beginPath();
    ctx.arc(x(index), y(values[index]), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.strokeStyle = background;
    ctx.stroke();
}

function paint() {
    if (!points.length || byId('report').hidden) return;
    const chart = byId('chart');
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    const scale = window.devicePixelRatio || 1;
    chart.width = width * scale;
    chart.height = height * scale;
    const ctx = chart.getContext('2d');
    ctx.scale(scale, scale);
    const style = getComputedStyle(document.documentElement);
    const color = name => style.getPropertyValue('--ah-' + name).trim();
    const index = Number(byId('scrubber').value);
    drawTrend(ctx, width, height, index, {
        ink: color('ink'), rule: color('rule'), muted: color('muted'),
        link: color('link'), background: color('paper')
    });
    const point = points[index];
    const reading = dateLabel(point.at, true) + ' (UTC+8) · ' + point[source] + ' citations';
    byId('reading').textContent = reading;
    byId('scrubber').setAttribute('aria-valuetext', reading);
    chart.setAttribute('aria-label', 'Citation trend. ' + reading);
}

function render() {
    for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn.dataset.source === source));
    byId('range').hidden = byId('period').value !== 'custom';
    points = selectRange();
    const notice = byId('notice');
    notice.hidden = points.length > 0;
    byId('results').hidden = !points.length;
    byId('share').disabled = !points.length;
    if (!points.length) {
        notice.textContent = 'No snapshots for this range. Choose a different period or source.';
        return;
    }
    const last = points.at(-1);
    const combined = source === 'combined';
    byId('total-label').textContent = combined ? 'Estimated' : 'Citations';
    byId('total').textContent = last[source].toLocaleString('en-US');
    byId('change').textContent = points.length > 1 ? signed(last[source] - points[0][source]) : '—';
    const values = Object.values(last.counts?.[source] || {}).sort((a, b) => b - a);
    byId('h-index').textContent = values.length ? values.filter((v, i) => v >= i + 1).length : '—';
    byId('i10-index').textContent = values.length ? values.filter(v => v >= 10).length : '—';
    const scrubber = byId('scrubber');
    scrubber.max = points.length - 1;
    scrubber.value = scrubber.max;
    scrubber.disabled = points.length === 1;
    byId('method').hidden = !combined;
    byId('method').textContent = 'Estimated by matching citing works for each paper across both sources by title, DOI and arXiv ID.'
        + (last.partial?.length ? ' Incomplete citing lists for ' + last.partial.length + ' paper(s). Only confirmed matches and single-source counts are used for those papers.' : '');
    const at = source === 'combined' ? data.history.findLast(point => point.combined != null).at : data.updated[source];
    byId('updated').textContent = 'Latest ' + (combined ? 'comparison' : 'source update') + ' · ' + dateLabel(at, true) + ' (UTC+8)';
    renderPapers();
    paint();
}

function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'xiaobo-wang-citations-' + name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function share() {
    const image = document.createElement('canvas');
    image.width = 1200;
    image.height = 630;
    const ctx = image.getContext('2d');
    const last = points.at(-1);
    const provider = buttons.find(btn => btn.dataset.source === source).textContent;
    ctx.fillStyle = '#fefdfc';
    ctx.fillRect(0, 0, image.width, image.height);
    ctx.fillStyle = '#2d2b29';
    ctx.font = '500 32px sans-serif';
    ctx.fillText('Xiaobo Wang', 66, 74);
    ctx.textAlign = 'right';
    ctx.font = '23px sans-serif';
    ctx.fillText(provider + (source === 'combined' ? ' · estimate' : ''), 1134, 74);
    ctx.textAlign = 'left';
    ctx.font = '500 56px sans-serif';
    ctx.fillText(last[source] + ' citations', 66, 166);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = '#805942';
    ctx.fillText('Change  ' + byId('change').textContent + '     h-index  ' + byId('h-index').textContent +
        '     i10-index  ' + byId('i10-index').textContent, 66, 218);
    ctx.save();
    ctx.translate(58, 240);
    ctx.scale(1.65, 1.65);
    drawTrend(ctx, 660, 162, points.length - 1, {
        ink: '#2d2b29', rule: '#dfddda', link: '#805942', background: '#fefdfc', muted: '#625e5b'
    });
    ctx.restore();
    ctx.font = '21px sans-serif';
    ctx.fillStyle = '#625e5b';
    const top = rows.find(row => row.change > 0) || rows[0];
    if (top) {
        const label = top.change > 0 ? signed(top.change) : top.total + ' citations';
        ctx.fillText(label + '  ·  ' + top.title, 66, 553, 1068);
    }
    ctx.fillText('xiaobowang.com', 66, 592);
    if (source === 'combined' && last.partial?.length) ctx.fillText('Partial coverage', 920, 592);
    image.toBlob(blob => download(blob, source + '-' + dateKey(last.at) + '.png'));
}

async function load() {
    byId('retry').hidden = true;
    byId('status').hidden = false;
    byId('status').textContent = 'Loading citation history…';
    try {
        const response = await fetch(historyUrl + '?t=' + Date.now(), {cache: 'no-store', signal: AbortSignal.timeout(15000)});
        if (!response.ok) throw new Error('Could not fetch citation data');
        data = await response.json();
        const latest = data.history.at(-1);
        if (!latest || data.version !== 1) throw new Error('Invalid history');
        source = (latest.semanticScholar ?? -1) > (latest.googleScholar ?? -1) ? 'semanticScholar' : 'googleScholar';
        baseline = readBaseline();
        document.querySelector('option[value="saved"]').disabled = !baseline;
        byId('start').value = dateKey(data.history[0].at);
        byId('end').value = dateKey(latest.at);
        for (const input of [byId('start'), byId('end')]) {
            input.min = dateKey(data.history[0].at);
            input.max = dateKey(latest.at);
        }
        byId('report').hidden = false;
        document.querySelector('.exports').hidden = false;
        byId('status').hidden = true;
        render();
    } catch (error) {
        byId('report').hidden = true;
        document.querySelector('.exports').hidden = true;
        byId('status').hidden = false;
        byId('status').textContent = 'Citation history is temporarily unavailable.';
        byId('retry').hidden = false;
    }
}

for (const btn of buttons) btn.addEventListener('click', () => { source = btn.dataset.source; render(); });
for (const id of ['start', 'end', 'period']) byId(id).addEventListener('change', render);
byId('scrubber').addEventListener('input', paint);
// The graph is scaled by time, while keyboard navigation steps through snapshots.
function inspectPoint(event) {
    if (!points.length) return;
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - box.left - 42) / (box.width - 54)));
    const start = Date.parse(points[0].at);
    const target = start + fraction * (Date.parse(points.at(-1).at) - start);
    let nearest = 0;
    for (let i = 1; i < points.length; i++) {
        if (Math.abs(Date.parse(points[i].at) - target) < Math.abs(Date.parse(points[nearest].at) - target)) nearest = i;
    }
    event.currentTarget.value = nearest;
    paint();
}
byId('scrubber').addEventListener('pointerdown', event => {
    event.preventDefault();
    event.currentTarget.focus({preventScroll: true});
    event.currentTarget.setPointerCapture(event.pointerId);
    inspectPoint(event);
});
byId('scrubber').addEventListener('pointermove', event => {
    if (event.buttons) inspectPoint(event);
});
byId('baseline').addEventListener('click', () => {
    baseline = points[Number(byId('scrubber').value)].at;
    try { localStorage.setItem('citation-baseline', baseline); } catch { /* Session only. */ }
    document.querySelector('option[value="saved"]').disabled = false;
    byId('period').value = 'saved';
    render();
});
byId('share').addEventListener('click', share);
byId('export').addEventListener('click', () => download(
    new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}), 'history.json'
));
byId('retry').addEventListener('click', load);
new ResizeObserver(paint).observe(byId('chart'));
new MutationObserver(paint).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
window.addEventListener('pageshow', event => { if (event.persisted) load(); });
window.addEventListener('pagehide', () => { byId('report').hidden = true; document.querySelector('.exports').hidden = true; });
load();
