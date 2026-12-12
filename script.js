
// 1. Google Sheets Links

const playersURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQP5mkhZFf9cxVUVxG76qZaCYpuDCBUVFR4lzozIBVRGIPCJR_iURp5jGCImdKSRpfQbCvsESa7muI1/pub?gid=0&single=true&output=csv";

const eventsURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQP5mkhZFf9cxVUVxG76qZaCYpuDCBUVFR4lzozIBVRGIPCJR_iURp5jGCImdKSRpfQbCvsESa7muI1/pub?gid=1172386682&single=true&output=csv";

let players = [];
let events = [];

let playersLoaded = false;
let eventsLoaded = false;


// 2. Fetch Spreadsheet Data

async function loadCSV(url) {

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load spreadsheet.");
    }

    const csv = await response.text();

    const result = Papa.parse(csv, {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: header => header.trim().toLowerCase()
    });

    if (result.errors.length) {
        console.warn(result.errors);
    }

    return result.data;
}


// 3. Calculate Win Percentage

function winRate(wins, played) {

    return played === 0 ? 0 : (wins / played) * 100;

}


// 4. Load Players


// 4. Load Players

async function loadPlayers() {

    const data = await loadCSV(playersURL);

    players = data.map(row => ({

        id: String(row["player id"] || "").trim(),

        name: String(
            row["player name"] || row.name || ""
        ).trim(),

        gender: String(row.gender || "")
            .trim().toLowerCase(),

        category: String(row.category || "")
            .trim().toUpperCase(),

        rating: String(row.rating ?? "").trim() === ""
            ? NaN : Number(row.rating),

        played: String(row.played ?? "").trim() === ""
            ? NaN : Number(row.played),

        wins: String(row.wins ?? "").trim() === ""
            ? NaN : Number(row.wins)

    })).filter(player =>

        player.name &&
        Number.isFinite(player.rating) &&
        Number.isInteger(player.played) &&
        Number.isInteger(player.wins) &&
        player.played >= 0 &&
        player.wins >= 0 &&
        player.wins <= player.played

    );

    playersLoaded = true;

    updateRanks();
    displayPodium();
    filterPlayers();
    updateHome();

}



// 5. Calculate Rankings

function updateRanks() {

    players.sort((a, b) => b.rating - a.rating);

    for (let i = 0; i < players.length; i++) {

        players[i].rank = i + 1;

    }
}


// 6. Display Leaderboard

function displayPlayers(list) {

    const table = document.querySelector("#leaderboard tbody");

    if (!table) return;

    table.innerHTML = "";

    for (let player of list) {

        const row = table.insertRow();

        const genderName =
            player.gender.charAt(0).toUpperCase()
            + player.gender.slice(1);

        row.insertCell().textContent = player.rank;
        row.insertCell().textContent = player.name;
        row.insertCell().textContent = genderName;
        row.insertCell().textContent = player.category;
        row.insertCell().textContent = player.played;
        row.insertCell().textContent = player.wins;

        row.insertCell().textContent =
            player.played - player.wins;

        row.insertCell().textContent =
            winRate(player.wins, player.played)
                .toFixed(1) + "%";

        row.insertCell().textContent = player.rating;

    }

    if (list.length === 0) {

        table.innerHTML =
            '<tr><td colspan="9">No players found.</td></tr>';

    }
}


// 7. Search, Filter and Sort

const search = document.getElementById("player-search");
const gender = document.getElementById("gender");
const category = document.getElementById("category");
const sort = document.getElementById("sort");


function filterPlayers() {

    if (!search || !gender || !category || !sort) return;

    const searchText = search.value.toLowerCase().trim();

    const result = players.filter(player => {

        const nameMatch =
            player.name.toLowerCase().includes(searchText);

        const genderMatch =
            gender.value === "all" ||
            player.gender === gender.value;

        const categoryMatch =
            category.value === "all" ||
            player.category === category.value;

        return nameMatch && genderMatch && categoryMatch;

    });


    if (sort.value === "rating") {

        result.sort((a, b) => b.rating - a.rating);

    } else if (sort.value === "wins") {

        result.sort((a, b) => b.wins - a.wins);

    } else if (sort.value === "played") {

        result.sort((a, b) => b.played - a.played);

    } else if (sort.value === "winrate") {

        result.sort((a, b) =>

            winRate(b.wins, b.played) -
            winRate(a.wins, a.played)

        );

    }

    displayPlayers(result);

}


search?.addEventListener("input", filterPlayers);
gender?.addEventListener("change", filterPlayers);
category?.addEventListener("change", filterPlayers);
sort?.addEventListener("change", filterPlayers);


// 8. Top Three Players

function displayPodium() {

    for (let rank = 1; rank <= 3; rank++) {

        const card =
            document.querySelector("#podium .rank-" + rank);

        if (!card) continue;

        const player = players[rank - 1];

        card.hidden = !player;

        if (!player) continue;

        card.querySelector("h3").textContent =
            "Rank " + player.rank;

        card.querySelector("h2").textContent =
            player.name;

        card.querySelector("p").textContent =
            player.rating + " Rating Points";

    }
}


// 9. Load Upcoming Tournaments

async function loadEvents() {

    const data = await loadCSV(eventsURL);

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    events = data.map(row => ({

        name: String(row.name || "").trim(),

        date: String(row.date || "").trim(),

        venue: String(row.venue || "").trim(),

        link: String(row["registration link"] || "").trim()

    })).filter(event =>

        event.name &&
        /^\d{4}-\d{2}-\d{2}$/.test(event.date) &&
        new Date(event.date + "T00:00:00") >= today

    );

    events.sort((a, b) => a.date.localeCompare(b.date));

    eventsLoaded = true;

    displayEvents();
    updateHome();

}


// 10. Create Tournament Card

function createEventCard(event) {

    const card = document.createElement("article");

    card.className = "event-card";


    const name = document.createElement("h2");

    name.textContent = event.name;


    const date = document.createElement("p");

    date.textContent = "Date: " +

        new Date(event.date + "T00:00:00")
            .toLocaleDateString("en-GB", {

                day: "numeric",
                month: "long",
                year: "numeric"

            });


    const venue = document.createElement("p");

    venue.textContent = "Venue: " + event.venue;


    card.append(name, date, venue);


    if (/^https?:\/\//i.test(event.link)) {

        const link = document.createElement("a");

        link.href = event.link;
        link.textContent = "Register Now";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        card.appendChild(link);

    } else {

        const message = document.createElement("p");

        message.textContent =
            "Registration not available yet.";

        card.appendChild(message);

    }

    return card;

}


// 11. Display Tournaments

function displayEvents() {

    const container =
        document.getElementById("upcoming-events");

    if (!container) return;

    container.innerHTML = "";

    for (let event of events) {

        container.appendChild(createEventCard(event));

    }

    if (events.length === 0) {

        const message = document.createElement("p");

        message.textContent = "No upcoming tournaments.";

        container.appendChild(message);

    }
}


// 12. Update Homepage

function updateHome() {

    const totalPlayers =
        document.getElementById("total-players");

    const totalEvents =
        document.getElementById("total-events");

    const topRating =
        document.getElementById("top-rating");

    const topPlayer =
        document.getElementById("top-player");


    if (playersLoaded) {

        if (totalPlayers) {

            totalPlayers.textContent = players.length;

        }

        if (topRating) {

            topRating.textContent =
                players[0]?.rating ?? "--";

        }

        if (topPlayer) {

            topPlayer.textContent =
                players[0]?.name ?? "--";

        }


        const homeTable =
            document.querySelector("#home-leaderboard tbody");

        if (homeTable) {

            homeTable.innerHTML = "";

            for (let player of players.slice(0, 3)) {

                const row = homeTable.insertRow();

                row.insertCell().textContent = player.rank;
                row.insertCell().textContent = player.name;
                row.insertCell().textContent = player.rating;

            }

            if (players.length === 0) {

                homeTable.innerHTML =
                    '<tr><td colspan="3">No players found.</td></tr>';

            }
        }
    }


    if (eventsLoaded) {

        if (totalEvents) {

            totalEvents.textContent = events.length;

        }

        const homeEvents =
            document.getElementById("home-events");

        if (homeEvents) {

            homeEvents.innerHTML = "";

            if (events.length > 0) {

                homeEvents.appendChild(
                    createEventCard(events[0])
                );

            } else {

                homeEvents.textContent =
                    "No upcoming tournaments.";

            }
        }
    }
}


// 13. Mobile Navigation

const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");


function closeMenu() {

    if (!menuToggle || !navMenu) return;

    navMenu.classList.remove("open");

    menuToggle.textContent = "☰";

    menuToggle.setAttribute("aria-expanded", "false");

}


if (menuToggle && navMenu) {

    menuToggle.addEventListener("click", () => {

        const isOpen = navMenu.classList.toggle("open");

        menuToggle.textContent = isOpen ? "✕" : "☰";

        menuToggle.setAttribute("aria-expanded", isOpen);

    });


    // Close when a navigation link is clicked

    navMenu.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", closeMenu);

    });


    // Close when clicking outside the menu

    document.addEventListener("click", event => {

        if (!navMenu.contains(event.target) &&
            !menuToggle.contains(event.target)) {

            closeMenu();

        }
    });


    // Close when Escape is pressed

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" &&
            navMenu.classList.contains("open")) {

            closeMenu();

            menuToggle.focus();

        }
    });


    // Reset menu when switching to desktop

    window.addEventListener("resize", () => {

        if (window.innerWidth > 768) {

            closeMenu();

        }
    });

}


// 14. Start Website

loadPlayers().catch(error => {

    console.error("Player loading error:", error);

    const table =
        document.querySelector("#leaderboard tbody");

    const homeTable =
        document.querySelector("#home-leaderboard tbody");

    if (table) {

        table.innerHTML =
            '<tr><td colspan="9">Unable to load players.</td></tr>';

    }

    if (homeTable) {

        homeTable.innerHTML =
            '<tr><td colspan="3">Unable to load players.</td></tr>';

    }
});


loadEvents().catch(error => {

    console.error("Event loading error:", error);

    const container =
        document.getElementById("upcoming-events");

    const homeEvents =
        document.getElementById("home-events");

    if (container) {

        container.textContent =
            "Unable to load tournaments.";

    }

    if (homeEvents) {

        homeEvents.textContent =
            "Unable to load tournaments.";

    }
});
