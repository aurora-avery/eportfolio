<?php
#This is just a redirect page, only runs for fraction of a second
# get the from the user input form perform basic validation
$site = mb_substr($_GET['site'],0,8);       #creates $Variable, storing data
$terms = mb_substr($_GET['terms'],0,25);    #gets search engine to redirect

#echo "<p>#site $terms</p>";

if ($site == "google")             #Boolean T/F if condition is met
header('Location: https://www.google.com/search?q=' . $terms);

else if ($site == "googlei")
header('Location: https://www.google.com/search?udm=2&q=' . $terms);

else if ($site == "duck")
header('Location: https://www.duckduckgo.com/?q=' . $terms);

else if ($site == "wiki")
header('Location: https://en.wikipedia.org/wiki/' . $terms);

else if ($site == "amaz")
header('Location: https://www.amazon.com/s?k=' . $terms);

else if ($site == "wal")
header('Location: https://www.walmart.com/search?q=' . $terms);

else if ($site == "kohl")
header('Location: https://www.kohls.com/search.jsp?search=' . $terms);

else if ($site == "wh")
header('Location: https://www.whitehouse.gov/?s=' . $terms);

else if ($site == "krog")
header('Location: https://www.kroger.com/search?query=' . $terms);

else if ($site == "uofm")
header('Location: https://umich.edu/search/?keywords=' . $terms);

?>