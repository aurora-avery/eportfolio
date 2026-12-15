<!DOCTYPE html>
<html lang="en">
<head>
     <meta charset="UTF-8">
     <meta name="viewport" content="width=device-width, initial-scale=1.0">
     <meta name="description" content="Rock Paper Scissors Game">
     <link rel="stylesheet" type="text/css" href="css/custom2.css">
     <title>Rock Paper Scissors Game</title>
</head>

<body>

     <h1>Rock Paper Scissors Game</h1>

     <?php
     // get players move
          $player = mb_substr($_GET['player'],0,1);   // stored either r p s (assignment)

     //get computers move (random or a.i.)
          $choices = ['r', 'p', 's']; //array list storing all variables
          $computer = $choices[array_rand($choices)];

     //show the players hand
          if ($player == "r")
               echo '<p><img src="images/rock1.png" alt="image of hand as rock"></p>';
          else if ($player == "p")
               echo '<p><img src="images/paper1.png" alt="image of hand as paper"></p>';
          else if ($player == "s")
               echo '<p><img src="images/scissors1.png" alt="image of hand as scissors"></p>';

     //show the computers hand
          if ($computer == "r")
               echo '<p><img src="images/rock2.png" alt="image of hand as rock"></p> ';
          else if ($computer == "p")
               echo '<p><img src="images/paper2.png" alt="image of hand as paper"></p>';
          else if ($computer == "s")
               echo '<p><img src="images/scissors2.png" alt="image of hand as scissors"></p>';

     //show who won
          if ($player == $computer)
               echo "<p>It's a draw</p>";
          else if ($player == "r" and $computer == "p")
               echo "<p>Computer wins</p>";
          else if ($player == "r" and $computer == "s")
               echo "<p>You win!</p>";
          else if ($player == "p" and $computer == "r")
               echo "<p>You win!</p>";
          else if ($player == "p" and $computer == "s")
               echo "<p>Computer wins</p>";
          else if ($player == "s" and $computer == "r")
               echo "<p>Computer wins</p>";
          else if ($player == "s" and $computer == "p")
               echo "<p>You win!</p>";

     ?>
	 
	
	<p>
		<button type="button" onclick="location.reload()">Replay</button>
		<button type="button" onclick="history.back()">Change Play</button>
	</p>
	
</body>
</html>