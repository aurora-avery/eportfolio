<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Coin Flipper">
    <link rel="stylesheet" type="text/css" href="css/custom2.css">
    <title>Coin Flipper</title>
</head>

<body>

 <?php 

$heads=0; #accumulator, or ascending counter
$tails=0;

for ($x=1; $x <=20; $x++)
{
    $flip= rand(0,1);           #flip the coin
    if ($flip==0)
    {
        echo"<p> Flip #$x: Heads <img src=\"images/heads.png\" alt=\"image of coin head\"> </p>";
        $heads++;       # add one to heads variable
    }
    else
    {
        echo"<p> Flip #$x: Tails &nbsp;&nbsp;&nbsp;<img src=\"images/tails.png\" alt=\"image of coin tails\"></p>";
        $tails++;          # add one to $tails
    }
}       #end of the for
echo"<p> Number of coins flipped heads $heads (" . ($heads/20) *100 ."%) </p>";
echo"<p> Number of coins flipped tails $tails (" . ($tails/20) *100 ."%) </p>";

?>
</body>
</html>