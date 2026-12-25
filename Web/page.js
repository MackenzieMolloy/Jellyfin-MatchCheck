const norm = s => (s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();

const junk = /\b(2160p|1080p|720p|480p|bluray|blu ray|brrip|bdrip|web ?dl|webrip|hdtv|dvdrip|remux|x26[45]|h ?26[45]|hevc)\b.*$/i;
const episodeTag = /\bs(\d{1,2})[ ._-]*e(\d{1,3})|\b(\d{1,2})x(\d{2,3})\b/i;

function parse(name) {
    const clean = name.replace(/[[{][^\]}]*[\]}]/g, ' ').replace(/[._]/g, ' ').replace(junk, '');
    const years = [...clean.matchAll(/\b(19|20)\d\d\b/g)];
    const year = years.filter(m => m.index > 0).pop();
    return { title: norm(year ? clean.slice(0, year.index) : clean), full: norm(clean), year: year && +year[0] };
}

function similar(p, title) {
    const t = norm(title);
    if (!p.title || !t) return false;
    if (p.title.replace(/ /g, '') === t.replace(/ /g, '')) return true;
    const a = new Set(p.title.split(' ')), b = new Set(t.split(' '));
    return 2 * [...a].filter(w => b.has(w)).length / (a.size + b.size) >= 0.7;
}

function reasons(item, series) {
    const parts = item.Path.split(/[\\/]/);
    const file = parts.pop().replace(/\.[^.]+$/, '');
    let folder = parts.pop() || '';
    const episode = item.Type === 'Episode';
    if (episode && /^(season|series|specials|s\d+$)/i.test(folder)) folder = parts.pop() || '';

    const tag = episode && file.match(episodeTag);
    const names = [parse(folder)];
    if (!episode) names.push(parse(file));
    else if (tag && tag.index > 0) names.push(parse(file.slice(0, tag.index)));

    const matched = episode ? series : item;
    const titles = [episode ? item.SeriesName : item.Name, matched?.OriginalTitle].filter(Boolean);
    const out = [];

    // An ID written in the path is the strongest evidence
    const id = item.Path.match(/(tmdb|imdb|tvdb)(?:id)?[-=](tt\d+|\d+)/i);
    const ids = matched?.ProviderIds || {};
    const actual = id && Object.entries(ids).find(([k]) => k.toLowerCase() === id[1].toLowerCase())?.[1];
    if (actual && actual !== id[2]) out.push(`Path says ${id[1]} ${id[2]}, matched to ${actual}`);
    if (actual === id?.[2] && actual) return out;

    if (!names.some(n => titles.some(t => similar(n, t)))) out.push('Title differs from the file and folder name');
    const year = names.map(n => n.year).find(Boolean);
    const inTitle = titles.some(t => norm(t).includes(String(year)));
    if (year && !inTitle && matched?.ProductionYear && Math.abs(year - matched.ProductionYear) > 1) {
        out.push(`Year in name is ${year}, match is ${matched.ProductionYear}`);
    }
    if (tag) {
        const s = +(tag[1] ?? tag[3]), e = +(tag[2] ?? tag[4]);
        if (s !== item.ParentIndexNumber || e !== item.IndexNumber) out.push('Season or episode number differs');
    }
    return out;
}

async function fetchAll(types, onProgress) {
    const all = [];
    for (let start = 0; ; start += 1000) {
        const page = await ApiClient.getJSON(ApiClient.getUrl('Items', {
            userId: ApiClient.getCurrentUserId(), recursive: true, includeItemTypes: types,
            fields: 'Path,ProviderIds,OriginalTitle', startIndex: start, limit: 1000
        }));
        all.push(...page.Items);
        onProgress(all.length);
        if (page.Items.length < 1000) return all;
    }
}

export default function (view) {
    const $ = s => view.querySelector(s);
    let rows = [], loaded = false, timer;

    function el(tag, text, parent) {
        const node = document.createElement(tag);
        node.textContent = text;
        parent.appendChild(node);
        return node;
    }

    function render() {
        if (!loaded) return;
        const words = $('#mcSearch').value.toLowerCase().split(/\s+/).filter(Boolean);
        const only = $('#mcSus').checked;
        const hits = rows.filter(r => (!only || r.why.length) && words.every(w => r.path.includes(w)));
        const box = $('#mcResults');
        box.textContent = '';
        $('#mcStatus').textContent = `${hits.length} of ${rows.length} files` +
            (hits.length > 200 ? ', showing the first 200. Type more to narrow it down.' : '');
        for (const { item, why } of hits.slice(0, 200)) {
            const card = el('div', '', box);
            card.style.cssText = 'padding:.8em 0;border-top:1px solid #8884;overflow-wrap:anywhere';
            el('div', item.Path, card).style.opacity = '.7';
            const label = item.Type === 'Episode'
                ? `${item.SeriesName} S${item.ParentIndexNumber ?? '?'}E${item.IndexNumber ?? '?'}: ${item.Name}`
                : `${item.Name} (${item.ProductionYear ?? 'no year'})`;
            const link = el('a', `${item.Type}: ${label}`, el('div', '', card));
            link.className = 'button-link';
            link.href = `#/details?id=${item.Type === 'Episode' ? item.SeriesId : item.Id}&serverId=${ApiClient.serverId()}`;
            if (why.length) el('div', '⚠ ' + why.join('. '), card).style.color = '#e5a00d';
        }
    }

    async function load() {
        loaded = false;
        const progress = n => { $('#mcStatus').textContent = `Loading library: ${n} items`; };
        try {
            const series = new Map((await fetchAll('Series', progress)).map(s => [s.Id, s]));
            const items = await fetchAll('Movie,Episode', progress);
            rows = items.filter(i => i.Path).map(item => ({
                item, path: item.Path.toLowerCase(), why: reasons(item, series.get(item.SeriesId))
            }));
            loaded = true;
            render();
        } catch (err) {
            console.error(err);
            $('#mcStatus').textContent = 'Could not load the library. Reload the page, and check the server log if it fails again.';
        }
    }

    $('#mcSearch').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 250); });
    $('#mcSus').addEventListener('change', render);
    view.addEventListener('viewshow', load);
}
