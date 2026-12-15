<!DOCTYPE html>
<html lang="en">

    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Security Information</title>  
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

    <!-- CanvasJS Pie Chart that links to the file we made to make dynamic chart -->
    <script src="js/mypiechart2.js"></script>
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
			<h1>Security Information</h1>
		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">
            
		
		<p><img src="images/security.jpg" alt="image of lock representing Cybersecurity"></p>

		<h2>Major Security Breaches</h2>
	 

<!-- <p><img src="images/agile.png" alt="image of Agile SDLC"></p> -->
<!-- <h2>Web Development Phases</h2> -->
<!--  -->

<table id="myTable">
			 <thead>
				 <tr>
					<th>Breach</th>
					<th>Date</th>
					<th>Impacted Users</th>
				 </tr>
			 </thead>
			 <tbody id="myTable">
				 <tr>
					<td>Yahoo</td>
					<td>2013-2016</td>
					<td>3 billion users</td>
				</tr>
				 <tr>
					<td>Microsoft</td>
					<td>2021</td>
					<td>60,000 companies worldwide</td>
				</tr>
				 <tr>
					<td>Real Estate Wealth Network</td>
					<td>2023</td>
					<td>1.5 billion records leaked</td>
				</tr>
				 <tr>
					<td>First American Financial Corp</td>
					<td>2019</td>
					<td>885 million file records leaked</td>
				</tr>
				 <tr>
					<td></td>
					<td></td>
					<td></td>
				</tr>
</table>
<br></br>
<!-- -->
		
		<!-- <script>
			document.getElementById('searchInput').addEventListener('keyup', function() {
			  let filter = this.value.toLowerCase();
			  let rows = document.querySelectorAll('#myTable tbody tr');
			  
			  rows.forEach(row => {
				let text = row.textContent.toLowerCase();
				row.style.display = text.includes(filter) ? '' : 'none';
			  });
			});
		</script> -->
		<h2>Causes of Data Breaches, According to Employees</h2>

		<div id="chartContainer" style="height: 450px; width: 70%;" > </div>

		<p><a href="https://www.stealthlabs.com/blog/infographic-20-alarming-insider-threats-statistics/">Source: Stealth Labs</a></p>

		<h2>Phishing</h2>

		<p>Phishing is the attempt to steal sensitive information such as usernames, passwords, and credit card details by masquerading as a trustworthy source.</p>

		<h2>How to identify phishing</h2>

		<ul>
                <li>A sense of urgency or threat</li>
                <li>Offers that are too good to be true</li>
                <li>Poor spelling and grammar</li>
                <li>Generic greetings</li>
				<li><a href="">Click Here</a></li>
        </ul>

		<h2>5 Security Tips</h2>

		<ol>
                <li>Use Strong, Unique Passwords</li>
                <li>Enable Multi-Factor Authentication</li>
                <li>Keep Software and Operating Systems Updated</li>
                <li>Install Reputable Antivirus and Anti-Malware Software</li>
                <li>Avoid public Wi-Fi for sensitive transactions unless using a VPN</li>
        
            </ol>
		
		<br></br>
		
		
		
		
		<!-- <iframe width="745" height="419" src="https://www.youtube.com/embed/9GkSHrCBu4E" 
		title="A Day In the Life of a Web Developer" frameborder="0" 
		allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen>
		</iframe>
		
		<br><br>
		
		<iframe width="768" height="432" src="https://www.youtube.com/embed/8eVXTyIZ1Hs" 
		title="What Is Agile Methodology? | Introduction to Agile Methodology in Six Minutes 
		| Simplilearn" frameborder="0" allow="accelerometer; autoplay; clipboard-write; 
		encrypted-media; gyroscope; picture-in-picture; web-share" 
		referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
		 -->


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