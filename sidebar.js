
const sidebar = `
  <aside class="sidebar">

    <header class="heading">
      <h2>Color Palette Generator</h2>
    </header>

    <nav>
      <a href="./index.html">Palette From Image</a>

      <a href="./random.html">Random Palette</a>
    </nav>

  </aside>
`;
document.getElementById("sidebar-container").innerHTML = sidebar;
const currentPage = window.location.pathname;
document.querySelectorAll(".sidebar nav a").forEach(link => {
  if (link.pathname === currentPage) {
    link.classList.add("active");
  }

});
