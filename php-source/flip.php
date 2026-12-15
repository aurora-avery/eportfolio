<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Coin Flipper</title>  
    <meta name="keywords" content="Coin flipper">
    <meta name="description" content="Advanced coin flipper">
    <meta name="author" content="">

    <!-- Site Icons -->
    <link rel="shortcut icon" href="images/favicon.ico" type="image/x-icon" />
    <link rel="apple-touch-icon" href="images/apple-touch-icon.png">

    <!-- Bootstrap CSS -->
    <link rel="stylesheet" href="css/bootstrap.min.css">
    <!-- Site CSS -->
    <link rel="stylesheet" href="style.css">
	 <link rel="stylesheet" type="text/css" href="css/forms.css">
    <!-- ALL VERSION CSS -->
    <link rel="stylesheet" href="css/versions.css">
    <!-- Respsonsive CSS -->
    <link rel="stylesheet" href="css/responsive.css">
    <!-- Custom CSS -->
    <link rel="stylesheet" href="css/custom2.css">

    <!-- Modernizer for Portfolio -->
    <script src="js/modernizer.js"></script>

</head>
<body class="host_version"> 

    <!-- LOADER -->
	<div id="preloader">
		<div class="loader-container">
			<div class="progress-br float shadow">
				<div class="progress__item"></div>
			</div>
		</div>
	</div>
	<!-- END LOADER -->	

    <!-- Start header --> 

	    <?php include('header.php'); ?>

	<!-- End header -->

    <div class="all-title-box">
		<div class="container text-center">
			<h1>Coin Flipper</h1>
		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">

        <h1>Coin Flipper</h1>
	 
	 <form action="flip2.php" method="post">
	 
		<!-- Data being collected -->
		
		<table>
			<tr>
				<td>Choose Foreign Coin</td>
				<td><select name="coin">
					<option value="mex">Mexican Peso &#128178;
					<option value="can">Canadian Dollar &#128178;
					<option value="egyptian">Egypt Dollar &#128178;
				</select>
			</td>
			</tr>
			<tr>
				<td>Enter number of flips:</td>
				<td><input type="number" name="flips" value="0" min="0" max="1000"></td>
			</tr>
		</table>
		
		<br><p><input type="submit" value="Flip Now"></p>
		
	
	</form>

            </div><!-- end container -->
    </div><!-- end section -->

    <div class="parallax section dbcolor">
        <div class="container">
            
        </div><!-- end container -->
    </div><!-- end section -->

    <!-- start footer -->
    <?php include('footer.php'); ?>
    <!-- end footer -->



    <a href="#" id="scroll-to-top" class="dmtop global-radius"><i class="fa fa-angle-up"></i></a>

    <!-- ALL JS FILES -->
    <script src="js/all.js"></script>
    <!-- ALL PLUGINS -->
    <script src="js/custom.js"></script>

</body>
</html>