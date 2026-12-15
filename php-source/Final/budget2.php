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
    <!-- Responsive CSS -->
    <link rel="stylesheet" href="css/responsive.css">
    <!-- Custom CSS -->
    <!-- <link rel="stylesheet" href="css/custom.css"> -->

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
        <?php   include ("header.php"); ?>    
	<!-- End header -->

    <p>

    

    <h2> Budget Tracker </h2>
    </p>

    <?php 

    //get data from input; creating PHP variables
    $income = mb_substr($_POST['income'],0,6);
    $housing = mb_substr($_POST['housing'],0,6);
    $transporation = mb_substr($_POST['trans'],0,6);
    $food = mb_substr($_POST['food'],0,6);
    $internet = mb_substr($_POST['internet'],0,6);
    $utilities = mb_substr($_POST['utilities'],0,6);

    //calculate budget information
    $expenses = $housing + $transporation + $food + $internet + $utilities;
    $remaining = $income - $expenses;

    //final output
    printf("<p> Total Income: $%.2f</p>", $income);
    printf("<p> Total expenses: $%.2f</p>", $expenses);
    //output string after you print a variable
    

    if ($remaining > 1000)
        printf("<p> You have $%.2f left over at the end of the month. Great job!</p>", $remaining);
    
    else if ($grade > 500)
        printf("<p> You have $%.2f left over at the end of the month. Good job.</p>", $remaining);

    else
        printf("<p> You have $%.2f left over at the end of the month. Let's examine our budget further.</p>", $remaining);

    ?>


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