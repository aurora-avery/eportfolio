<!DOCTYPE html>
<html lang="en">

    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Methodologies</title>  
    <meta name="keywords" content="Domain names and web hosting">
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

    <!-- Modernizer for Portfolio -->
    <script src="js/modernizer.js"></script>

    <!-- CanvasJS Pie Chart that links to the file we made to make dynamic chart -->
    <script src="js/mypiechart.js"></script>
    <script src="js/canvasjs.min.js"></script>

	<!-- Table filtering JS -->
	<script src="https://ajax.googleapis.com/ajax/libs/jquery/3.3.1/jquery.min.js"></script>
	<script src="js/filter.js"></script>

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
			<h1>Methodologies</h1>
		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">
            <h1>What is the Web Development Process (Methodology)</h1>
		
		<blockquote>"The web development process is the structured workflow of creating 
		a website or web application, starting with planning and gathering 
		requirements, followed by designing the user interface and user 
		experience (UI/UX). Developers then build the frontend (what users see) 
		and backend (server-side logic and databases) using appropriate technologies. 
		After development, the site is tested for functionality, performance, 
		and security, then deployed to a live server. Ongoing maintenance, 
		updates, and improvements continue after launch to ensure the site 
		remains functional, secure, and user-friendly.<br><br>
		
		We use a web development process to ensure websites are built 
		efficiently within time and budget constraints while meeting user 
		needs, technical requirements, and business goals."<br><br>
		
		- Source: ChatGPT</blockquote>
		
		<h1>SDLCs and Project Management</h1>
		
		<blockquote>The web design and developing process can be thought of as type of 
		Software Development Life Cycle (SDLC) or methodology.  The waterfall 
		model depicted below is a long-standing, traditional SDLC that is 
		characterized by sequential steps. Agile is a newer methodology that is 
		intended to more quickly respond to changing customer and product 
		requirements using an incremental process with frequent releases and 
		customer feedback.</blockquote>
		
		<h2>Traditional Waterfall SDLC Methodology</h2>
		
		<p><img src="images/waterfall.png" alt="image of Waterfall SDLC"></p>

		<p>Source: Wikipedia</p>

		<h2>Agile Methodology</h2>


        <p><img src="images/agile.png" alt="image of Agile SDLC"></p>

        <h2>Web Development Phases</h2>

        <div id="chartContainer" style="height: 450px; width: 70%;" > </div>

            
 

<br>
		<form action="search.php" method="get">
			 <table style="width: 50%;">
				 <tr>
						<th colspan="2" style="text-align: center;">Search Sites</th>
				 </tr>
				 <tr>
					<td>Site to search:</td>
					<td>
						<select name="site">
							<option value="google">Google Web
							<option value="googlei">Google Images
							<option value="duck">DuckDuckGo
							<option value="wiki">Wikipedia
							<option value="amaz">Amazon
							<option value="wal">Walmart
							<option value="kohl">Kohls
							<option value="wh">Whitehouse
							<option value="krog">Krogers
							<option value="uofm">U of M
						</select>
					</td>
				 </tr>
				 <tr>
					<td>Search term(s):</td>
					<td>
						<input type="text" name="terms" size="25" maxlength="25">
					</td>
				 </tr>
				 <tr>
					<td colspan="2" style="text-align: center;">
						<input type="submit" value="Search!">
					</td>
				 </tr>
			 </table>
		</form>
		<br>

<!-- -->
<p>Search elected officials:
			<input type="text" id="searchInput" placeholder="Type to filter...">
		</p>
		
		<table id="myTable">
			 <thead>
				 <tr>
					<th>Name</th>
					<th>Position</th>
					<th>Contact</th>
				 </tr>
			 </thead>
			 <tbody id="myTable">
				 <tr>
					<td>Abdullah Hammoud</td>
					<td>Mayor of Dearborn</td>
					<td>(313) 943-2300</td>
				</tr>
				 <tr>
					<td>Gretchen Whitmer</td>
					<td>Governor of Michigan</td>
					<td>(517) 335-7858</td>
				</tr>
				 <tr>
					<td>Bill Bazzi</td>
					<td>Mayor of Dearborn Heights</td>
					<td>(313) 791-3490</td>
				</tr>
				 <tr>
					<td>Gary Peters</td>
					<td>Michigan Senator</td>
					<td>(202) 224-6221</td>
				</tr>
				 <tr>
					<td>Kimberly Edwards</td>
					<td>Michigan State Representative - 12th House District</td>
					<td>(517) 373-0852</td>
				</tr>
				</tbody>
		</table>
		
		<script>
			document.getElementById('searchInput').addEventListener('keyup', function() {
			  let filter = this.value.toLowerCase();
			  let rows = document.querySelectorAll('#myTable tbody tr');
			  
			  rows.forEach(row => {
				let text = row.textContent.toLowerCase();
				row.style.display = text.includes(filter) ? '' : 'none';
			  });
			});
		</script>
		
		<br><br>
		
		<!-- <div id="countdown">Loading... </div>
			This was for time till Midterm counter
		<p><script src="js/countdown.js"></script></p> -->
		
		
		<iframe width="745" height="419" src="https://www.youtube.com/embed/9GkSHrCBu4E" 
		title="A Day In the Life of a Web Developer" frameborder="0" 
		allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen>
		</iframe>
		
		<br><br>
		
		<iframe width="768" height="432" src="https://www.youtube.com/embed/8eVXTyIZ1Hs" 
		title="What Is Agile Methodology? | Introduction to Agile Methodology in Six Minutes 
		| Simplilearn" frameborder="0" allow="accelerometer; autoplay; clipboard-write; 
		encrypted-media; gyroscope; picture-in-picture; web-share" 
		referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
		<!-- -->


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