/* SITE HEADER: the one place to edit the navbar.
   Every page shows it with <site-header></site-header>.
   Write links as if you were in the main folder (resume.html, menu/, ...);
   js/layout.js fixes them for pages inside folders and highlights the current page. */
window.SITE_HEADER = `

<a class="brand" href="index.html"><img alt="Aurora Avery ePortfolio" height="54" src="images/logo-aurora-avery.png" width="206"></a>

<nav id="menu" aria-label="Main">
  <ul>
    <li><a href="index.html">Home</a></li>
    <li><a href="resume.html">Resume</a></li>

    <!-- Web Projects drop down menu -->
    <li class="drop"><button type="button">Web Projects</button>
      <div>
        <a href="clientserver.html">Client Server</a>
        <a href="webhosting.html">Web Hosting</a>
        <a href="methodologies.html">Methodologies</a>
        <a href="miscscripts.html">Misc Scripts</a>
        <a href="php1.html">Basic PHP</a>
        <a href="php2.html">Intermediate PHP</a>
        <a href="security.html">Security News</a>
        <a href="menu/">Restaurant Menu</a>
        <a href="menu/reports/">Restaurant Menu Reports</a>
        <a href="budget.html">Budget Tracker</a>
        <a href="wizard-chess/">Wizard's Chess</a>
        <a href="https://tennis-predictor-app.streamlit.app/" target="_blank" rel="noopener">Tennis Match Predictor</a>
      </div>
    </li>

    <!-- My Blog drop down menu -->
    <li class="drop"><button type="button">My Blog</button>
      <div>
        <a href="languages.html">Languages</a>
        <a href="aboutai.html">About AI</a>
      </div>
    </li>

    <li><a href="contact.html">Contact</a></li>
  </ul>
</nav>

`;
