const fileInput = document.getElementById("fileInput");
const errorMessage = document.getElementById("errorMessage");
const departmentFilter = document.getElementById("departmentFilter");
const levelFilter = document.getElementById("levelFilter");
const creditsFilter = document.getElementById("creditsFilter");
const instructorFilter = document.getElementById("instructorFilter");
const sortSelect = document.getElementById("sortSelect");
const courseList = document.getElementById("courseList");
const courseDetails = document.getElementById("courseDetails");

let allCourses = [];

function showError(message) {
    errorMessage.textContent = message;
}

function clearError() {
    errorMessage.textContent = "";
}

// Resets the page to its empty state: no courses, an empty list, the details placeholder,
// filters with only "All", and sort set back to "none".
function clearCourses() {
    allCourses = [];
    renderCourseList([]);
    showDetailsPlaceholder();
    populateFilters();
    sortSelect.value = "none";
}

// Resets the page with clearCourses before showing the error, so a failed load
// doesn't leave old courses on screen.
function showLoadError(message) {
    clearCourses();
    showError(message);
}

// Runs when a file is picked. Reads it as text and hands the contents to loadCourses,
// or shows an error if it can't be read. Does nothing if no file was chosen.
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) { return; }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
        loadCourses(reader.result);
    });

    reader.addEventListener("error", () => {
        showLoadError("Error!!! Not correct file?");
    });

    reader.readAsText(file);
}

// Parses the file text into Course objects, skipping invalid entries and repeated IDs,
// then shows them with the details panel, filters and sort reset. If the file is
// empty, not JSON, not an array, or has no valid courses, it shows an error instead.
function loadCourses(fileText) {
    clearError();
    if (fileText.trim() === "") {
        showLoadError("File is empty, please enter an actual file.");
        return;
    }

    let parsedData;
    try {
        parsedData = JSON.parse(fileText);
    } catch {
        showLoadError("Invalid JSON file format.");
        return;
    }

    if (!Array.isArray(parsedData)) {
        showLoadError("This item is not actually a list, please enter a list.");
        return;
    }

    const courses = removeDuplicateCourses(
        parsedData.filter(Course.isValidData).map((data) => new Course(data))
    );

    if (courses.length === 0) {
        showLoadError("You don't have any courses, please add some");
        return;
    }

    allCourses = courses;
    showDetailsPlaceholder();
    sortSelect.value = "none";
    populateFilters();
    updateCourseList();
}

// Makes an <li> that reads "ID: Title" and shows that course's details when clicked.
function createCourseListItem(course) {
    const listItem = document.createElement("li");
    listItem.textContent = `${course.id}: ${course.title}`;
    listItem.addEventListener("click", () => showCourseDetails(course));
    return listItem;
}

function renderCourseList(courses) {
    courseList.innerHTML = "";

    courses.forEach((course) => {
        courseList.append(createCourseListItem(course));
    });
}

function showCourseDetails(course) {
    courseDetails.innerHTML = course.getDetailsHTML();
}

function showDetailsPlaceholder() {
    courseDetails.textContent = "Please select a course to see its details.";
}

// Returns each distinct value of a course property (e.g. "department") across all
// courses, leaving out nulls. Used to fill the filter dropdowns.
function getUniqueValues(propertyName) {
    const values = allCourses.map((course) => course[propertyName]);
    const uniqueValues = [...new Set(values)];
    return uniqueValues.filter((value) => value !== null);
}

// Replaces the dropdown's options with "All" followed by one option per value.
function fillSelect(selectElement, values) {
    selectElement.innerHTML = '<option value="all">All</option>';
    values.forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        selectElement.append(option);
    });
}

// Rebuilds the four filter dropdowns from the loaded courses (text A-Z, numbers low
// to high). Since the options get replaced, every filter also goes back to "All".
function populateFilters() {
    fillSelect(departmentFilter, getUniqueValues("department").sort());
    fillSelect(levelFilter, getUniqueValues("level").sort((a, b) => a - b));
    fillSelect(creditsFilter, getUniqueValues("credits").sort((a, b) => a - b));
    fillSelect(instructorFilter, getUniqueValues("instructor").sort());
}

// True if the dropdown is on "All" or its value matches the course's value.
// courseValue goes through String() because <select> values are always strings.
function matchesFilter(selectedValue, courseValue) {
    return selectedValue === "all" || selectedValue === String(courseValue);
}

function courseMatchesFilters(course) {
    return (
        matchesFilter(departmentFilter.value, course.department) &&
        matchesFilter(levelFilter.value, course.level) &&
        matchesFilter(creditsFilter.value, course.credits) &&
        matchesFilter(instructorFilter.value, course.instructor)
    );
}

// Redraws the list using whatever the filter and sort dropdowns are currently set to.
function updateCourseList() {
    const matchingCourses = allCourses.filter(courseMatchesFilters);
    renderCourseList(sortCourses(matchingCourses, sortSelect.value));
}

// Comparator for sorting by semester. direction is 1 for oldest first, -1 for newest
// first. Courses with no semester always end up last, whichever direction is used.
function compareSemesters(courseA, courseB, direction) {
    const valueA = courseA.getSemesterSortValue();
    const valueB = courseB.getSemesterSortValue();
    if (valueA === null && valueB === null) { return 0; }
    if (valueA === null) { return 1; }
    if (valueB === null) { return -1; }
    return (valueA - valueB) * direction;
}

// Sorts the courses in place by the chosen sort option and returns them.
// "none" (or any unknown option) leaves the order as is.
function sortCourses(courses, sortOption) {
    switch (sortOption) {
        case "id-asc":
            return courses.sort((a, b) => a.id.localeCompare(b.id));
        case "id-desc":
            return courses.sort((a, b) => b.id.localeCompare(a.id));
        case "title-asc":
            return courses.sort((a, b) => a.title.localeCompare(b.title));
        case "title-desc":
            return courses.sort((a, b) => b.title.localeCompare(a.title));
        case "semester-asc":
            return courses.sort((a, b) => compareSemesters(a, b, 1));
        case "semester-desc":
            return courses.sort((a, b) => compareSemesters(a, b, -1));
        default:
            return courses;
    }
}

// Keeps the first course for each ID and drops any later ones with the same ID.
function removeDuplicateCourses(courses) {
    const seenIds = new Set();
    return courses.filter((course) => {
        if (seenIds.has(course.id)) {
            return false;
        }
        seenIds.add(course.id);
        return true;
    });
}

fileInput.addEventListener("change", handleFileSelect);
departmentFilter.addEventListener("change", updateCourseList);
levelFilter.addEventListener("change", updateCourseList);
creditsFilter.addEventListener("change", updateCourseList);
instructorFilter.addEventListener("change", updateCourseList);
sortSelect.addEventListener("change", updateCourseList);
