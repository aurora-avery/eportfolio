<!DOCTYPE html>
<html>
<head>
        <meta charset="UTF-8">
        <meta name="keywords" content="CIS Restaurant, Lunch Menu">
        <meta name="description" content="CIS Restaurant: Lunch Menu">
        <title>Popular weekday</title>
        <link rel="stylesheet" type="text/css" href=" ../style.css">
</head>
<body>
<div id="container">
<h2 class="blue center">Most Popular Days of the Week</h2>

<?php
$rownum=1;

// database login credentials
include('../../../connect.php');

// Establish database connection with PDO
try {
 $DBH = new PDO("mysql:host=$host;dbname=$database", $username, $password);
}
catch(PDOException $e) {
    echo $e->getMessage();
}

//most popular day of week
$sql= "SELECT dayname(orderdate) AS DAY, count(*) TOTAL FROM payment GROUP BY dayname(orderdate) ORDER BY TOTAL desc";

//Run Query
$stmt = $DBH->prepare($sql);
$stmt->execute();
$result = $stmt->fetchAll();

//Table
echo "<table class=\"table2 tablectr\">";
echo "<tr><th>Day</th><th>Quantity Sold</th></tr>";

//output
foreach($result as $row)
{
	echo '<tr>';
	echo "<td>" . $row['DAY'] . "</td><td>" . $row['TOTAL'] ."</td>";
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