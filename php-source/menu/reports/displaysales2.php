<!DOCTYPE html>
<html>
<head>
        <meta charset="UTF-8">
        <meta name="keywords" content="CIS Restaurant, Lunch Menu">
        <meta name="description" content="CIS Restaurant: Lunch Menu">
        <title>Total Sales by Month</title>
        <link rel="stylesheet" type="text/css" href=" ../style.css">
</head>
<body>
<div id="container">
<h2 class="blue center">Total Sales by Month/Year</h2>

<?php
// database login credentials
$rownum=1;



include('../../../connect.php');

// Establish database connection with PDO
try {
 $DBH = new PDO("mysql:host=$host;dbname=$database", $username, $password);
}
catch(PDOException $e) {
    echo $e->getMessage();
}



//Least popular Menu items code
$sql= "SELECT MONTHNAME(orderdate) AS MONTH, YEAR(orderdate) AS YEAR, sum(subtotal) AS SUBTOTAL, sum(taxes) AS TAXES, sum(total) AS TOTAL FROM payment GROUP BY YEAR(orderdate), MONTH(orderdate)";

//this is what runs the query
$stmt = $DBH->prepare($sql);
$stmt->execute();
$result = $stmt->fetchAll();

//Table
echo "<table class=\"table2 tablectr\">";
echo "<tr><th>Month/Year</th><th>Totals</th></tr>";

//output
foreach($result as $row)
{
	echo '<tr>';
	echo "<td>" . $row['MONTH'] . " " . $row['YEAR'] ."</td><td>$" . $row['SUBTOTAL'] ."</td><td>" ;
	echo "</tr>";
}  
echo "</table>";


// Close database connection
$DBH = null;
?>
<br>
</div>
<br>

</body>
</html>