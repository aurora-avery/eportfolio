<!DOCTYPE html>
<html lang="en">
<head>
     <meta charset="UTF-8">
     <meta name="viewport" content="width=device-width, initial-scale=1.0">
     <meta name="description" content="Rock Paper Scissors Game">
     <link rel="stylesheet" type="text/css" href="css/custom2.css">
     <title>Rock Paper Scissors Game</title>
	 <style>
	     button {
		  font-size: 20px;       /* makes the text larger */
		  padding: 12px 25px;    /* increases space inside the button */
		  width: 150px;          /* optional fixed width */
		  height: 50px;          /* optional fixed height */
		  border-radius: 8px;    /* makes corners round (optional) */
		  background-color: #007BFF; /* nice blue color */
		  color: white;          /* text color */
		  border: none;          /* removes default border */
		  cursor: pointer;       /* adds pointer cursor */
		}
	    button:hover {
           background-color: #0056b3; /* darker blue on hover */
        }
	 </style>
</head>

<body>

     <h1>Rock Paper Scissors Game</h1>
	 
	 <p>   
      <button type="button" onclick="location.href='rps2.php?player=r'">Rock</button>
	  <button type="button" onclick="location.href='rps2.php?player=p'">Paper</button>
	  <button type="button" onclick="location.href='rps2.php?player=s'">Scissors</button>
     </p>
	 
	 
	 
	 

</body>
</html>