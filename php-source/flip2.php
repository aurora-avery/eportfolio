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
    <meta name="keywords" content="">
    <meta name="description" content="">
    <meta name="author" content="">

    <!-- Site Icons -->
    <link rel="shortcut icon" href="images/favicon.ico" type="image/x-icon" />
    <link rel="apple-touch-icon" href="images/apple-touch-icon.png">

    <!-- Bootstrap CSS -->
    <link rel="stylesheet" href="css/bootstrap.min.css">
    <!-- Site CSS -->
    <link rel="stylesheet" href="style.css">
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

    <!-- This begins the white body area -->



    <?php
        $coin = mb_substr($_POST['coin'],0,5);
        $flips = mb_substr($_POST['flips'],0,4);

        $heads = 0; # create and initialize a counter
        $tails = 0; # create and initialize a counter

        # counter/start; test condition T/F ;incrementer (1)
        for ($x = 1; $x <= $flips ; $x++)
        {   # start loop
            
            $flip = mt_rand(0,1);   # 0 = heads 1 = tails
            if ($flip == 0)         # evalution w. comparison operator
            {
                echo "<p>Flip #$x: Heads <img src=\"images/{$coin}_heads.png\"></p>";
                    $heads++;       # add 1 to $heads
            }
            else
            {
                echo "<p>Flip #$x: Tails <img src=\"images/{$coin}_tails.png\"></p>";
                $tails++;       # add 1 to $tails
            }
        }   # end loop

        #after the loop ends
        echo "<p>Total heads flipped: $heads (" . round(($heads/$flips)*100) . "%)</p>";
        echo "<p>Total tails flipped: $tails (" . round(($tails/$flips)*100) . "%)</p>";

    ?>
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