const MISSING_TEXT = "Not Listed";
const SEASONS = ["Winter", "Spring", "Summer", "Fall"];

// Returns the value trimmed, or "Not Listed" if it's missing, blank, or not a string.
function cleanText(value) {
    if (typeof value === "string" && value.trim() !== "") { return value.trim(); }
    return MISSING_TEXT;
}

// Returns a finite number (numeric strings like "3" are converted), otherwise null.
function cleanNumber(value) {
    if (typeof value === "number" && Number.isFinite(value)) { return value; }
    if (typeof value === "string" && value.trim() !== "") {
        const parsedNumber = Number(value);
        if (Number.isFinite(parsedNumber)) { return parsedNumber; }
    }
    return null;
}

// Keeps the semester only if it looks like "Fall 2026": a season from SEASONS (same
// capitalization) and a 4-digit year. Anything else becomes null.
function cleanSemester(value) {
    if (typeof value !== "string") { return null; }
    const parts = value.trim().split(" ");
    if (parts.length !== 2) { return null; }
    const [season, year] = parts;
    if (SEASONS.includes(season) && /^\d{4}$/.test(year)) { return `${season} ${year}`; }
    return null;
}

class Course {
    #id;
    #title;
    #department;
    #level;
    #credits;
    #instructor;
    #description;
    #semester;

    // Cleans each field from the raw JSON object. Invalid or missing text becomes
    // "Not Listed", and invalid or missing numbers and semesters become null.
    constructor(data) {
        this.#id = cleanText(data.id);
        this.#title = cleanText(data.title);
        this.#department = cleanText(data.department);
        this.#level = cleanNumber(data.level);
        this.#credits = cleanNumber(data.credits);
        this.#instructor = cleanText(data.instructor);
        this.#description = cleanText(data.description);
        this.#semester = cleanSemester(data.semester);
    }

    get id() {
        return this.#id;
    }

    get title() {
        return this.#title;
    }

    get department() {
        return this.#department;
    }

    get level() {
        return this.#level;
    }

    get credits() {
        return this.#credits;
    }

    get instructor() {
        return this.#instructor;
    }

    get description() {
        return this.#description;
    }

    get semester() {
        return this.#semester;
    }

    // Checks if a raw JSON entry can become a Course: it has to be an object (not null
    // or an array) with a non-empty string id. All the other fields are optional.
    static isValidData(data) {
        return (
            typeof data === "object" &&
            data !== null &&
            !Array.isArray(data) &&
            typeof data.id === "string" &&
            data.id.trim() !== ""
        );
    }

    // Turns the semester into a sortable number: year * 10 + the season's index in SEASONS
    // (Winter 2026 = 20260, Fall 2026 = 20263). Returns null if there's no semester.
    getSemesterSortValue() {
        if (this.#semester === null) { return null; }
        const [season, year] = this.#semester.split(" ");
        return Number(year) * 10 + SEASONS.indexOf(season);
    }

    // HTML for the details panel. Level, credits and semester can be null, so they fall
    // back to "Not Listed" here (the text fields already got it from cleanText).
    getDetailsHTML() {
        return `
        <h3>${this.#id}</h3>
        <p><strong>Title:</strong> ${this.#title}</p>
        <p><strong>Department:</strong> ${this.#department}</p>
        <p><strong>Level:</strong> ${this.#level ?? MISSING_TEXT}</p>
        <p><strong>Credits:</strong> ${this.#credits ?? MISSING_TEXT}</p>
        <p><strong>Instructor:</strong> ${this.#instructor}</p>
        <p><strong>Semester:</strong> ${this.#semester ?? MISSING_TEXT}</p>
        <p><strong>Description:</strong> ${this.#description}</p>
        `;
    }
}
