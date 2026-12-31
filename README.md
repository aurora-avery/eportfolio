# Aurora Avery – ePortfolio

**▶ View the live site: [aurora-avery.github.io/eportfolio](https://aurora-avery.github.io/eportfolio/)**

My ePortfolio from **CIS 122: Web & Internet Technologies at Henry Ford College**. It includes my résumé, write-ups on web technologies, PHP exercises, a restaurant ordering system and a collection of JavaScript projects.

## What's inside

| Section | Highlights |
|---|---|
| Résumé, About, Blog | Résumé, AI, security, web hosting, client/server, programming methodologies |
| PHP exercises | Grade calculator, HFC tuition calculator, coin flippers, rock-paper-scissors, color mixer, table generator, day-of-week finder, budget tracker (final project) |
| Wizard's Chess (`/wizard-chess`) | 3D battle chess: online matches, bots at three levels and a tutorial. Rules, bots and match server in Python. [How it works](wizard-chess/README.md) |
| Restaurant menu (`/menu`) | Menu → order review with tax and coupon codes → checkout. Originally stored orders in MySQL with PDO prepared statements and powered SQL sales reports |
| JavaScript projects (`/scripts`) | Blackjack, hangman, pong, piano, drums, slots, typing test, solar system, crypto tracker, world clocks, cyber-security quiz and more |

## About this version

The site was originally written in PHP and hosted on the college's `cislinux` server. To keep it online permanently, it's now a static site on GitHub Pages:

- The shared `header.php` and `footer.php` became `js/header.js` and `js/footer.js`. Edit the navbar or footer there once and every page updates.
- The PHP exercises were rewritten in JavaScript with the same logic, so they still run in the browser.
- Pages that needed the college's MySQL database (order storage and sales reports) explain what they did and show the SQL they ran.
- **`php-source/`** keeps the original PHP code for reference. The college database login has been removed; it isn't needed now that the site is self-hosted.

`scripts/crypto2.html` needs your own free CoinMarketCap API key to show live data.
