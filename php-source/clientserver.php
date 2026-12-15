<!DOCTYPE html>
<html lang="en">

    <!-- Basic -->
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">   
   
    <!-- Mobile Metas -->
    <meta name="viewport" content="width=device-width, initial-scale=1">
 
     <!-- Site Metas -->
    <title>Client Server Computing</title>  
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
			<h1>Client Server Computing and IT Job Market</h1>

            <p>by Aurora Avery</p>

		</div>
	</div>
	
    <div id="overviews" class="section lb">
        <div class="container">

		 
		<h2>What is the client server model?</h2>
		
		<blockquote>The client-server model is a network architecture where tasks and resources are divided between two main
        types of systems: clients and servers. The client is typically a user's device or application that requests
        services, such as retrieving data, running a process, or accessing files. The server is a more powerful system
        that stores resources, processes requests, and responds to the client over a network. Communication follows a
        request-response pattern: the client sends a request, and the server returns the appropriate data or action.
        This model is widely used in web applications, email, online banking, and many other networked systems because
        it centralizes resources, improves security, and supports multiple clients simultaneously. -ChatGPT</blockquote>
		
		<h2>Advantages of the client server model</h2>
		
		<ol>
        <li>Scalability – There are lots of systems that can connect to servers, which can be upgraded to allow more users as needed.</li>
        <li>Centralized resources and management – There is a saved backup of files allowing users to restore version of applications that could have been lost from their personal device. As well as making updates as they choose.</li>
        <li>Improved security – There is a central point to restrict access or create authentication.</li>
        <li>Better maintenance and updates – Individual devices don't require updating as the server is maintained to support all users.</li>
		</ol>

		<h2>Examples of Client Server Software</h2>

		<!-- This is a 6 row by 3 column table -->
		
		<table>
			<thead>
				<tr>
					<th>Software</th>
					<th>Client</th>
					<th>Server</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td>Web</td>
                    <td>Brave<br>Chrome<br>FireFox</td>
                    <td>Safari<br>Microsoft Edge</td>
				</tr>
				<tr>
					<td>Email</td>
                    <td>Outlook<br>Gmail<br>Yahoo Mail</td>
                    <td>AOL Mail<br>Proton Mail</td>
				</tr>
                <tr>
                    <td>FTP</td>
                    <td>FireZilla<br>CyberDuck<br>WinSCP</td>
                    <td>Core FTP<br>Transmit for Mac</td>
                </tr>
                <tr>
                    <td>Web Development/Coding</td>
                    <td>HTML5<br>CSS<br>JavaScript</td>
                    <td>PHP<br>Python<br>SQL</td>
                </tr>
                <tr>
                    <td>Database</td>
                    <td>Microsoft SQL Server<br>Oracle Database</td>
                    <td>MongoDB<br>Amazon DynamoDB</td>
                </tr>
                </tbody>
            </table>
            
            <h2>Examples of TCP/IP Protocols</h2>
		
		<ul>
            <li>HTTP - hypertext transfer protocol</li>
            <li>HTTPS - secure/encrypted web pages</li>
            <li>FTP - file transfer protocol (FileZilla)</li>
            <li>DHCP - Dynamic Host Configuration Protocol</li>
            <li>SMTP - simple mail transfer protocol (outgoing)</li>
		</ul>


		<h2>Examples of network utilities</h2>
		
		<ul>
            <li><a href="https://www.whois.com/whois/">whois</a> - database of who owns domain names</li>
            <li>ping - test if a host/resource is available</li>
            <li>ipconfig - lookup information about your IP address</li>
            <li>tracert - watch a packet travel to a destination</li>
            <li>pathping - shows packet loss and latency from PC to destination</li>
		</ul>

		<table>
			<thead>
				<tr>
					<th>Relative Address<br>
						(internal links)</th>
					<th>Absolute Address<br>
						(external links)</th>
				</tr>
			</thead>
			<tr>
				<td>css/custom.css (sub/child-folder)<br>
					logo.png (same folder)<br>
					../index.html (parent)<br>
					../../index.html (grand-parent)
					</td>
				<td>https://www.whois.com/whois/<br>
                http://openai.com/research/<br>
                https://en.wikipedia.org/wiki/Main_Page
                </td>
			</tr>
		</table>
		
		<br>

		<h2>Software/Web Related Certifications</h2>
		
		<ul>
            <li><a href="https://www.coursera.org/specializations/python">Python for Everybody Specialization</a> - Has you build a Python webpage from University of Michigan professors.</li>
            <li><a href="https://www.coursera.org/specializations/meta-full-stack-developer">Meta Full-Stack Developer Specialization Coursera</a> - Through this program, you'll gain hands-on experience with core full-stack web development technologies including Python, Javascript, HTML, CSS, React, and Django from Meta instructors.</li>
            <li><a href="https://www.edx.org/learn/computer-science/harvard-university-cs50-s-introduction-to-computer-science?index=product&queryId=bc8b9df122263e483afca1794b40e66f&position=3">HarvardX: CS50's Introduction to Computer Science</a> - Topics include abstraction, algorithms, data structures, encapsulation, resource management, security, software engineering, and web development. Languages include C, Python, SQL, and JavaScript plus CSS and HTML from Harvard Professors.</li>
		</ul>

		<h2>Current Software/Web Openings and Technical Skills</h2>
		
        <ul>
            <li><a href="https://www.ziprecruiter.com/jobs-search?search=Entry+Level+Software+Engineer&location=Dearborn%2C+MI&lk=bl-PErceoFWyargID0RWLg&page=1">Software Developer for DataAnnotation</a> - Python or Javascript proficiency. Also all of the following programming languages are also relevant: TypeScript, C, C#, C++, HTML/CSS, React, Go, Java, Kotlin, SQL, and Swift. (with or currently enrolled in bachelor's degree)</li>
            <li><a href="https://www.ziprecruiter.com/jobs-search?search=Entry+Level+Software+Engineer&location=Dearborn%2C+MI&lk=PdD9Bv1dMX9aMg41MJbmLQ&page=1">Defense Software Engineer II for Belcan</a> - Ability to develop in C, C++, Python with a Bachelor's in Computer Science required.</li>
            <li> <a href="https://www.ziprecruiter.com/jobs-search?search=Entry+Level+Software+Engineer&location=Dearborn%2C+MI&lk=IMp3_ZPVxTmD2Aba-LJCaA&page=1">Junior Full Stack Software Engineer for AccordWave, LLC</a> - Degree in Computer Science alongside Git and PHP proficiency.</li>
        </ul>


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