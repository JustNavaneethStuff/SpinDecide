const searchInput = document.getElementById("help-search");
const scrollArea = document.getElementById("help-scroll");
const sections = document.querySelectorAll(".help-section");
const noResults = document.getElementById("help-no-results");

function filterHelp() {
  const query = searchInput.value;
  let visibleCount = 0;

  sections.forEach((section) => {
    const matches = matchesQuery(section.textContent, query);
    section.classList.toggle("hidden", !matches);
    if (matches) visibleCount += 1;
  });

  const hasQuery = query.trim().length > 0;
  noResults.classList.toggle("hidden", !hasQuery || visibleCount > 0);

  if (hasQuery) {
    scrollArea.scrollTop = 0;
  }
}

searchInput.addEventListener("input", filterHelp);
