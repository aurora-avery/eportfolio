<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Grade Calculator">
    <link rel="stylesheet" type="text/css" href="css/custom2.css">
    <title>Grade Calculator</title>
</head>

<!-- This is used for Exam#2/Grade Calculator also some noting in tuition2.php-->

<body>

     <h1>Grade Calculator - Fall 2025 Semester</h1>

     <?php 
     // get data from input and store it
        $hw1 = mb_substr($_POST['hw1'],0,5);
        $hw2 = mb_substr($_POST['hw2'],0,5);
        $hw3 = mb_substr($_POST['hw3'],0,5);
        $hw4 = mb_substr($_POST['hw4'],0,5);
        $q1 = mb_substr($_POST['q1'],0,5);
        $q2 = mb_substr($_POST['q2'],0,5);
        $q3 = mb_substr($_POST['q3'],0,5);
        $q4 = mb_substr($_POST['q4'],0,5);
        $q5 = mb_substr($_POST['q5'],0,5);
        $exam1 = mb_substr($_POST['exam1'],0,6);
     
        //calculate course grade this does the math
        $grade = (($hw1+$hw2+$hw3+$hw4+$q1+$q2+$q3+$q4+$q5+$exam1)/485)*100;
        $grade = ceil ($grade);     //round up to highest number
        //comment out ceil or else you won't get decimal points

        // final output if you wanted to use two decimal places 
        //option1: echo "<p>Total $" . number_format($grade,2) . "</p>";
        //option2: printf("<p>Total $%.2f</p>", $grade);

        // final output gives your print statements
        echo "<p>Current course grade is a $grade%, which is ";

        if ($grade > 100)
            echo "an A+!</p>";
        else if ($grade >= 90)
            echo "an A!</p>";
        else if ($grade >= 80)
            echo "an B!</p>";
        else if ($grade >= 70)
            echo "an C.</p>";
        else if ($grade >= 60)
            echo "an D.</p>";
        else
            echo "an E.</p>";

//Exam 2 Professor noting for PHP portion
// $total = $h1 + $h2 + $h3;
// $total2 = $total - $h1;

//echo "<p>Total $" . number_format($total,2) . ", which is ";
//if ($grade > 100)
	//		echo "an A+</p>";
	//	else if ($grade >= 90)
	//		echo "an A $" . number_format($grade,2) . "% </p>";		
	//	else
	//		echo "an E</p>";


// linking an image 
// <p><img src="images/waterfall.png" alt="image of Waterfall SDLC"></p>

// linking to CSS file 
// <link rel="stylesheet" href="css/custom2.css">

// submit button
// <p>
//     <input type="submit" value="Calculate">
 // </p>

     ?>



</body>
</html>

