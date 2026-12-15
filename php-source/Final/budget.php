<!DOCTYPE html>
<html lang="en">
<head>
    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Budget Tracker</title>  
    <meta name="keywords" content="Budget Tracker">
    <meta name="description" content="">
    <meta name="author" content="Aurora Avery">

    <!-- Site Icons -->
    <link rel="shortcut icon" href="images/favicon.ico" type="image/x-icon" />
    <link rel="apple-touch-icon" href="images/apple-touch-icon.png">

    <!-- Bootstrap CSS -->
    <link rel="stylesheet" href="css/bootstrap.min.css">
    <!-- Site CSS -->
    <link rel="stylesheet" href="style.css">
    <!-- ALL VERSION CSS -->
    <link rel="stylesheet" href="css/versions.css">
    <!-- Responsive CSS -->
    <link rel="stylesheet" href="css/responsive.css">
    <!-- Custom CSS -->
    <link rel="stylesheet" href="css/custom2.css">
    <link rel="stylesheet" href="css/budget.css"> 
	

    <!-- Modernizer for Portfolio -->
    <script src="js/modernizer.js"></script>


	
    <!--[if lt IE 9]>
      <script src="https://oss.maxcdn.com/libs/html5shiv/3.7.0/html5shiv.js"></script>
      <script src="https://oss.maxcdn.com/libs/respond.js/1.4.2/respond.min.js"></script>
    <![endif]-->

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
			<h1>Budget Tracker</h1>
		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">
<!-- Add an image tag -->

        <p><img src="images/budget.jpg" alt="Budget"></p>

        <h2>Budget Tracker </h2>

	<form action="budget2.php" method="post">
		
	<table style="width: 50%">
			<tr>
				<td>Income</td>
				<td><input type="number" name="income" min="0" max="20000" step=".01" value="0"></td>
			</tr>
			<tr>
				<td>Housing</td>
				<td><input type="number" name="housing" min="0" max="4000" step=".01" value="0"></td>
			</tr>
			<tr>
				<td>Transportation</td>
				<td><input type="number" name="trans" min="0" max="1000" step=".01" value="0"></td>
			</tr>
			<tr>
				<td>Food</td>
				<td><input type="number" name="food" min="0" max="2000" step=".01" value="0"></td>
			</tr>
			<tr>
				<td>Internet & Phone</td>
				<td><input type="number" name="internet" min="0" max="500" step=".01" value="0"></td>
			</tr>

			<tr>
				<td>Electricity & Gas</td>
				<td><input type="number" name="utilities" min="0" max="1000" step=".01" value="0"></td>
			</tr>

			

		</table>
        
        <tr>
            <input type="submit" value="Submit">
		</tr>
			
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