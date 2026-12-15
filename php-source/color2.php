<?php
#get data from the previous page
$color1 = substr(filter_input(INPUT_POST, 'color1', FILTER_SANITIZE_STRING),0,8);
#get other colors
$color2 = substr(filter_input(INPUT_POST, 'color2', FILTER_SANITIZE_STRING), 0, 8);
#run your decision statement to determine the mixed color
if (($color1 == "blue" and $color2 == "green") or
    ($color2 == "blue" and $color1 == "green"))
    $color = "Cyan";
elseif (($color1 == "green" and $color2 == "red") or
    ($color2 == "green" and $color1 == "red"))
    $color = "Yellow";
elseif (($color1 == "red" and $color2 == "blue") or
    ($color2 == "red" and $color1 == "blue"))
    $color = "Magenta";

#Account for user choosing two of same color - so color does not change
elseif ($color1 == $color2 and $color1 == "green")
    $color = "Green";
elseif ($color1 == $color2 and $color1 == "red")
    $color = "Red";
elseif ($color1 == $color2 and $color1 == "blue")
    $color = "Blue";
?>

<!DOCTYPE html>
<html>
	<head>
		<meta charset="utf-8">
		<meta name="keywords" content="Color Picker">
		<meta name="description" content="Color Picker">
		<title>Color Mixer</title>
		<style>
        .center-div
        {
        margin: 0 auto;
        height: 300px;
        width: 80%;
        background-color: <?php   echo $color;    ?>;
        text-align: center;
        }
        </style>
    </head>
<body>

    <div class="center-div">
        <h2> <?php   echo "$color";   ?> is your mixed color</h2>
    </div>

</body>
</html>