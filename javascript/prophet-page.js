// Shared script for prophet pages (search, filters, and view tabs).
// Load at the end of <body> so the elements below exist when it runs.

const searchBar = document.getElementById('searchBar');
const callingFilter = document.getElementById('callingFilter');
const typeFilter = document.getElementById('typeFilter');
const teachingCount = document.getElementById('teachingCount');
const leftColumn = document.querySelector('.teachings-left');
const rightColumn = document.querySelector('.teachings-right');

// Remember every tile in its original order (left column first, then right)
const tiles = [
    ...leftColumn.querySelectorAll('.teaching-tile'),
    ...rightColumn.querySelectorAll('.teaching-tile')
];

function filterTeachings() {
    const search = searchBar.value.toLowerCase().trim();
    const calling = callingFilter.value;
    const type = typeFilter.value;
    const visibleTiles = [];

    tiles.forEach(tile => {
        const tileText = tile.textContent.toLowerCase();
        const matchesSearch = search === '' || tileText.includes(search);
        const matchesCalling = calling === 'all' || (tile.dataset.calling || '') === calling;
        const matchesType = type === 'all' || (tile.dataset.type || '') === type;

        if (matchesSearch && matchesCalling && matchesType) {
            tile.style.display = '';
            visibleTiles.push(tile);
        } else {
            tile.style.display = 'none';
            leftColumn.appendChild(tile); // park hidden tiles out of the way
        }
    });

    // Split the visible tiles evenly so both columns fill in from the top
    const half = Math.ceil(visibleTiles.length / 2);
    visibleTiles.forEach((tile, i) => {
        (i < half ? leftColumn : rightColumn).appendChild(tile);
    });

    teachingCount.textContent = 'Showing ' + visibleTiles.length + ' of ' + tiles.length + ' teachings';
}

searchBar.addEventListener('input', filterTeachings);
callingFilter.addEventListener('change', filterTeachings);
typeFilter.addEventListener('change', filterTeachings);
filterTeachings();

// ===== View tabs =====
// Only wired up on pages that have the tab buttons (older pages skip this).
const pageLayout = document.querySelector('.page-layout');
const filtersBox = document.getElementById('filters');
const tabButtons = document.querySelectorAll('.view-tabs button');

function setView(view) {
    pageLayout.dataset.view = view;
    tabButtons.forEach(b => b.setAttribute('aria-selected', b.dataset.view === view ? 'true' : 'false'));
    // Search/filters only apply to teachings
    const showFilters = view !== 'bio';
    if (filtersBox) filtersBox.style.display = showFilters ? '' : 'none';
    teachingCount.style.display = showFilters ? '' : 'none';
}

if (pageLayout && tabButtons.length) {
    tabButtons.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    setView('all');
}

// Left/right arrow keys go to the previous/next prophet
document.addEventListener('keydown', (e) => {
    // Don't hijack arrows while typing in the search bar or using a dropdown
    const tag = document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    // Leave browser shortcuts alone (e.g. Alt+Left = back)
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

    if (e.key === 'ArrowLeft') {
        document.querySelector('.page-arrow-prev')?.click();
    } else if (e.key === 'ArrowRight') {
        document.querySelector('.page-arrow-next')?.click();
    }
});




// Sort menu and extra filters for the teachings list. Paste at the bottom of prophet-page.js.
(function () {
    const filters = document.getElementById("filters");
    const list = document.querySelector(".teachings-right");
    if (!filters || !list) return;

    const menu = document.createElement("select");
    menu.id = "sortOrder";
    menu.setAttribute("aria-label", "Sort teachings");
    menu.innerHTML =
        '<option value="newest">Most Recent First</option>' +
        '<option value="oldest">Oldest First</option>' +
        '<option value="title">Title (A-Z)</option>';
    filters.appendChild(menu);

    const months = ["january", "february", "march", "april", "may", "june", "july",
                    "august", "september", "october", "november", "december"];
    const text = (tile, part) => (tile.querySelector(part)?.textContent || "").trim();

    // "2026-O" becomes 202610. A plain "2026" uses a month from the reference line, if any.
    function dateKey(tile) {
        const year = text(tile, ".year");
        let month = /-A$/i.test(year) ? 4 : /-O$/i.test(year) ? 10 : 0;
        if (!month) {
            const found = text(tile, ".teaching-type").toLowerCase()
                .match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/);
            if (found) month = months.findIndex(m => m.startsWith(found[1])) + 1;
        }
        return (parseInt(year, 10) || 0) * 100 + month;
    }

    function sortTiles() {
        const tiles = [...document.querySelectorAll(".page-layout .teaching-tile")];
        tiles.sort((a, b) => {
            if (menu.value === "title") return text(a, ".title").localeCompare(text(b, ".title"));
            const difference = dateKey(a) - dateKey(b);
            return menu.value === "oldest" ? difference : -difference;
        });
        tiles.forEach(tile => list.appendChild(tile));
    }

    // Extra filters. They hide tiles with their own class, so they stack with the existing filters.
    const style = document.createElement("style");
    style.textContent = ".teaching-tile.extra-hidden { display: none !important; }";
    document.head.appendChild(style);

    const allTiles = [...document.querySelectorAll(".page-layout .teaching-tile")];
    const unique = values => [...new Set(values.filter(Boolean))].sort();
    const decadeOf = tile => {
        const year = parseInt(text(tile, ".year"), 10);
        return year ? String(Math.floor(year / 10) * 10) : "";
    };
    const sessionOf = tile => (text(tile, ".year").match(/-([AO])$/i)?.[1] || "").toUpperCase();
    const sourcesOf = tile => [...tile.querySelectorAll(".sources a")]
        .map(a => a.textContent.trim()).filter(Boolean);

    function addSelect(id, label, options) {
        const select = document.createElement("select");
        select.id = id;
        select.setAttribute("aria-label", label);
        select.add(new Option(label, "all"));
        options.forEach(([value, name]) => select.add(new Option(name, value)));
        filters.appendChild(select);
        return select;
    }

    const decade = addSelect("decadeFilter", "All Decades",
        unique(allTiles.map(decadeOf)).reverse().map(d => [d, d + "s"]));
    const session = addSelect("sessionFilter", "All Sessions",
        [["A", "April Conference"], ["O", "October Conference"]]);
    const source = addSelect("sourceFilter", "All Sources",
        unique(allTiles.flatMap(sourcesOf)).map(name => [name, name]));

    const clear = document.createElement("button");
    clear.type = "button";
    clear.textContent = "Clear Filters";
    filters.appendChild(clear);

    function updateCount() {
        const count = document.getElementById("teachingCount");
        if (!count) return;
        const shown = allTiles.filter(t => getComputedStyle(t).display !== "none").length;
        count.textContent = shown + (shown === 1 ? " teaching" : " teachings");
    }

    function applyExtra() {
        allTiles.forEach(tile => {
            const match =
                (decade.value === "all" || decadeOf(tile) === decade.value) &&
                (session.value === "all" || sessionOf(tile) === session.value) &&
                (source.value === "all" || sourcesOf(tile).includes(source.value));
            tile.classList.toggle("extra-hidden", !match);
        });
    }

    [decade, session, source].forEach(select => select.addEventListener("change", applyExtra));

    // Recount after any filter changes, once the existing script has done its part.
    ["input", "change", "keyup"].forEach(type =>
        filters.addEventListener(type, () => setTimeout(updateCount, 0)));

    clear.addEventListener("click", () => {
        filters.querySelectorAll("input, select").forEach(control => {
            if (control === menu) return;
            if (control.tagName === "SELECT") control.selectedIndex = 0;
            else control.value = "";
            ["input", "keyup", "change"].forEach(type =>
                control.dispatchEvent(new Event(type, { bubbles: true })));
        });
    });

    menu.addEventListener("change", sortTiles);
    sortTiles();
})();
