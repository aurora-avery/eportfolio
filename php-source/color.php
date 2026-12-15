<!DOCTYPE html>
<html>
	<head>
		<meta charset="utf-8">
		<meta name="keywords" content="Color Picker">
		<meta name="description" content="Color Picker">
		<title>Color Mixer</title>
		<link rel="stylesheet" href="style2.css">
    </head>
<body>
		
<h1>Color Mixer</h1>
			
<form action="color2.php" method="post">
	<p>Choose your two primary colors (additive color model): <br>
	Color 1: 
		<input type="radio" name="color1" value="blue">Blue &nbsp;
		<input type="radio" name="color1" value="green">Green  &nbsp;
		<input type="radio" name="color1" value="red">Red<br>
	Color 2: 
		<input type="radio" name="color2" value="blue">Blue &nbsp;
		<input type="radio" name="color2" value="green">Green  &nbsp;
		<input type="radio" name="color2" value="red">Red<br>
	</p>
	<p>
		<input type="submit" value="Mix Colors">
	</p>	
</form>
			
</body>
</html>
