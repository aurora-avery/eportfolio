<!DOCTYPE html>
<html lang="en">

    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Basic PHP</title>  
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
    <link rel="stylesheet" href="css/custom2.css">

    <!-- Modernizer for Portfolio -->
    <script src="js/modernizer.js"></script>

    <!-- prism scripts -->
    <link href="css/prism.css" rel="stylesheet">
    <script src="js/prism.js"></script>



<!-- end prism scripts -->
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
			<h1>Basic PHP</h1>
		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">
            
            <p>Below are a few examples of basic PHP scripts </p>


            <h3>Example #1: Output, Concatenation and Built-In Functions</h3>

            <pre><code class="language-php line-numbers">
        &lt;?php     
    
            echo "&lt;p>Hello World&lt;/p>";
            echo "&lt;p>\"Most good programmers do programming not because they expect to get paid
        or get adulation by the public, but because it is fun to program.\" - Linus Torvalds &lt;/p>";
            echo "&lt;p>Today is " . date("l m/d/Y") . "&lt;/p>";
            echo '&lt;p>Go to &lt;a href="https://www.w3schools.com/css/">W3Schools&lt;/a>&lt;/p>';

<!--&lt; removing the greater than or less than symbol lets you see code on a website without it trying to run it -->
        ?>
            </code></pre>

            <p><button onclick="window.location.href='ex1.php'">Run It Now</button></p>
            <!-- <p><a href="ex1.php">Run It Now</a></p> -->
            
            <h3>Example #2: Variables, Math, Built-In Function, and Javascript</h3>

            <pre><code class="language-php line-numbers">
        &lt;?php
			// get data 
			$num1 = mt_rand(1, 12);		// create a variable named $num1
			$num2 = mt_rand(1, 12);		// use the mt_rand() function
			$total = $num1 * $num2;
			
			echo "&lt;p>Random times table: $num1 * $num2 = __________&lt;/p>";
		?>
		
		&lt;script>
			function showValue() {
				const phpValue = "&lt;?php echo 'Answer = ' . $total; ?>";
				document.getElementById('output').innerText = phpValue;
			}
		&lt;/script>
		
		&lt;div id="output" style="margin-top: 20px; font-weight: bold;">&lt;/div>
		
		&lt;br>
		&lt;button onclick="showValue()">Show Answer&lt;/button>
		
		&lt;button onclick="location.reload();">Try Another Problem</button>
			</code></pre>
			
			<p><button onclick="window.location.href='ex2.php'">Run It Now</button></p>

        <h3>Example #3: Multi-line Echo with Hyperlinks</h3>
		
		<pre><code class="language-php line-numbers">
			&lt;?php
			echo '&lt;p>A.I. Ethics&lt;/p>
					&lt;ol>
						&lt;li>&lt;a href="https://policies.hfcc.edu/policy/academic-2">HFC Academic Integrity for Students</a></li>
						&lt;li>&lt;a href="https://umdearborn.edu/digital-education/generative-ai-um-dearborn/generative-ai-and-academic-integrity">U of M Generative AI and Academic Integrity for Students&lt;/a>&lt;/li>
						&lt;li>&lt;a href="https://www.americanbar.org/news/abanews/aba-news-archives/2024/07/aba-issues-first-ethics-guidance-ai-tools/">American Bar Association and AI&lt;/a>&lt;/li>
						&lt;li>&lt;a href="https://openai.com/safety/">Open AI (ChatGPT) Safety&lt;/a>&lt;/li>
					&lt;/ol>
				';
			?>
			</code></pre>
	
		<p><button onclick="window.location.href='ex3.php'">Run It Now</button></p>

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